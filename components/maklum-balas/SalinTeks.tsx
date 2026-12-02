"use client";

import { useState } from "react";

type Props = {
  id: string;
  label: string;
  nilai: string;
  /** Teks berbilang baris (textarea) — cth. mesej WhatsApp. */
  berbilang?: boolean;
  butang?: string;
  keterangan?: string;
};

/** Paparan nilai baca-sahaja + butang salin ke papan klip. */
export default function SalinTeks({ id, label, nilai, berbilang = false, butang = "Salin", keterangan }: Props) {
  const [mesej, setMesej] = useState<string | null>(null);

  async function salin() {
    try {
      await navigator.clipboard.writeText(nilai);
      setMesej("Disalin.");
    } catch {
      setMesej("Gagal salin — pilih teks dan salin secara manual.");
    }
    window.setTimeout(() => setMesej(null), 2500);
  }

  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className={berbilang ? "space-y-2" : "flex gap-2"}>
        {berbilang ? (
          <textarea
            id={id}
            className="textarea font-mono text-xs"
            rows={Math.min(10, nilai.split("\n").length + 1)}
            readOnly
            value={nilai}
            onFocus={(e) => e.currentTarget.select()}
          />
        ) : (
          <input
            id={id}
            className="input min-w-0 flex-1 font-mono text-xs"
            readOnly
            value={nilai}
            onFocus={(e) => e.currentTarget.select()}
          />
        )}
        <button type="button" className="btn-outline-ink shrink-0" onClick={() => void salin()}>
          {butang}
        </button>
      </div>
      {keterangan ? <p className="mt-1 text-xs text-graphite">{keterangan}</p> : null}
      {mesej ? (
        <p className="mt-1 text-xs text-graphite" role="status">
          {mesej}
        </p>
      ) : null}
    </div>
  );
}
