"use client";

import { cn } from "@/lib/cn";
import { cutiBulan, cutiDalamJulat, petakBulan, type Cuti } from "@/lib/takwim/cuti";
import { BULAN, fokusOleh, labelJulat, namaHari, type AktivitiTakwim } from "@/lib/takwim/takwim";

const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];

/**
 * Kepala bulan pada senarai aktiviti. Telefon & tablet: ketik untuk membuka cuti Perak bulan itu
 * (tertutup secara lalai). Skrin lebar: teks biasa kerana cuti sudah kelihatan dalam kalendar dinding.
 */
export function KepalaBulan({ tahun, bulan, bilangan }: { tahun: number; bulan: number; bilangan: string }) {
  const cuti = cutiBulan(tahun, bulan);
  const puasa = cuti.some((c) => c.jenis === "puasa");
  const bilCuti = cuti.filter((c) => c.jenis !== "puasa").length;
  const tajuk = `${BULAN[bulan - 1]} ${tahun}`;
  const kanan = <span className="ml-auto text-xs font-normal text-graphite">{bilangan}</span>;
  return (
    <>
      <h2 className={cn("flex items-baseline gap-3 px-4 py-3 text-base font-semibold", cuti.length > 0 && "max-lg:hidden")}>
        {tajuk}
        {kanan}
      </h2>
      {cuti.length > 0 ? (
        <details className="group lg:hidden">
          <summary className="flex min-h-[3rem] cursor-pointer list-none items-center gap-2 px-4 py-2 text-base font-semibold [&::-webkit-details-marker]:hidden">
            {tajuk}
            <span className="inline-flex items-center gap-1 rounded-full bg-cloud px-2 py-0.5 text-xs font-semibold text-ink">
              {bilCuti} cuti{puasa ? " · puasa" : ""}
              <span className="transition-transform group-open:rotate-90" aria-hidden>
                ›
              </span>
            </span>
            {kanan}
          </summary>
          <div className="border-t border-fog px-4 py-3">
            <h3 className="text-xs font-semibold text-graphite">{puasa ? "Cuti Perak & bulan puasa" : "Cuti Perak"}</h3>
            <ul className="mt-1.5 space-y-1">
              {cuti.map((c) => (
                <li key={c.mula + c.nama} className="flex items-baseline gap-2 text-[13px] leading-5">
                  <TitikCuti jenis={c.jenis} />
                  <span className="w-[5.75rem] shrink-0 font-semibold tabular-nums">{labelJulat(c.mula, c.tamat)}</span>
                  <span className="min-w-0 flex-1">
                    {c.nama}
                    {c.bintang ? "*" : ""}
                  </span>
                </li>
              ))}
            </ul>
            <Petunjuk cuti={cuti} className="mt-2" />
          </div>
        </details>
      ) : null}
    </>
  );
}

/** Kalendar dinding (skrin lebar): cuti Perak + aktiviti bertarikh dalam petak hari. */
export default function KalendarBulan({
  tahun,
  bulan,
  senarai,
  hariIni,
  onPilih,
}: {
  tahun: number;
  bulan: number;
  senarai: AktivitiTakwim[];
  hariIni: string;
  onPilih: (a: AktivitiTakwim) => void;
}) {
  const bertarikh = senarai.flatMap((a) => a.sesi.filter((s) => s.jenis === "TARIKH").map((sesi) => ({ a, sesi })));
  return (
    <section className="card hidden overflow-hidden lg:block" aria-label={`Kalendar ${BULAN[bulan - 1]} ${tahun}`}>
      <div className="flex items-center justify-between gap-4 px-4 py-3">
        <h2 className="text-xl font-semibold">
          {BULAN[bulan - 1]} {tahun}
        </h2>
        <Petunjuk cuti={cutiBulan(tahun, bulan)} />
      </div>
      <table className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            {HARI.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={cn("border-y border-fog bg-cloud py-2 text-xs font-semibold", i === 0 ? "text-bloom-deep" : "text-graphite")}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {petakBulan(tahun, bulan).map((minggu, i) => (
            <tr key={i}>
              {minggu.map((tarikh, j) => {
                if (!tarikh) return <td key={j} className="border border-fog bg-cloud/50 first:border-l-0 last:border-r-0" />;
                const semua = cutiDalamJulat(tarikh, tarikh);
                const cuti = semua.filter((c) => c.jenis !== "puasa");
                const puasa = semua.length > cuti.length;
                const umum = cuti.some((c) => c.jenis === "umum");
                const item = bertarikh.filter(
                  ({ sesi }) => sesi.mula.slice(0, 10) <= tarikh && sesi.tamat.slice(0, 10) >= tarikh,
                );
                return (
                  <td
                    key={j}
                    className={cn(
                      "h-28 border border-fog p-1.5 align-top first:border-l-0 last:border-r-0",
                      umum ? "bg-rose-50" : cuti.length > 0 ? "bg-yellow-100" : puasa && "bg-cyan-50",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-grid h-8 min-w-[2rem] place-items-center rounded-md px-1 text-xl font-bold leading-none tabular-nums",
                        tarikh === hariIni ? "bg-ink text-white" : (umum || j === 0) && "text-bloom-deep",
                      )}
                      aria-label={`${namaHari(tarikh)}, ${labelJulat(tarikh, tarikh)}${tarikh === hariIni ? " (hari ini)" : ""}`}
                    >
                      {Number(tarikh.slice(8))}
                    </span>
                    {puasa ? (
                      <span className="float-right rounded bg-cyan-200 px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-cyan-950">
                        Puasa
                      </span>
                    ) : null}
                    {cuti.map((c) => (
                      <span
                        key={c.nama}
                        className={cn(
                          "mt-0.5 block text-[11px] font-medium leading-tight",
                          c.jenis === "umum" ? "text-bloom-deep" : "text-yellow-900",
                        )}
                      >
                        {c.nama}
                        {c.bintang ? "*" : ""}
                      </span>
                    ))}
                    {item.map(({ a, sesi }) => (
                      <button
                        key={sesi.id}
                        type="button"
                        onClick={() => onPilih(a)}
                        title={a.aktiviti}
                        className="mt-1 block w-full rounded px-1.5 py-1 text-left text-[11px] font-semibold leading-tight text-white hover:opacity-90"
                        style={{ background: fokusOleh(a.fokus).warna }}
                      >
                        <span className="line-clamp-2">{a.aktiviti}</span>
                      </button>
                    ))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

const WARNA_TITIK: Record<Cuti["jenis"], string> = {
  umum: "bg-bloom-deep",
  sekolah: "bg-yellow-400",
  puasa: "bg-cyan-400",
};

export function TitikCuti({ jenis }: { jenis: Cuti["jenis"] }) {
  return (
    <span className={cn("h-2 w-2 shrink-0 rounded-full", WARNA_TITIK[jenis])} aria-hidden />
  );
}

function Petunjuk({ cuti, className }: { cuti: Cuti[]; className?: string }) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-graphite", className)}>
      <span className="inline-flex items-center gap-1.5">
        <TitikCuti jenis="umum" /> Kelepasan am
      </span>
      <span className="inline-flex items-center gap-1.5">
        <TitikCuti jenis="sekolah" /> Cuti sekolah KPM
      </span>
      {cuti.some((c) => c.jenis === "puasa") ? (
        <span className="inline-flex items-center gap-1.5">
          <TitikCuti jenis="puasa" /> Bulan puasa
        </span>
      ) : null}
      {cuti.some((c) => c.bintang) ? <span>* Tertakluk kepada perubahan</span> : null}
    </p>
  );
}
