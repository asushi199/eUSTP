"use client";

import { useState, useTransition } from "react";
import type { HasilSesi } from "@/lib/actions/sesi";

/** Butang log keluar dari jauh (satu peranti atau semua) dengan pengesahan. */
export default function ButangTamatSesi({
  tindakan,
  label,
  sahkan,
}: {
  tindakan: () => Promise<HasilSesi>;
  label: string;
  sahkan: string;
}) {
  const [pending, startTransition] = useTransition();
  const [ralat, setRalat] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <button
        type="button"
        className="btn-outline-ink h-11 px-4 text-xs disabled:opacity-50"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(sahkan)) return;
          setRalat(null);
          startTransition(async () => {
            try {
              const res = await tindakan();
              if (!res.ok) setRalat(res.error ?? "Gagal. Sila cuba semula.");
            } catch {
              setRalat("Gagal. Sila cuba semula.");
            }
          });
        }}
      >
        {pending ? "Memproses…" : label}
      </button>
      {ralat ? (
        <p role="alert" className="text-xs text-bloom-deep">
          {ralat}
        </p>
      ) : null}
    </div>
  );
}
