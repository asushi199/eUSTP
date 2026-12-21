"use client";

import { useRef, useState } from "react";
import { compressImageForLaporan } from "@/lib/client/compress-image";
import { LAPORAN_MAX_PHOTOS, LAPORAN_MIN_PHOTOS } from "@/lib/laporan/photos";

export type PickedPhoto = { file: File; previewUrl: string };

/** Pemilih gambar landskap (1–4 keping) dengan pratonton 4:3 dan mampatan automatik ke JPEG. */
export default function PhotoInput({
  photos,
  onChange,
  disabled,
  max = LAPORAN_MAX_PHOTOS,
  min = LAPORAN_MIN_PHOTOS,
}: {
  photos: PickedPhoto[];
  onChange: (next: PickedPhoto[]) => void;
  disabled?: boolean;
  /** Bilangan maksimum gambar (lalai 4). */
  max?: number;
  /** Bilangan minimum gambar untuk teks panduan (lalai 1). */
  min?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function processFiles(files: File[]) {
    if (files.length === 0 || disabled || busy) return;

    setBusy(true);
    setNotice(null);
    const next = [...photos];
    const notices: string[] = [];
    for (const raw of files) {
      if (next.length >= max) {
        notices.push(`Maksimum ${max} gambar sahaja dibenarkan.`);
        break;
      }
      try {
        const { file, notice: n } = await compressImageForLaporan(raw, { forceJpeg: true });
        next.push({ file, previewUrl: URL.createObjectURL(file) });
        if (n) notices.push(n);
      } catch (err) {
        notices.push(err instanceof Error ? err.message : String(err));
      }
    }
    onChange(next);
    setNotice(notices.length ? notices.join(" ") : null);
    setBusy(false);
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    await processFiles(files);
  }

  function handleDrop(e: React.DragEvent<HTMLButtonElement>) {
    e.preventDefault();
    setDragActive(false);
    const files = Array.from(e.dataTransfer.files ?? []).filter((f) =>
      f.type.startsWith("image/"),
    );
    void processFiles(files);
  }

  function removeAt(i: number) {
    const next = [...photos];
    const [removed] = next.splice(i, 1);
    if (removed) URL.revokeObjectURL(removed.previewUrl);
    onChange(next);
  }

  return (
    <div>
      {photos.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          disabled={disabled || busy}
          className={`flex min-h-[148px] w-full flex-col items-center justify-center rounded-xl border border-dashed px-4 py-7 text-center transition disabled:opacity-50 ${
            dragActive
              ? "border-ink bg-cloud/80 text-ink"
              : "border-steel bg-cloud/30 text-graphite hover:border-ink hover:bg-cloud/55 hover:text-ink"
          }`}
        >
          <span
            aria-hidden
            className="flex h-11 w-11 items-center justify-center rounded-full border border-fog bg-white text-ink shadow-sm"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="8.5" cy="10" r="1.5" />
              <path d="M21 15l-4.5-4.5L7 19" />
            </svg>
          </span>
          <span className="mt-3 text-sm font-semibold text-ink">
            {busy ? "Memproses gambar…" : "Pilih atau tarik gambar program ke sini"}
          </span>
          <span className="mt-1 text-xs text-graphite">
            JPG, PNG atau WebP · {min === max ? `${max} keping` : `${min}–${max} keping`} (format landskap digalakkan)
          </span>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((p, i) => (
            <div
              key={p.previewUrl}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-fog bg-cloud"
            >
              <img
                src={p.previewUrl}
                alt={`Gambar program ${i + 1}`}
                className="h-full w-full object-cover"
              />
              <span
                aria-hidden
                className="absolute left-2 top-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-ink/80 px-1.5 text-[10px] font-semibold tabular-nums text-white"
              >
                {i + 1}
              </span>
              <button
                type="button"
                aria-label={`Buang gambar ${i + 1}`}
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink/85 text-sm leading-none text-white shadow-sm transition hover:bg-ink"
                onClick={() => removeAt(i)}
                disabled={disabled}
              >
                ×
              </button>
            </div>
          ))}

          {photos.length < max && (
            <button
              type="button"
              className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-steel bg-cloud/30 text-graphite transition hover:border-ink hover:bg-cloud/60 hover:text-ink disabled:opacity-50"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              disabled={disabled || busy}
            >
              <span className="text-2xl leading-none">+</span>
              <span className="text-xs font-medium">{busy ? "Memproses…" : "Tambah lagi"}</span>
            </button>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={onPick}
      />

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-graphite">
        <span>Gambar dimampatkan secara automatik sebelum dimuat naik.</span>
        <span className="font-semibold tabular-nums text-ink">
          {photos.length}/{max} gambar
        </span>
      </div>
      {notice && (
        <p className="mt-2 rounded-md border border-fog bg-cloud/60 px-3 py-2 text-xs text-storm-deep">
          {notice}
        </p>
      )}
    </div>
  );
}
