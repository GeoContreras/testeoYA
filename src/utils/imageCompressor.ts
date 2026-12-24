export interface CompressedImageResult {
  dataUrl: string;
  sizeBytes: number;
  originalSizeBytes: number;
  width: number;
  height: number;
  qualityUsed: number;
}

const MAX_WIDTH = 900;
const TARGET_MAX_BYTES = 100 * 1024; // < 100 KB
const HARD_MAX_BYTES = 105_000; // Coincide con límite de BD y Storage
const MAX_RAW_FILE_BYTES = 8 * 1024 * 1024; // 8 MB máximo de entrada
const MAX_IMAGE_DIMENSION = 8000;
const ALLOWED_UPLOAD_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function dataUrlByteSize(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] ?? '';
  return Math.ceil((base64.length * 3) / 4);
}

export function isValidWebpDataUrl(dataUrl: string, maxBytes = HARD_MAX_BYTES): boolean {
  if (!dataUrl.startsWith('data:image/webp;base64,')) return false;
  return dataUrlByteSize(dataUrl) <= maxBytes;
}

export async function compressScreenshotToWebP(file: File): Promise<CompressedImageResult> {
  if (!ALLOWED_UPLOAD_MIMES.has(file.type)) {
    throw new Error('Formato no permitido. Usa únicamente PNG, JPG o WebP.');
  }
  if (file.size <= 0 || file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('La imagen debe pesar menos de 8 MB.');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      el.src = bitmapUrl;
    });

    if (
      img.naturalWidth < 1 ||
      img.naturalHeight < 1 ||
      img.naturalWidth > MAX_IMAGE_DIMENSION ||
      img.naturalHeight > MAX_IMAGE_DIMENSION
    ) {
      throw new Error('Dimensiones de imagen no permitidas.');
    }

    const scale = img.naturalWidth > MAX_WIDTH ? MAX_WIDTH / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Tu navegador no soporta compresión Canvas.');
    ctx.drawImage(img, 0, 0, width, height);

    const qualities = [0.7, 0.65, 0.56, 0.48, 0.4];
    let bestDataUrl = '';
    let bestBytes = Number.MAX_SAFE_INTEGER;
    let bestQuality = 0.7;

    for (const q of qualities) {
      const candidate = canvas.toDataURL('image/webp', q);
      const bytes = dataUrlByteSize(candidate);
      bestDataUrl = candidate;
      bestBytes = bytes;
      bestQuality = q;
      if (bytes <= TARGET_MAX_BYTES) break;
    }

    if (bestBytes > TARGET_MAX_BYTES && width > 640) {
      const ratio = 640 / width;
      canvas.width = 640;
      canvas.height = Math.max(1, Math.round(height * ratio));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const fallback = canvas.toDataURL('image/webp', 0.45);
      const fallbackBytes = dataUrlByteSize(fallback);
      if (fallbackBytes < bestBytes) {
        bestDataUrl = fallback;
        bestBytes = fallbackBytes;
        bestQuality = 0.45;
      }
    }

    if (!isValidWebpDataUrl(bestDataUrl, HARD_MAX_BYTES)) {
      throw new Error('La captura superó el peso máximo permitido (105 KB) tras optimizarla.');
    }

    return {
      dataUrl: bestDataUrl,
      sizeBytes: bestBytes,
      originalSizeBytes: file.size,
      width: canvas.width,
      height: canvas.height,
      qualityUsed: bestQuality,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}
