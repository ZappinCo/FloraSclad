import { ImagePlus, Loader2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { uploadImage } from '../api/uploads';

interface ImageUploaderProps {
  value: string | null;
  onChange: (url: string | null) => void;
}

export function ImageUploader({ value, onChange }: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // чтобы повторный выбор того же файла сработал
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      const result = await uploadImage(file);
      onChange(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить файл');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-3">
        {/* Превью */}
        <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-border bg-surface">
          {value ? (
            <>
              <img src={value} alt="Превью" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => onChange(null)}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black/80 transition-colors"
                aria-label="Удалить картинку"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-text-tertiary">
              <ImagePlus className="h-8 w-8" />
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}
        </div>

        {/* Кнопки + подсказка */}
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            className="button button-secondary button-sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {value ? 'Заменить' : 'Загрузить картинку'}
          </button>
          <span className="text-body-sm text-text-secondary">
            JPEG, PNG или WebP · до 5 МБ
          </span>
          {error && <small className="field-error">{error}</small>}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}