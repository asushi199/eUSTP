"use client";

import { cn } from "@/lib/cn";
import {
  BULAN,
  BULAN_RINGKAS,
  agendaBulan,
  fokusOleh,
  labelJulat,
  labelMasa,
  namaHari,
  type AktivitiTakwim,
  type RingkasanBulan,
} from "@/lib/takwim/takwim";
import { cutiBulan, cutiDalamJulat } from "@/lib/takwim/cuti";
import Berterusan from "./Berterusan";
import KalendarBulan, { KepalaBulan, TitikCuti } from "./KalendarBulan";
import LencanaTakwim from "./Lencana";

type Kumpulan = { bulan: number } & ReturnType<typeof agendaBulan>;

export default function AgendaTakwim({
  tahun,
  bulan,
  onBulan,
  modCarian,
  kumpulan,
  senarai,
  ringkasan,
  berterusan,
  hariIni,
  onPilih,
}: {
  tahun: number;
  bulan: number;
  onBulan: (b: number) => void;
  modCarian: boolean;
  kumpulan: Kumpulan[];
  senarai: AktivitiTakwim[];
  ringkasan: RingkasanBulan[];
  /** Padanan carian yang tiada tarikh tertentu. */
  berterusan: AktivitiTakwim[];
  hariIni: string;
  onPilih: (a: AktivitiTakwim) => void;
}) {
  const bulanIni = hariIni.startsWith(`${tahun}-`) ? Number(hariIni.slice(5, 7)) : null;
  const seterusnya = ringkasan.find((r) => r.bulan > bulan && r.bilangan > 0);
  return (
    <div className="space-y-3">
      {modCarian ? null : (
        <nav className="grid grid-cols-6 gap-1 lg:grid-cols-12" aria-label="Pilih bulan">
          {ringkasan.map((r) => {
            const on = r.bulan === bulan;
            const puasa = cutiBulan(tahun, r.bulan).some((c) => c.jenis === "puasa");
            return (
              <button
                key={r.bulan}
                type="button"
                aria-pressed={on}
                aria-label={`${BULAN[r.bulan - 1]}: ${r.bilangan} aktiviti bertarikh${r.ppd ? ", ada yang perlu Tuan PPD" : ""}${puasa ? ", bulan puasa" : ""}${r.bulan === bulanIni ? " (bulan ini)" : ""}`}
                onClick={() => onBulan(r.bulan)}
                className={cn(
                  "relative flex h-12 flex-col items-center justify-center rounded-md border text-xs font-semibold leading-tight",
                  on ? "border-ink bg-ink text-white" : "border-fog bg-white text-ink hover:border-steel",
                )}
              >
                <span className={cn(r.bulan === bulanIni && "underline decoration-2 underline-offset-2")}>
                  {BULAN_RINGKAS[r.bulan - 1]}
                </span>
                <span className={cn("text-[11px] font-medium tabular-nums", on ? "text-white/80" : "text-graphite")}>
                  {r.bilangan || "–"}
                </span>
                {r.ppd ? <span className="absolute right-1 top-0.5 text-[10px] leading-3" aria-hidden>★</span> : null}
                {puasa ? <span className="absolute inset-x-2 bottom-0.5 h-[3px] rounded-full bg-cyan-400" aria-hidden /> : null}
              </button>
            );
          })}
        </nav>
      )}

      {modCarian ? null : (
        <KalendarBulan tahun={tahun} bulan={bulan} senarai={senarai} hariIni={hariIni} onPilih={onPilih} />
      )}

      {modCarian && kumpulan.length === 0 && berterusan.length === 0 ? (
        <p className="card p-6 text-center text-sm text-graphite">Tiada aktiviti sepadan.</p>
      ) : null}

      {kumpulan.map((g) => (
        <section key={g.bulan} className="space-y-3">
          <div className="card overflow-hidden">
            <KepalaBulan
              tahun={tahun}
              bulan={g.bulan}
              bilangan={`${g.bilangan} ${modCarian ? "padanan" : "aktiviti"}`}
            />
            {g.minggu.length === 0 ? (
              <div className="border-t border-fog px-4 py-5 text-sm text-graphite">
                <p>Tiada aktiviti bertarikh pada bulan ini.</p>
                {seterusnya ? (
                  <button
                    type="button"
                    className="mt-1 min-h-[2.75rem] font-semibold text-ink underline underline-offset-4"
                    onClick={() => onBulan(seterusnya.bulan)}
                  >
                    Aktiviti seterusnya: {BULAN[seterusnya.bulan - 1]} ({seterusnya.bilangan})
                  </button>
                ) : null}
              </div>
            ) : null}
            {g.minggu.map((m) => {
              // Minggu yang sudah berlalu dilipat; carian sentiasa dibuka.
              const lepas =
                g.bulan === bulanIni &&
                m.tamat < hariIni &&
                m.hari.every((h) => h.item.every((x) => x.sesi.tamat.slice(0, 10) < hariIni));
              return (
                <details key={`${g.bulan}-${m.no}`} open={modCarian || !lepas}>
                  <summary className="flex cursor-pointer items-center gap-2 border-y border-fog bg-cloud px-4 py-1.5 text-xs text-graphite">
                    <span className="font-semibold text-ink">Minggu {m.no}</span>
                    <span>{labelJulat(m.mula, m.tamat)}</span>
                    <span className="ml-auto">{lepas ? `Berlalu · ${m.bilangan}` : m.bilangan}</span>
                  </summary>
                  <div className="divide-y divide-fog">
                    {m.hari.map((h) => (
                      <div key={h.tarikh} className="flex gap-2 px-2 py-1.5 sm:gap-3 sm:px-4">
                        <div className={cn("w-12 shrink-0 rounded-md py-2 text-center", h.tarikh === hariIni && "bg-ink text-white")}>
                          <span className="block text-xl font-semibold leading-none tabular-nums">{Number(h.tarikh.slice(8))}</span>
                          <span className={cn("mt-1 block text-[11px]", h.tarikh === hariIni ? "text-white/80" : "text-graphite")}>
                            {namaHari(h.tarikh)}
                          </span>
                        </div>
                        <ul className="min-w-0 flex-1">
                          {h.item.map(({ aktiviti: a, sesi }) => (
                            <li key={sesi.id}>
                              <button
                                type="button"
                                onClick={() => onPilih(a)}
                                className="flex w-full flex-col items-start gap-1 rounded-md border-l-[3px] px-3 py-1.5 text-left hover:bg-cloud sm:flex-row sm:justify-between sm:gap-3"
                                style={{ borderLeftColor: fokusOleh(a.fokus).warna }}
                              >
                                <span className="min-w-0">
                                  <span className="block text-sm font-semibold leading-5">
                                    {a.aktiviti}
                                    {sesi.catatan ? <span className="font-normal text-graphite"> · {sesi.catatan}</span> : null}
                                  </span>
                                  <span className="mt-0.5 block text-xs leading-4 text-graphite">
                                    {[
                                      sesi.mula.slice(0, 10) === sesi.tamat.slice(0, 10)
                                        ? labelMasa(sesi)
                                        : labelJulat(sesi.mula, sesi.tamat),
                                      a.lokasi,
                                      fokusOleh(a.fokus).ringkas,
                                    ]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </span>
                                  <CutiAktiviti mula={sesi.mula} tamat={sesi.tamat} />
                                </span>
                                <span className="flex shrink-0 flex-wrap gap-1 empty:hidden">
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
              );
            })}
          </div>
          {modCarian ? null : <Berterusan key={g.bulan} item={g.tempoh} onPilih={onPilih} />}
        </section>
      ))}

      {modCarian ? (
        <Berterusan buka item={berterusan.map((a) => ({ aktiviti: a, sesi: a.sesi[0] }))} onPilih={onPilih} />
      ) : null}
    </div>
  );
}

/** Makluman jika tarikh aktiviti jatuh pada cuti Perak: merah = kelepasan am, kuning = cuti sekolah, biru kehijauan = bulan puasa. */
function CutiAktiviti({ mula, tamat }: { mula: string; tamat: string }) {
  return cutiDalamJulat(mula, tamat).map((c) => (
    <span
      key={c.mula + c.nama}
      className={cn(
        "mr-1 mt-1 inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-xs font-medium leading-4",
        c.jenis === "umum"
            ? "bg-rose-50 text-bloom-deep"
            : c.jenis === "sekolah"
              ? "bg-yellow-100 text-yellow-900"
              : "bg-cyan-100 text-cyan-950",
      )}
    >
      <TitikCuti jenis={c.jenis} />
      {c.nama}
    </span>
  ));
}
