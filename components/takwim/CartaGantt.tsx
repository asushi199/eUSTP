"use client";

import { cn } from "@/lib/cn";
import {
  BULAN,
  BULAN_RINGKAS,
  FOKUS,
  barGantt,
  berterusan,
  hariDalamBulan,
  hariDalamTahun,
  indeksHari,
  labelJulat,
  type AktivitiTakwim,
} from "@/lib/takwim/takwim";

const TINGGI_BAR = 18;
const JARAK = 3;

/**
 * Carta Gantt setahun yang sentiasa muat pada lebar skrin (tiada tatal melintang).
 * Telefon: nama di atas garis masa; skrin lebar: nama di lajur kiri.
 * Program berterusan dilipat di bawah supaya aktiviti bertarikh jelas kelihatan.
 */
export default function CartaGantt({
  tahun,
  senarai,
  hariIni,
  onPilih,
  onBulan,
}: {
  tahun: number;
  senarai: AktivitiTakwim[];
  hariIni: string;
  onPilih: (a: AktivitiTakwim) => void;
  onBulan: (bulan: number) => void;
}) {
  const bertarikh = senarai.filter((a) => !berterusan(a));
  const terus = senarai.filter(berterusan);
  const templat = BULAN.map((_, i) => `${hariDalamBulan(tahun, i + 1)}fr`).join(" ");
  const hariIniPct = hariIni.startsWith(`${tahun}-`)
    ? ((indeksHari(tahun, hariIni) + 0.5) / hariDalamTahun(tahun)) * 100
    : null;
  const baris = { tahun, templat, hariIniPct, onPilih };

  return (
    // `clip` (bukan `hidden`) supaya kepala bulan boleh melekat semasa menatal.
    <section className="card [overflow:clip]" aria-label={`Carta Gantt ${tahun}`}>
      <div className="sticky top-16 z-20 flex rounded-t-xl border-b border-fog bg-white text-[11px] font-semibold sm:text-xs">
        <div className="hidden w-72 shrink-0 items-center px-3 lg:flex">Aktiviti</div>
        <div className="grid min-w-0 flex-1 px-2 lg:px-0" style={{ gridTemplateColumns: templat }}>
          {BULAN_RINGKAS.map((b, i) => (
            <button
              key={b}
              type="button"
              onClick={() => onBulan(i + 1)}
              className="h-11 min-w-0 border-l border-fog text-center first:border-l-0 hover:bg-cloud lg:first:border-l"
              aria-label={`Buka agenda ${BULAN[i]}`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {bertarikh.length === 0 ? (
        <p className="px-4 py-5 text-sm text-graphite">Tiada aktiviti bertarikh sepadan.</p>
      ) : (
        <Kumpulan senarai={bertarikh} {...baris} />
      )}

      {terus.length > 0 ? (
        <details className="group border-t border-fog" open={bertarikh.length === 0}>
          <summary className="flex min-h-[2.75rem] cursor-pointer list-none items-center gap-2 bg-cloud px-4 py-2 text-sm [&::-webkit-details-marker]:hidden">
            <span className="font-semibold">Program berterusan</span>
            <span className="text-graphite">{terus.length}</span>
            <span className="ml-auto text-lg text-graphite transition-transform group-open:rotate-90" aria-hidden>
              ›
            </span>
          </summary>
          <Kumpulan senarai={terus} {...baris} />
        </details>
      ) : null}
    </section>
  );
}

type PropBaris = {
  tahun: number;
  templat: string;
  hariIniPct: number | null;
  onPilih: (a: AktivitiTakwim) => void;
};

function Kumpulan({ senarai, ...p }: PropBaris & { senarai: AktivitiTakwim[] }) {
  return (
    <>
      {FOKUS.map((f) => {
        const baris = senarai.filter((a) => a.fokus === f.kod);
        if (baris.length === 0) return null;
        return (
          <div key={f.kod}>
            <h3 className="px-3 py-1 text-xs font-semibold text-white" style={{ background: f.warna }}>
              {f.label}
            </h3>
            {baris.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => p.onPilih(a)}
                className="block w-full border-b border-fog text-left hover:bg-cloud focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink lg:flex"
                aria-label={`${a.aktiviti}: ${a.sesi.map((s) => labelJulat(s.mula, s.tamat)).join(", ")}${a.perluPpd ? ", perlu Tuan PPD" : ""}`}
              >
                <span className="flex items-start gap-2 px-3 pt-2 text-[13px] leading-snug lg:w-72 lg:shrink-0 lg:items-center lg:py-2 lg:text-xs">
                  <span className="min-w-0 flex-1 break-words">{a.aktiviti}</span>
                  {a.perluPpd ? (
                    <span className="shrink-0 rounded bg-amber-100 px-1 text-[10px] font-bold leading-4 text-amber-900">PPD</span>
                  ) : null}
                </span>
                <span className="block px-2 lg:hidden">
                  <Trek aktiviti={a} warna={f.warna} lebarPx={325} {...p} />
                </span>
                <span className="hidden min-w-0 flex-1 lg:block">
                  <Trek aktiviti={a} warna={f.warna} lebarPx={560} {...p} />
                </span>
              </button>
            ))}
          </div>
        );
      })}
    </>
  );
}

/** Garis masa satu aktiviti. `lebarPx` = lebar terkecil yang dijangka, supaya label tidak bertindih. */
function Trek({
  aktiviti: a,
  warna,
  lebarPx,
  tahun,
  templat,
  hariIniPct,
}: Omit<PropBaris, "onPilih"> & { aktiviti: AktivitiTakwim; warna: string; lebarPx: number }) {
  const { bar, lorong } = barGantt(tahun, a.sesi, lebarPx, (l) => l.length * 6.5 + 6);
  return (
    <span className="relative flex h-full items-center">
      <span className="pointer-events-none absolute inset-0 grid" style={{ gridTemplateColumns: templat }} aria-hidden>
        {BULAN.map((b, i) => (
          <span key={b} className={cn("border-l border-fog", i === 0 && "border-transparent lg:border-fog")} />
        ))}
      </span>
      {hariIniPct == null ? null : (
        <span className="pointer-events-none absolute inset-y-0 w-px bg-bloom-deep" style={{ left: `${hariIniPct}%` }} aria-hidden />
      )}
      <span className="relative my-1.5 block w-full" style={{ height: lorong * TINGGI_BAR + (lorong - 1) * JARAK }}>
        {bar.map((b) => {
          const tempoh = b.sesi.jenis === "TEMPOH";
          return (
            <span
              key={b.sesi.id}
              title={[labelJulat(b.sesi.mula, b.sesi.tamat), b.sesi.catatan].filter(Boolean).join(" · ")}
              className="absolute overflow-hidden whitespace-nowrap rounded-sm text-center text-[11px] font-semibold tabular-nums"
              style={{
                left: `${b.kiri}%`,
                width: `${b.lebar}%`,
                top: b.lorong * (TINGGI_BAR + JARAK),
                height: TINGGI_BAR,
                lineHeight: `${tempoh ? TINGGI_BAR - 2 : TINGGI_BAR}px`,
                ...(tempoh
                  ? { background: `${warna}2E`, border: `1px solid ${warna}`, color: warna }
                  : { background: warna, color: "#fff" }),
              }}
            >
              {tempoh && (b.lebar / 100) * lebarPx > 90 ? labelJulat(b.sesi.mula, b.sesi.tamat) : b.label}
            </span>
          );
        })}
      </span>
    </span>
  );
}
