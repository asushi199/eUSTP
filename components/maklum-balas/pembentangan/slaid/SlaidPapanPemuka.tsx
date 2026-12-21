"use client";

import type { CSSProperties } from "react";
import { STATUS_MB, STATUS_MB_LABEL } from "@/lib/maklum-balas/enums";
import {
  KUNCI_SEMUA_SOALAN,
  LAJUR_PAPAN,
  kunciPerkara,
  lebarBil,
  type SlaidPapanPemuka as T,
  type UnitSenarai,
} from "@/lib/maklum-balas/pembentangan";
import { BarStatus, CincinKemajuan, WARNA_STATUS_VAR } from "../Donut";
import KiraNaik from "../KiraNaik";
import { usePentas } from "../konteks";

/** Lebih daripada ini baris selajur → KPI dipadatkan supaya senarai mendapat ruang. */
const BARIS_LAPANG = 9;

/**
 * Papan Pemuka Daerah: KPI penghantaran + peratus status (klik = perkara & sekolah berstatus itu)
 * + senarai perkara dikumpul ikut sektor (klik = lompat). KPI & tinggi baris menyesuaikan diri
 * dengan bilangan perkara; yang tidak muat pada satu slaid sudah dibahagi kepada beberapa halaman
 * oleh `binaDek` (KPI keseluruhan diulang pada setiap halaman).
 */
export default function SlaidPapanPemuka({ slaid }: { slaid: T }) {
  const { keKunci, bukaStatus, gerak } = usePentas();
  const { kpi, halaman, jumlahHalaman } = slaid;
  const n = kpi.bilangan.jumlah;
  const pc = (v: number) => (n ? Math.round((v / n) * 100) : 0);
  const peratusHantar = kpi.sekolahJumlah ? Math.round((kpi.sekolahDihantar / kpi.sekolahJumlah) * 100) : 0;

  const padat = jumlahHalaman > 1 || slaid.tinggi > BARIS_LAPANG;
  const gayaSenarai = {
    "--lajur": LAJUR_PAPAN,
    "--baris": slaid.tinggi,
    "--lebar-bil": `${lebarBil(slaid.perkara.map((b) => b.para))}px`,
    "--lebar-bar": padat ? "120px" : "200px",
    "--fon-baris": padat ? "18px" : "20px",
    marginTop: padat ? 18 : 24,
    animationDelay: ".14s",
  } as CSSProperties;

  const unit = (u: UnitSenarai) =>
    u.jenis === "sektor" ? (
      <div key={`s-${u.sektor}`} className="pt-kepala-sektor">
        <span className="pt-potong">{u.sektor}</span>
        <small>{u.sambungan ? "sambungan" : `${u.jumlah} perkara`}</small>
      </div>
    ) : (
      <button
        key={u.baris.perkaraId}
        type="button"
        className="pt-baris-perkara"
        title={u.baris.tajukRingkas}
        onClick={() => keKunci(kunciPerkara(u.baris.perkaraId))}
      >
        <span className="pt-para-kecil pt-potong">{u.baris.para}</span>
        <span className="pt-potong">{u.baris.tajukRingkas}</span>
        <BarStatus bilangan={u.baris.bilangan} jumlah={u.baris.dijangka} tinggi={padat ? 12 : 16} />
        <span className="pt-nombor pt-redup" style={{ textAlign: "right" }}>
          {u.baris.dihantar}/{u.baris.dijangka}
        </span>
      </button>
    );

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div className="pt-anim" style={{ flex: "none", display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 40 }}>
        <div>
          <p className="pt-label">Maklum balas perkara tindakan · seluruh daerah</p>
          <h2 className="pt-tajuk" style={padat ? { fontSize: 52, marginTop: 4 } : undefined}>
            Papan Pemuka Daerah
          </h2>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <p className="pt-redup" style={{ fontSize: 18, margin: 0 }}>
            Klik status atau perkara untuk melihat sekolah
          </p>
          {jumlahHalaman > 1 ? (
            <span className="pt-gerak" role="group" aria-label="Halaman Papan Pemuka">
              <button type="button" disabled={halaman === 1} onClick={() => gerak(-1)} aria-label="Halaman sebelum">
                ←
              </button>
              <span className="pt-nombor">
                {halaman} <small>/ {jumlahHalaman}</small>
              </span>
              <button type="button" disabled={halaman === jumlahHalaman} onClick={() => gerak(1)} aria-label="Halaman seterusnya">
                →
              </button>
            </span>
          ) : null}
          <button
            type="button"
            className="pt-hantu"
            style={{ fontSize: 18, padding: "10px 20px" }}
            onClick={() => keKunci(KUNCI_SEMUA_SOALAN)}
            title="Semua maklum balas satu sekolah"
          >
            Lihat mengikut sekolah →
          </button>
        </div>
      </div>

      <div
        style={{
          flex: "none",
          display: "grid",
          gridTemplateColumns: padat ? "400px minmax(0,1fr)" : "300px minmax(0,1fr)",
          gap: padat ? 20 : 28,
          marginTop: padat ? 18 : 26,
        }}
      >
        {padat ? (
          <div className="pt-kaca pt-anim" style={{ padding: "14px 24px", display: "flex", alignItems: "center", gap: 22 }}>
            <div style={{ position: "relative", width: 112, height: 112, flex: "none" }}>
              <CincinKemajuan nilai={kpi.sekolahDihantar} jumlah={kpi.sekolahJumlah} saiz={112} />
              <b style={{ position: "absolute", inset: 0, display: "grid", placeContent: "center", fontSize: 27 }}>{peratusHantar}%</b>
            </div>
            <div>
              <p className="pt-nombor" style={{ margin: 0, lineHeight: 1.05, whiteSpace: "nowrap" }}>
                <b style={{ fontSize: 50 }}>
                  <KiraNaik nilai={kpi.sekolahDihantar} />
                </b>
                <span className="pt-redup" style={{ fontSize: 24 }}>
                  {" "}
                  / {kpi.sekolahJumlah}
                </span>
              </p>
              <p className="pt-redup" style={{ fontSize: 18, margin: "4px 0 0" }}>
                sekolah telah menghantar
              </p>
            </div>
          </div>
        ) : (
          <div className="pt-kaca pt-anim" style={{ padding: 20, display: "grid", placeItems: "center", textAlign: "center" }}>
            <div style={{ position: "relative", width: 200, height: 200 }}>
              <CincinKemajuan nilai={kpi.sekolahDihantar} jumlah={kpi.sekolahJumlah} />
              <div style={{ position: "absolute", inset: 0, display: "grid", placeContent: "center" }}>
                <b style={{ fontSize: 64, lineHeight: 1 }}>
                  <KiraNaik nilai={kpi.sekolahDihantar} />
                </b>
                <span className="pt-redup" style={{ fontSize: 18 }}>
                  / {kpi.sekolahJumlah} sekolah
                </span>
              </div>
            </div>
            <p className="pt-redup" style={{ fontSize: 18, margin: "8px 0 0" }}>
              telah menghantar ({peratusHantar}%)
            </p>
          </div>
        )}
        <div
          className="pt-kaca pt-anim"
          style={{
            padding: padat ? "14px 28px" : "26px 30px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: padat ? 12 : 22,
            animationDelay: ".06s",
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 12 }}>
            {STATUS_MB.map((s) => (
              <button
                key={s}
                type="button"
                className="pt-kotak-status"
                disabled={kpi.bilangan[s] === 0}
                onClick={() => bukaStatus(s)}
                title={`${kpi.bilangan[s]} jawapan — klik untuk perkara & sekolah`}
              >
                <span className="pt-redup" style={{ display: "block", fontSize: 18, whiteSpace: "nowrap" }}>
                  <i
                    style={{ display: "inline-block", width: 12, height: 12, borderRadius: "50%", marginRight: 8, background: WARNA_STATUS_VAR[s] }}
                  />
                  {STATUS_MB_LABEL[s]}
                </span>
                <b style={padat ? { fontSize: 42, lineHeight: 1.15 } : { fontSize: 54 }}>
                  <KiraNaik nilai={pc(kpi.bilangan[s])} akhiran="%" />
                </b>
                <span className="pt-redup pt-nombor" style={{ fontSize: 18, marginLeft: 10 }}>
                  {kpi.bilangan[s]}
                  <span className="pt-anak-panah" aria-hidden>
                    →
                  </span>
                </span>
              </button>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: padat ? "row" : "column", alignItems: padat ? "center" : "stretch", gap: padat ? 20 : 22 }}>
            <div style={{ flex: padat ? 1 : "none" }}>
              <BarStatus bilangan={kpi.bilangan} jumlah={n} tinggi={padat ? 14 : 22} />
            </div>
            <p className="pt-redup" style={{ fontSize: 16, margin: 0, whiteSpace: "nowrap" }}>
              Peratus daripada {n} jawapan
            </p>
          </div>
        </div>
      </div>

      <div className="pt-kaca pt-anim pt-senarai-perkara" style={gayaSenarai}>
        {slaid.lajur.map((l, i) => (
          <div key={i} className="pt-lajur-perkara">
            {l.map(unit)}
          </div>
        ))}
      </div>
    </div>
  );
}
