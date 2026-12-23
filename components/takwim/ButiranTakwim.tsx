"use client";

import { useState, useTransition } from "react";
import { padamTakwim, type HasilTakwim } from "@/lib/actions/takwim";
import {
  bilHari,
  fokusOleh,
  labelJulat,
  labelMasa,
  namaHari,
  type AktivitiTakwim,
  type SesiTakwim,
} from "@/lib/takwim/takwim";
import LencanaTakwim from "./Lencana";

const LABEL_SENTRA: Record<SesiTakwim["sentraStatus"], string> = {
  TIADA: "NEXa sahaja",
  MENUNGGU: "Menunggu Sentra",
  SIAP: "Dalam Sentra",
  GAGAL: "Gagal ke Sentra",
};

function masaPenuh(s: SesiTakwim): string {
  if (s.jenis === "TEMPOH") return "Sepanjang tempoh";
  const jam = `${s.mula.slice(11)}–${s.tamat.slice(11)}`;
  return bilHari(s.mula, s.tamat) > 1 ? `${labelMasa(s)}, ${jam}` : `${namaHari(s.mula)}, ${jam}`;
}

export default function ButiranTakwim({
  aktiviti: a,
  onSunting,
  onPadam,
}: {
  aktiviti: AktivitiTakwim;
  onSunting: () => void;
  onPadam: (r: Extract<HasilTakwim, { ok: true }>["segerak"]) => void;
}) {
  const [ralat, setRalat] = useState<string | null>(null);
  const [memadam, mula] = useTransition();
  const f = fokusOleh(a.fokus);

  function padam() {
    if (!window.confirm(`Padam "${a.aktiviti}"? Semua tarikhnya di Sentra turut dipadam.`)) return;
    setRalat(null);
    mula(async () => {
      const r = await padamTakwim(a.id);
      if (r.ok) onPadam(r.segerak);
      else setRalat(r.error);
    });
  }

  const medan: [string, string][] = [
    ["Fokus", f.label],
    ["Sasaran", a.sasaran],
    ["Lokasi", a.lokasi],
    ["Penceramah / J&J", a.pelaksana],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        <LencanaTakwim aktiviti={a} penuh />
      </div>
      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[9rem_1fr]">
        {medan.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-graphite">{k}</dt>
            <dd className="mb-1 break-words sm:mb-0">{v || "—"}</dd>
          </div>
        ))}
      </dl>
      <div>
        <h3 className="text-sm font-semibold">Tarikh</h3>
        <ul className="mt-2 divide-y divide-fog rounded-lg border border-fog">
          {a.sesi.map((s) => (
            <li key={s.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-3 py-2.5 text-sm">
              <div>
                <p className="font-semibold tabular-nums">{labelJulat(s.mula, s.tamat)}</p>
                <p className="text-graphite">
                  {masaPenuh(s)}
                  {s.catatan ? ` · ${s.catatan}` : ""}
                </p>
                {s.sentraStatus === "GAGAL" && s.sentraRalat ? (
                  <p className="mt-0.5 text-bloom-deep">{s.sentraRalat}</p>
                ) : null}
              </div>
              <span className="status-badge">
                <span
                  className={`status-dot ${
                    s.sentraStatus === "GAGAL" ? "bg-bloom-deep" : s.sentraStatus === "SIAP" ? "bg-ink" : "bg-steel"
                  }`}
                />
                {LABEL_SENTRA[s.sentraStatus]}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {ralat ? (
        <p className="text-sm font-medium text-bloom-deep" role="alert">
          {ralat}
        </p>
      ) : null}
      {a.bolehUrus ? (
        <div className="flex flex-wrap items-center gap-3 border-t border-fog pt-4">
          <button type="button" className="btn-ink" onClick={onSunting} disabled={memadam}>
            Sunting
          </button>
          <button
            type="button"
            className="h-11 px-3 text-sm font-semibold text-bloom-deep hover:underline disabled:opacity-50"
            onClick={padam}
            disabled={memadam}
          >
            {memadam ? "Memadam…" : "Padam"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
