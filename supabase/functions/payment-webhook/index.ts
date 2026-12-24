/**
 * TesteoYA — Supabase Edge Function: Webhook de pagos firmado e idempotente (Stripe).
 * Requisitos en Supabase Secrets:
 *   - SUPABASE_URL
 *   - SUPABASE_SERVICE_ROLE_KEY
 *   - STRIPE_WEBHOOK_SECRET
 * Verifica firma HMAC-SHA256 con comparación en tiempo constante, tolerancia de 5 min,
 * lista blanca de montos/productos y deduplicación en public.webhook_events.
 */

// deno-lint-ignore-file no-explicit-any
import {createClient} from '@supabase/supabase-js';

const MAX_TOLERANCE_SECONDS = 300;

const PRODUCT_CATALOG: Record<
  string,
  {productKind: 'credit_pack' | 'app_boost_48h' | 'pro_subscription'; amountCents: number; credits: number}
> = {
  pack_starter_50: {productKind: 'credit_pack', amountCents: 500, credits: 50},
  pack_creator_150: {productKind: 'credit_pack', amountCents: 1200, credits: 150},
  boost_48h: {productKind: 'app_boost_48h', amountCents: 400, credits: 0},
  pro_monthly: {productKind: 'pro_subscription', amountCents: 900, credits: 0},
};

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function computeHmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    {name: 'HMAC', hash: 'SHA-256'},
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return Array.from(new Uint8Array(sigBuffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): Promise<boolean> {
  if (!signatureHeader || !secret) return false;
  const parts = signatureHeader.split(',').map((item) => item.trim());
  const tsPart = parts.find((p) => p.startsWith('t='));
  const v1Sigs = parts.filter((p) => p.startsWith('v1=')).map((p) => p.slice(3));
  if (!tsPart || v1Sigs.length === 0) return false;

  const timestamp = Number(tsPart.slice(2));
  if (!Number.isFinite(timestamp)) return false;
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - timestamp);
  if (ageSeconds > MAX_TOLERANCE_SECONDS) return false;

  const expectedHex = await computeHmacSha256Hex(secret, `${timestamp}.${rawBody}`);
  return v1Sigs.some((sig) => timingSafeEqualHex(expectedHex, sig));
}

export async function handlePaymentWebhook(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({error: 'Method not allowed'}), {status: 405});
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!supabaseUrl || !serviceKey || !webhookSecret) {
    return new Response(JSON.stringify({error: 'Webhook not configured'}), {status: 503});
  }

  const rawBody = await req.text();
  const signature = req.headers.get('stripe-signature');
  const valid = await verifyStripeSignature(rawBody, signature, webhookSecret);
  if (!valid) {
    return new Response(JSON.stringify({error: 'Invalid signature'}), {status: 400});
  }

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response(JSON.stringify({error: 'Invalid JSON payload'}), {status: 400});
  }

  if (!event?.id || !event?.type) {
    return new Response(JSON.stringify({error: 'Malformed event'}), {status: 400});
  }

  if (event.type !== 'checkout.session.completed') {
    return new Response(JSON.stringify({received: true, ignored: true}), {status: 200});
  }

  const session = event.data?.object ?? {};
  const userId = typeof session.metadata?.user_id === 'string' ? session.metadata.user_id : '';
  const sku = typeof session.metadata?.sku === 'string' ? session.metadata.sku : '';
  const checkoutId = typeof session.id === 'string' ? session.id : '';
  const amountTotal = Number(session.amount_total ?? -1);
  const currency = typeof session.currency === 'string' ? session.currency.toUpperCase() : '';
  const catalogEntry = PRODUCT_CATALOG[sku];

  if (
    !userId ||
    !checkoutId ||
    !catalogEntry ||
    amountTotal !== catalogEntry.amountCents ||
    currency !== 'USD'
  ) {
    return new Response(JSON.stringify({error: 'Order validation failed'}), {status: 422});
  }

  const supabase = createClient(supabaseUrl, serviceKey);

  // Idempotencia estricta: evita acreditar dos veces el mismo evento
  const {error: dedupeError} = await supabase.from('webhook_events').insert({
    event_id: String(event.id),
    provider: 'stripe',
    event_type: String(event.type),
  });

  if (dedupeError) {
    if (dedupeError.code === '23505') {
      return new Response(JSON.stringify({received: true, duplicate: true}), {status: 200});
    }
    return new Response(JSON.stringify({error: 'Could not record event'}), {status: 500});
  }

  const {error: creditError} = await supabase.rpc('rpc_credit_paid_order', {
    p_user_id: userId,
    p_product_kind: catalogEntry.productKind,
    p_credits: catalogEntry.credits,
    p_amount_cents: catalogEntry.amountCents,
    p_checkout_id: checkoutId,
    p_event_id: String(event.id),
    p_sku: sku,
  });

  if (creditError) {
    if (creditError.code === '23505') {
      return new Response(JSON.stringify({received: true, duplicate: true}), {status: 200});
    }
    await supabase.from('webhook_events').delete().eq('event_id', String(event.id));
    return new Response(JSON.stringify({error: 'Could not fulfill paid order'}), {status: 500});
  }

  return new Response(JSON.stringify({received: true, processed: true}), {status: 200});
}
