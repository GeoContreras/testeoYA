const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

export const SLOT_LOCK_MS = 60 * MINUTE_MS;
export const REVIEW_WINDOW_MS = 48 * HOUR_MS;
export const CLARIFICATION_WINDOW_MS = 24 * HOUR_MS;
export const POLL_DURATION_MS = 72 * HOUR_MS;
export const SWAP_WINDOW_MS = 48 * HOUR_MS;
export const SWAP_PENALTY_DAYS = 7;

export function getCurrentWeekStartUtc(now = new Date()): Date {
  const utcDay = now.getUTCDay(); // 0 = domingo, 1 = lunes
  const daysSinceMonday = utcDay === 0 ? 6 : utcDay - 1;
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysSinceMonday, 0, 0, 0, 0)
  );
}

export function getNextMondayUtc(now = new Date()): Date {
  return new Date(getCurrentWeekStartUtc(now).getTime() + 7 * DAY_MS);
}

export function getUtcWeekKey(now = new Date()): string {
  return getCurrentWeekStartUtc(now).toISOString().slice(0, 10);
}

export function formatCountdownMs(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (days > 0) return `${days}d ${String(hours).padStart(2, '0')}h`;
  if (hours > 0) return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (diffMs < HOUR_MS) {
    const mins = Math.max(1, Math.floor(diffMs / MINUTE_MS));
    return `hace ${mins}m`;
  }
  if (diffMs < DAY_MS) {
    return `hace ${Math.floor(diffMs / HOUR_MS)}h`;
  }
  const days = Math.floor(diffMs / DAY_MS);
  if (days < 7) return `hace ${days}d`;
  return new Date(iso).toLocaleDateString('es-ES', {day: '2-digit', month: 'short'});
}
