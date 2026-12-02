"use client";

import type { SlaidPembukaan as T } from "@/lib/maklum-balas/pembentangan";
import KiraNaik from "../KiraNaik";
import { LOGO_PENTAS } from "../Krom";
import { usePentas } from "../konteks";

const TITIK = Array.from({ length: 96 }, (_, i) => {
  const a = (i / 96) * Math.PI * 2 - Math.PI / 2;
  return {
    // Dibundarkan: elak hidrasi tidak sepadan (ketepatan apungan pelayan vs pelayar).
    left: Math.round(322 + Math.cos(a) * 310),
    top: Math.round(322 + Math.sin(a) * 310),
    opacity: Math.round((0.35 + 0.65 * Math.abs(Math.sin(i / 7))) * 100) / 100,
  };
});

/** Muka depan: tajuk borang + sektor; cincin titik emas = hiasan (BUKAN bilangan sekolah). */
export default function SlaidPembukaan({ slaid }: { slaid: T }) {
  const { borang } = usePentas();
  return (
    <div className="pt-buka">
      <div className="pt-anim">
        <span className="pt-plak">
          <img src={LOGO_PENTAS} alt="Kementerian Pendidikan Malaysia — Pejabat Pendidikan Daerah Manjung" />
        </span>
        <p className="pt-label" style={{ marginTop: 44 }}>
          {borang.sektor} · PPD Manjung
        </p>
        <h1>{borang.tajuk || "Maklum Balas Sekolah"}</h1>
        <div className="pt-meta">
          <span>Maklum balas sekolah</span>
          {borang.tarikhTutup ? <span>Tarikh tutup {borang.tarikhTutup}</span> : null}
        </div>
      </div>
      <div className="pt-cincin pt-anim" style={{ animationDelay: ".15s" }}>
        {TITIK.map((t, i) => (
          <span key={i} className="pt-titik" style={t} aria-hidden />
        ))}
        <div className="pt-pusat">
          <b>
            <KiraNaik nilai={slaid.sekolahDihantar} />
          </b>
          <span>SEKOLAH TELAH MENGHANTAR</span>
          <span style={{ marginTop: 10 }}>daripada {slaid.sekolahJumlah} sekolah</span>
        </div>
      </div>
    </div>
  );
}
