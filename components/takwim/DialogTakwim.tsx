"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** <dialog> natif: fokus terperangkap, Esc menutup. Klik di luar TIDAK menutup (elak hilang isian borang). */
export default function DialogTakwim({
  tajuk,
  onTutup,
  children,
}: {
  tajuk: string;
  onTutup: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={tajuk}
      onCancel={(e) => {
        e.preventDefault();
        onTutup();
      }}
      className="m-auto max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto rounded-xl border border-fog bg-white p-0 text-ink shadow-modal backdrop:bg-ink/50"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-fog bg-white px-5 py-4">
        <h2 className="text-lg font-semibold leading-snug">{tajuk}</h2>
        <button
          type="button"
          onClick={onTutup}
          className="-mr-2 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-md text-xl text-graphite hover:bg-cloud hover:text-ink"
          aria-label="Tutup"
        >
          ×
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
