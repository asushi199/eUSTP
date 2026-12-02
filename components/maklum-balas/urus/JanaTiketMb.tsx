"use client";

import { useState, useTransition } from "react";
import { urusJanaTiketMb } from "@/lib/actions/maklum-balas-urus";

/** Sektor menjana nombor tiket baharu untuk sekolah yang kehilangan tiket. */
export default function JanaTiketMb({ token, schoolCode }: { token: string; schoolCode: string }) {
  const [pending, startTransition] = useTransition();
  const [tiket, setTiket] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <button
        type="button"
        className="btn-outline-ink btn-sm"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Jana nombor tiket baharu? Tiket lama sekolah ini tidak lagi sah.")) return;
          setError(null);
          startTransition(async () => {
            const res = await urusJanaTiketMb(token, schoolCode);
            if (!res.ok || !res.tiket) {
              setError(res.error ?? "Gagal.");
              return;
            }
            setTiket(res.tiket);
          });
        }}
      >
        {pending ? "Menjana…" : "Jana tiket baharu untuk sekolah"}
      </button>
      {tiket ? (
        <p className="text-sm text-charcoal" role="status">
          Tiket baharu: <span className="font-mono text-base font-semibold tracking-wider text-ink">{tiket}</span> —
          maklumkan kepada sekolah.
        </p>
      ) : null}
      {error ? <p className="text-sm text-bloom-deep">{error}</p> : null}
    </div>
  );
}
