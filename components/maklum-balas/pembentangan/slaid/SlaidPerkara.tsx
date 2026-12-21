"use client";

import { STATUS_MB, STATUS_MB_LABEL } from "@/lib/maklum-balas/enums";
import { KUNCI_PAPAN_PEMUKA, type SlaidPerkara as T } from "@/lib/maklum-balas/pembentangan";
import { DonutStatus, WARNA_STATUS_VAR } from "../Donut";
import KiraNaik from "../KiraNaik";
import Mozek from "../Mozek";
import TeksMuat from "../TeksMuat";
import TeksPerkara from "../TeksPerkara";
import { usePentas } from "../konteks";

/** Satu perkara: teks + tindakan + donut (kiri, 660px); mozek SEMUA sekolah terpakai (kanan). */
export default function SlaidPerkara({ slaid }: { slaid: T }) {
  const { bukaSpot, keKunci } = usePentas();
  const belum = slaid.dijangka - slaid.dihantar;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "660px 1028px", gap: 40, height: "100%" }}>
      <div className="pt-anim" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <span className="pt-lencana-para">Perkara {slaid.para}</span>
          {slaid.mukaSurat ? (
            <span className="pt-samar" style={{ fontSize: 22 }}>
              m/s {slaid.mukaSurat}
            </span>
          ) : null}
          <button
            type="button"
            className="pt-hantu"
            style={{ fontSize: 17, marginLeft: "auto" }}
            onClick={() => keKunci(KUNCI_PAPAN_PEMUKA)}
            title="Kembali ke Papan Pemuka (P)"
          >
            ← Papan Pemuka
          </button>
        </div>
        <TeksPerkara teks={slaid.perkara} maks={34} min={20} style={{ marginTop: 22 }} />
        {slaid.tindakan.trim() ? (
          <div className="pt-kaca pt-tindakan" style={{ flex: "none" }}>
            <p className="pt-label" style={{ fontSize: 15 }}>
              Tindakan
            </p>
            <TeksMuat
              as="p"
              maks={24}
              min={18}
              style={{ fontWeight: 600, margin: "6px 0 0", maxHeight: 132, overflow: "auto", overflowWrap: "anywhere", whiteSpace: "pre-line" }}
              kunci={slaid.tindakan}
            >
              {slaid.tindakan.trim()}
            </TeksMuat>
          </div>
        ) : null}
        <div className="pt-donut-baris">
          <DonutStatus bilangan={slaid.bilangan} jumlah={slaid.dijangka} />
          <div className="pt-legend-v">
            {STATUS_MB.map((s) => (
              <div key={s}>
                <span>
                  <i style={{ background: WARNA_STATUS_VAR[s] }} />
                  {STATUS_MB_LABEL[s]}
                </span>
                <b className="pt-nombor">{slaid.bilangan[s]}</b>
              </div>
            ))}
            <div className="pt-samar">
              <span>
                <i style={{ border: "1.5px dashed var(--samar)" }} />
                Belum menghantar
              </span>
              <b className="pt-nombor">{belum}</b>
            </div>
          </div>
        </div>
        <p style={{ fontSize: 24, margin: "18px 0 0" }}>
          <b style={{ color: "var(--emas)", fontSize: 34 }}>
            <KiraNaik nilai={slaid.dihantar} />
          </b>
          <span className="pt-redup"> / {slaid.dijangka} sekolah telah menghantar</span>
        </p>
      </div>
      <div className="pt-anim" style={{ animationDelay: ".08s", display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
        <Mozek jubin={slaid.jubin} lebar={1028} tinggi={820} onKlik={(kod) => bukaSpot(slaid.perkaraId, kod)} />
        <p className="pt-samar" style={{ fontSize: 17, margin: 0 }}>
          Klik sekolah untuk memaparkan jawapan · ★ sorotan · kotak putus-putus = belum menghantar
        </p>
      </div>
    </div>
  );
}
