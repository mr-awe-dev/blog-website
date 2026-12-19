import { useRef, useState, type ChangeEvent } from "react";
import { adminFetch } from "../../lib/api";

export interface ImageValue {
  mediaId: string;
  url: string;
}

interface MediaUploadResult {
  id: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number;
}

interface ImageUploadFieldProps {
  value: ImageValue | null;
  onChange: (value: ImageValue | null) => void;
}

export default function ImageUploadField({
  value,
  onChange,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const media = await adminFetch<MediaUploadResult>("/api/admin/media", {
        method: "POST",
        body: form,
      });
      onChange({ mediaId: media.id, url: media.publicUrl });
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Gagal mengunggah gambar.",
      );
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      {value ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200">
          <img
            src={value.url}
            alt="Pratinjau gambar"
            className="h-40 w-full object-cover"
          />
          <div className="flex items-center justify-between gap-2 bg-white px-3 py-2">
            <span className="truncate text-xs text-slate-500">{value.url}</span>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="shrink-0 rounded-lg border border-red-200 px-3 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              Hapus
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 text-sm text-slate-500 transition-colors hover:border-emerald-400 hover:text-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUploading ? (
            <>
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
              Mengunggah...
            </>
          ) : (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="h-8 w-8"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 16.5V19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2.5M12 3v13M7.5 7.5 12 3l4.5 4.5"
                />
              </svg>
              Unggah gambar (JPEG, PNG, WebP, AVIF, GIF - maks 5 MB)
            </>
          )}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
