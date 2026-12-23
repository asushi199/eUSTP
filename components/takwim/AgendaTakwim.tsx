"use client";

import {
  BULAN,
  agendaBulan,
  fokusOleh,
  labelJulat,
  labelMasa,
  namaHari,
  type AktivitiTakwim,
} from "@/lib/takwim/takwim";
import LencanaTakwim from "./Lencana";

type Kumpulan = { bulan: number } & ReturnType<typeof agendaBulan>;

export default function AgendaTakwim({
  tahun,
  bulan,
  onBulan,
  modCarian,
  kumpulan,
  onPilih,
}: {
  tahun: number;
  bulan: number;
  onBulan: (b: number) => void;
  modCarian: boolean;
  kumpulan: Kumpulan[];
  onPilih: (a: AktivitiTakwim) => void;
}) {
  const butang = "grid h-11 w-11 place-items-center text-lg text-graphite hover:bg-cloud hover:text-ink disabled:opacity-30";
  return (
    <div className="space-y-4">
      {modCarian ? null : (
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center overflow-hidden rounded-md border border-fog bg-white">
            <button type="button" className={butang} onClick={() => onBulan(bulan - 1)} disabled={bulan === 1} aria-label="Bulan sebelum">
              ‹
            </button>
            <span className="min-w-[10rem] border-x border-fog px-3 text-center text-sm font-semibold" aria-live="polite">
              {BULAN[bulan - 1]} {tahun}
            </span>
            <button type="button" className={butang} onClick={() => onBulan(bulan + 1)} disabled={bulan === 12} aria-label="Bulan seterusnya">
              ›
            </button>
          </div>
          <span className="text-sm text-graphite">{kumpulan[0]?.bilangan ?? 0} aktiviti bertarikh</span>
        </div>
      )}

      {kumpulan.length === 0 ? (
        <p className="card p-8 text-center text-sm text-graphite">
          Tiada aktiviti bertarikh sepadan. Aktiviti berterusan dipapar dalam Carta Gantt.
        </p>
      ) : null}

      {kumpulan.map((g) => (
        <section key={g.bulan} className="space-y-3">
          {modCarian ? (
            <h2 className="text-base font-semibold">
              {BULAN[g.bulan - 1]} {tahun} <span className="text-sm font-normal text-graphite">· {g.bilangan} padanan</span>
            </h2>
          ) : null}

          {!modCarian && g.tempoh.length > 0 ? (
            <div className="card p-4">
              <h3 className="text-sm font-semibold">Berterusan pada bulan ini</h3>
              <ul className="mt-1">
                {g.tempoh.map(({ aktiviti: a, sesi }) => (
                  <li key={sesi.id}>
                    <button
                      type="button"
                      onClick={() => onPilih(a)}
                      className="flex w-full items-baseline gap-2 rounded-md px-1 py-1.5 text-left text-sm hover:bg-cloud"
                    >
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: fokusOleh(a.fokus).warna }} aria-hidden />
                      <span className="min-w-0 flex-1">{a.aktiviti}</span>
                      <span className="shrink-0 text-xs text-graphite tabular-nums">{labelJulat(sesi.mula, sesi.tamat)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {g.minggu.length === 0 ? (
            <p className="card p-8 text-center text-sm text-graphite">Tiada aktiviti bertarikh pada bulan ini.</p>
          ) : null}

          {g.minggu.map((m) => (
            <details key={`${g.bulan}-${m.no}`} open className="card overflow-hidden">
              <summary className="flex cursor-pointer flex-wrap items-center gap-2 bg-cloud px-4 py-3 text-sm">
                <span className="font-semibold">Minggu {m.no}</span>
                <span className="text-graphite">{labelJulat(m.mula, m.tamat)}</span>
                <span className="ml-auto text-xs text-graphite">{m.bilangan} aktiviti</span>
              </summary>
              <div className="divide-y divide-fog">
                {m.hari.map((h) => (
                  <div key={h.tarikh} className="flex gap-3 px-4 py-3">
                    <div className="w-14 shrink-0 text-center">
                      <span className="block text-2xl font-semibold leading-none tabular-nums">{Number(h.tarikh.slice(8))}</span>
                      <span className="mt-1 block text-xs text-graphite">{namaHari(h.tarikh)}</span>
                    </div>
                    <ul className="min-w-0 flex-1 border-l border-fog pl-3">
                      {h.item.map(({ aktiviti: a, sesi }) => (
                        <li key={sesi.id}>
                          <button
                            type="button"
                            onClick={() => onPilih(a)}
                            className="flex w-full flex-col gap-x-3 gap-y-1 rounded-md px-2 py-2 text-left hover:bg-cloud sm:flex-row sm:items-start"
                          >
                            <span className="w-24 shrink-0 text-xs font-semibold leading-5 text-graphite tabular-nums">
                              {labelMasa(sesi)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold leading-5">
                                {a.aktiviti}
                                {sesi.catatan ? <span className="font-normal text-graphite"> · {sesi.catatan}</span> : null}
                              </span>
                              <span className="mt-0.5 flex items-center gap-1.5 text-xs text-graphite">
                                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: fokusOleh(a.fokus).warna }} aria-hidden />
                                {[fokusOleh(a.fokus).label, a.lokasi].filter(Boolean).join(" · ")}
                              </span>
                            </span>
                            <span className="flex shrink-0 flex-wrap gap-1">
                              <LencanaTakwim aktiviti={a} />
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </section>
      ))}
    </div>
  );
}
