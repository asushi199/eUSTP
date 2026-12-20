"use client";

import { useRef, useState } from "react";
import { compressImageForLaporan } from "@/lib/client/compress-image";
import { LAPORAN_MAX_PHOTOS, LAPORAN_MIN_PHOTOS } from "@/lib/laporan/photos";

export type PickedPhoto = { file: File; previewUrl: string };

/** Pemilih gambar landskap (1–4 keping) dengan mampatan pelayar automatik ke JPEG. */
export default function PhotoInput({
  photos,
  onChange,
  disabled,
}: {
  photos: PickedPhoto[];
  onChange: (next: PickedPhoto[]) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setBusy(true);
    setNotice(null);
    const next = [...photos];
    const notices: string[] = [];
    for (const raw of files) {
      if (next.length >= LAPORAN_MAX_PHOTOS) {
        notices.push(`Maksimum ${LAPORAN_MAX_PHOTOS} gambar sahaja dibenarkan.`);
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

  function removeAt(i: number) {
    const next = [...photos];
    const [removed] = next.splice(i, 1);
    if (removed) URL.revokeObjectURL(removed.previewUrl);
    onChange(next);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {photos.map((p, i) => (
          <div key={p.previewUrl} className="relative">
            <img
              src={p.previewUrl}
              alt={`Gambar program ${i + 1}`}
              className="h-24 w-32 rounded-lg border hairline object-cover"
            />
            <button
              type="button"
              aria-label={`Buang gambar ${i + 1}`}
              className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs text-white hover:bg-charcoal"
              onClick={() => removeAt(i)}
              disabled={disabled}
            >
              ×
            </button>
          </div>
        ))}
        {photos.length < LAPORAN_MAX_PHOTOS && (
          <button
            type="button"
            className="flex h-24 w-32 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-steel text-graphite transition hover:border-ink hover:text-ink disabled:opacity-50"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || busy}
          >
            <span className="text-2xl leading-none">+</span>
            <span className="text-[11px]">{busy ? "Memproses…" : "Tambah gambar"}</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={onPick}
      />
      <p className="mt-2 text-xs text-graphite">
        Minimum {LAPORAN_MIN_PHOTOS} dan maksimum {LAPORAN_MAX_PHOTOS} gambar (format landskap
        digalakkan). Gambar dimampatkan secara automatik ({photos.length}/{LAPORAN_MAX_PHOTOS}).
      </p>
      {notice && <p className="mt-1 text-xs text-storm-deep">{notice}</p>}
    </div>
  );
}
