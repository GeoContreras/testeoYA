import React, {useRef, useState} from 'react';
import {ImagePlus, Trash2} from 'lucide-react';
import {
  compressScreenshotToWebP,
  type CompressedImageResult,
} from '../../utils/imageCompressor';
import {useApp} from '../../context/AppContext';

interface WebpScreenshotPickerProps {
  value: CompressedImageResult | null;
  onChange: (result: CompressedImageResult | null) => void;
  label?: string;
}

export const WebpScreenshotPicker: React.FC<WebpScreenshotPickerProps> = ({
  value,
  onChange,
  label,
}) => {
  const {tr} = useApp();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resolvedLabel = label ?? tr('Captura de pantalla de evidencia *', 'Evidence screenshot *');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    setError(null);
    try {
      const compressed = await compressScreenshotToWebP(file);
      onChange(compressed);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCompressing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <span className="block text-xs font-medium text-[var(--text-secondary)]">
        {resolvedLabel}
      </span>

      {!value ? (
        <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 text-center cursor-pointer hover:border-[var(--accent-primary)] hover:bg-[var(--accent-tint)]/40 transition-colors">
          <ImagePlus className="w-5 h-5 text-[var(--accent-primary)]" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {compressing
              ? tr('Optimizando imagen...', 'Optimizing image...')
              : tr('Seleccionar captura de pantalla', 'Select screenshot')}
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">
            {tr(
              'Formatos PNG, JPG o WebP · Se optimiza automáticamente',
              'PNG, JPG, or WebP · Automatically optimized'
            )}
          </span>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            disabled={compressing}
            className="hidden"
          />
        </label>
      ) : (
        <div className="rounded-xl bg-[var(--bg-subtle)] p-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <img
            src={value.dataUrl}
            alt={tr('Vista previa de captura', 'Screenshot preview')}
            referrerPolicy="no-referrer"
            className="h-24 w-36 object-cover rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] shrink-0"
          />
          <div className="flex-1 min-w-0 text-xs space-y-1">
            <p className="font-medium text-[var(--text-primary)]">
              {tr('Captura lista', 'Screenshot ready')}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {tr(
                'Imagen optimizada · Se archiva automáticamente 30 días después de aprobar.',
                'Optimized image · Automatically archived 30 days after approval.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="h-8 px-2.5 inline-flex items-center gap-1 text-xs rounded-md border border-[var(--border-hairline)] text-[var(--status-danger)] hover:bg-[var(--bg-subtle)] shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {tr('Quitar', 'Remove')}
          </button>
        </div>
      )}

      {error && <p className="text-xs text-[var(--status-danger)]">{error}</p>}
    </div>
  );
};
