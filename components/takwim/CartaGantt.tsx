"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import {
  BULAN,
  FOKUS,
  barGantt,
  hariDalamBulan,
  hariDalamTahun,
  indeksHari,
  labelJulat,
  mingguBulan,
  type AktivitiTakwim,
} from "@/lib/takwim/takwim";

const TINGGI_BAR = 18;
const JARAK = 3;

/**
 * Carta Gantt setahun: baris = aktiviti (dikumpul ikut fokus), lajur = bulan.
 * "Setahun" muat pada skrin; "Terperinci" lebih lebar dengan minggu M1–M6.
 */
export default function CartaGantt({
  tahun,
  senarai,
  hariIni,
  onPilih,
}: {
  tahun: number;
  senarai: AktivitiTakwim[];
  hariIni: string;
  onPilih: (a: AktivitiTakwim) => void;
}) {
  const [terperinci, setTerperinci] = useState(false);
  const jumlah = hariDalamTahun(tahun);
  const lebarPx = terperinci ? 1680 : 720;
  const hariIniPct = hariIni.startsWith(`${tahun}-`) ? ((indeksHari(tahun, hariIni) + 0.5) / jumlah) * 100 : null;
  const bulan = BULAN.map((nama, i) => ({ nama, no: i + 1, hari: hariDalamBulan(tahun, i + 1) }));
  const templat = bulan.map((b) => `${b.hari}fr`).join(" ");

  const garis = (
    <div className="pointer-events-none absolute inset-0 grid" style={{ gridTemplateColumns: templat }} aria-hidden>
      {bulan.map((b) => (
        <div key={b.no} className="border-l border-fog" />
      ))}
    </div>
  );
  const penandaHariIni =
    hariIniPct == null ? null : (
      <div className="pointer-events-none absolute inset-y-0 w-px bg-bloom-deep" style={{ left: `${hariIniPct}%` }} aria-hidden />
    );
  const lajurNama = "sticky left-0 z-20 w-40 shrink-0 border-r border-fog sm:w-72";

  return (
    <section className="card overflow-hidden" aria-label={`Carta Gantt ${tahun}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-fog px-4 py-3 text-xs text-graphite">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-graphite" aria-hidden /> Tarikh tertentu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-6 rounded-sm border border-graphite bg-graphite/20" aria-hidden /> Berterusan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-900">PPD</span> Perlu Tuan PPD
          </span>
        </div>
        <div className="inline-flex rounded-md border border-fog p-0.5">
          {(
            [
              [false, "Setahun"],
              [true, "Terperinci"],
            ] as const
          ).map(([v, l]) => (
            <button
              key={l}
              type="button"
              aria-pressed={terperinci === v}
              onClick={() => setTerperinci(v)}
              className={cn(
                "h-9 rounded px-3 text-xs font-semibold",
                terperinci === v ? "bg-ink text-white" : "text-graphite hover:text-ink",
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[75vh] overflow-auto">
        <div className={terperinci ? "w-max" : "min-w-full w-max sm:w-full"}>
          <div className="sticky top-0 z-30 flex border-b border-fog bg-white text-xs font-semibold">
            <div className={cn(lajurNama, "flex items-end bg-white px-3 py-2")}>Aktiviti</div>
            <div className="flex-1" style={{ minWidth: lebarPx }}>
              <div className="grid" style={{ gridTemplateColumns: templat }}>
                {bulan.map((b) => (
                  <div key={b.no} className="overflow-hidden border-l border-fog py-2 text-center">
                    {terperinci ? b.nama : b.nama.slice(0, 3)}
                  </div>
                ))}
              </div>
              {terperinci ? (
                <div className="grid border-t border-fog font-normal text-graphite" style={{ gridTemplateColumns: templat }}>
                  {bulan.map((b) => {
                    const m = mingguBulan(tahun, b.no);
                    return (
                      <div
                        key={b.no}
                        className="grid border-l border-fog"
                        style={{ gridTemplateColumns: m.map((x) => `${x.tamat - x.mula + 1}fr`).join(" ") }}
                      >
                        {m.map((x) => (
                          <span
                            key={x.no}
                            className="overflow-hidden py-0.5 text-center text-[10px]"
                            title={`Minggu ${x.no}: ${x.mula}–${x.tamat} ${b.nama}`}
                          >
                            {x.tamat - x.mula >= 3 ? `M${x.no}` : ""}
                          </span>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {FOKUS.map((f) => {
            const baris = senarai.filter((a) => a.fokus === f.kod);
            if (baris.length === 0) return null;
            return (
              <div key={f.kod}>
                <div className="flex text-white" style={{ background: f.warna }}>
                  <div className="sticky left-0 z-20 px-3 py-1.5 text-xs font-semibold" style={{ background: f.warna }}>
                    {f.label}
                  </div>
                </div>
                {baris.map((a) => {
                  const { bar, lorong } = barGantt(tahun, a.sesi, lebarPx, (l) => l.length * 6.5 + (terperinci ? 10 : 7));
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onPilih(a)}
                      className="group flex w-full border-b border-fog text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                      aria-label={`${a.aktiviti}: ${a.sesi.map((s) => labelJulat(s.mula, s.tamat)).join(", ")}${a.perluPpd ? ", perlu Tuan PPD" : ""}`}
                    >
                      <span className={cn(lajurNama, "flex items-center gap-2 bg-white px-3 py-2 text-xs leading-snug group-hover:bg-cloud")}>
                        <span className="min-w-0 flex-1 break-words">{a.aktiviti}</span>
                        {a.perluPpd ? (
                          <span className="shrink-0 rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-900">PPD</span>
                        ) : null}
                      </span>
                      <span className="relative flex flex-1 items-center group-hover:bg-cloud/60" style={{ minWidth: lebarPx }}>
                        {garis}
                        {penandaHariIni}
                        <span
                          className="relative my-2 block w-full"
                          style={{ height: lorong * TINGGI_BAR + (lorong - 1) * JARAK }}
                        >
                          {bar.map((b) => (
                            <span
                              key={b.sesi.id}
                              title={[labelJulat(b.sesi.mula, b.sesi.tamat), b.sesi.catatan].filter(Boolean).join(" · ")}
                              className="absolute overflow-hidden whitespace-nowrap rounded-sm text-center text-[11px] font-semibold tabular-nums"
                              style={{
                                left: `${b.kiri}%`,
                                width: `${b.lebar}%`,
                                top: b.lorong * (TINGGI_BAR + JARAK),
                                height: TINGGI_BAR,
                                lineHeight: `${b.sesi.jenis === "TEMPOH" ? TINGGI_BAR - 2 : TINGGI_BAR}px`,
                                ...(b.sesi.jenis === "TEMPOH"
                                  ? { background: `${f.warna}2E`, border: `1px solid ${f.warna}`, color: f.warna }
                                  : { background: f.warna, color: "#fff" }),
                              }}
                            >
                              {b.sesi.jenis === "TEMPOH" && (b.lebar / 100) * lebarPx > 90
                                ? labelJulat(b.sesi.mula, b.sesi.tamat)
                                : b.label}
                            </span>
                          ))}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
