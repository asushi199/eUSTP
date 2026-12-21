"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import TahunSelect from "@/components/analisis/TahunSelect";
import { DpdTerasIcon } from "@/components/laporan/LaporanIcons";
import TahunRouteSelect from "@/components/laporan/TahunRouteSelect";
import type { DpdAnalisisData } from "@/lib/stats/dpd";

function formatUpdatedDate(iso: string | null): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

export default function DpdAnalisisView({
  data,
  years,
  selectedYear,
  onYearChange,
  loading = false,
  action,
}: {
  data: DpdAnalisisData;
  years: number[];
  selectedYear?: number;
  onYearChange?: (year: number) => void;
  loading?: boolean;
  action?: ReactNode;
}) {
  const controlYear = selectedYear ?? data.tahun;
  const sourceText =
    data.sumber === "arkib"
      ? `Arkib statik ${data.tahun} (Looker Studio)${
          data.dikemaskiniPada ? ` · Dikemas kini ${formatUpdatedDate(data.dikemaskiniPada)}` : ""
        }`
      : `Data langsung ${data.tahun} · Dikira daripada laporan NEXa`;
  const [showCompare, setShowCompare] = useState(Boolean(data.bandingBulanan));
  const [search, setSearch] = useState("");
  const [showAllSchools, setShowAllSchools] = useState(false);

  const deltaProgram =
    data.bandingJumlahProgram != null && data.bandingJumlahProgram > 0
      ? data.jumlahProgram - data.bandingJumlahProgram
      : null;

  const monthlyChartData = useMemo(
    () =>
      data.bulanan.map((point, idx) => ({
        bulan: point.bulan,
        semasa: point.jumlah,
        banding: data.bandingBulanan?.[idx] ?? null,
      })),
    [data.bulanan, data.bandingBulanan],
  );

  const terasBarData = useMemo(
    () =>
      data.teras.map((t) => ({
        label: t.shortLabel,
        tajuk: t.tajuk,
        program: t.program,
      })),
    [data.teras],
  );

  const filteredSchools = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.sekolah;
    return data.sekolah.filter((s) =>
      `${s.code} ${s.name}`.toLowerCase().includes(q),
    );
  }, [data.sekolah, search]);

  const visibleSchools =
    search.trim() || showAllSchools ? filteredSchools : filteredSchools.slice(0, 10);

  const activeSchoolPct =
    data.jumlahSekolahDaerah > 0
      ? Math.round((data.jumlahSekolahAktif / data.jumlahSekolahDaerah) * 1000) / 10
      : 0;

  return (
    <div className="space-y-6">
      {/* Bar tahun + status sumber */}
      {action ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {onYearChange ? (
              <TahunSelect year={controlYear} years={years} onChange={onYearChange} />
            ) : (
              <TahunRouteSelect basePath="/laporan-dpd" year={controlYear} years={years} />
            )}
            {action}
          </div>
          <p className="text-xs text-graphite">{sourceText}</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {onYearChange ? (
            <TahunSelect year={controlYear} years={years} onChange={onYearChange} />
          ) : (
            <TahunRouteSelect basePath="/laporan-dpd" year={controlYear} years={years} />
          )}
          <p className="text-xs text-graphite">{sourceText}</p>
        </div>
      )}

      <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
      {/* Ringkasan KPI utama */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Ringkasan DPD">
        <div className="card p-4 sm:p-5">
          <p className="text-xs font-medium text-graphite">Jumlah Program</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-ink sm:text-3xl">
            {data.jumlahProgram.toLocaleString("ms-MY")}
          </p>
          {deltaProgram != null && data.bandingTahun != null && (
            <p className="mt-1.5 text-xs tabular-nums text-graphite">
              {deltaProgram > 0 ? `+${deltaProgram}` : deltaProgram} berbanding {data.bandingTahun}
            </p>
          )}
        </div>

        <div className="card p-4 sm:p-5">
          <p className="text-xs font-medium text-graphite">Sekolah Menghantar</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-ink sm:text-3xl">
            {data.jumlahSekolahAktif}
            <span className="ml-1 text-sm font-normal text-graphite sm:text-base">
              / {data.jumlahSekolahDaerah}
            </span>
          </p>
          <p className="mt-1.5 text-xs tabular-nums text-graphite">
            {activeSchoolPct}% daripada sekolah daerah
          </p>
        </div>

        <div className="card p-4 sm:p-5">
          <p className="text-xs font-medium text-graphite">Jumlah Penglibatan</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-ink sm:text-3xl">
            {data.jumlahPenglibatan.toLocaleString("ms-MY")}
          </p>
          <p className="mt-1.5 text-xs text-graphite">Murid, pendidik, pemimpin & swasta</p>
        </div>

        <div className="card p-4 sm:p-5">
          <p className="text-xs font-medium text-graphite">Bulan Tertinggi</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-ink sm:text-3xl">
            {data.bulanTertinggi ? data.bulanTertinggi.bulan : "—"}
          </p>
          <p className="mt-1.5 text-xs tabular-nums text-graphite">
            {data.bulanTertinggi
              ? `${data.bulanTertinggi.jumlah.toLocaleString("ms-MY")} program`
              : "Tiada rekod lagi"}
          </p>
        </div>
      </section>

      {/* Grid 6 Teras */}
      <section aria-labelledby="dpd-teras-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="dpd-teras-heading" className="text-lg font-semibold tracking-tight text-ink">
            Pecahan Mengikut Teras DPD
          </h2>
          <p className="text-xs text-graphite">
            Teras 4 & 5 mengira bilangan inisiatif; Teras lain mengira penglibatan utama.
          </p>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.teras.map((t) => (
            <div key={t.kod} className="card flex flex-col justify-between p-4 sm:p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-fog bg-cloud/80 text-ink">
                      <DpdTerasIcon kod={t.kod} className="h-6 w-6" />
                    </span>
                    <span className="inline-flex items-center rounded-md bg-ink px-2.5 py-1 text-xs font-semibold tracking-wide text-white">
                      {t.shortLabel}
                    </span>
                  </div>
                  <span className="pt-1 text-sm font-semibold tabular-nums text-charcoal">
                    {t.sharePct.toFixed(1)}%
                  </span>
                </div>
                <p className="mt-3 text-[15px] font-semibold leading-snug text-ink sm:text-base">
                  {t.tajuk}
                </p>
              </div>

              <div className="mt-4">
                <p className="text-3xl font-semibold tabular-nums tracking-tight text-ink">
                  {t.kpiValue.toLocaleString("ms-MY")}
                </p>
                <p className="mt-1 text-xs font-medium text-graphite">
                  {t.kpiLabel} · {t.program.toLocaleString("ms-MY")} program
                </p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-cloud">
                  <div
                    className="h-full rounded-full bg-ink transition-all"
                    style={{ width: `${Math.min(100, Math.max(t.program > 0 ? 2 : 0, t.sharePct))}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Carta bulanan & pecahan Teras */}
      <section className="grid gap-4 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-ink">Trend Bulanan Program ({data.tahun})</h2>
              <p className="mt-0.5 text-xs text-graphite">Bilangan program Jan hingga Dis</p>
            </div>
            {data.bandingBulanan && data.bandingTahun != null && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-graphite">
                <input
                  type="checkbox"
                  checked={showCompare}
                  onChange={(e) => setShowCompare(e.target.checked)}
                  className="h-3.5 w-3.5 accent-ink"
                />
                Bandingkan {data.bandingTahun}
              </label>
            )}
          </div>

          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyChartData} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8e8e8" />
                <XAxis dataKey="bulan" tick={{ fontSize: 11, fill: "#636363" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#636363" }} />
                <Tooltip
                  cursor={{ stroke: "#c2c2c2" }}
                  contentStyle={{ borderRadius: 8, borderColor: "#e8e8e8", fontSize: 12 }}
                />
                {showCompare && data.bandingBulanan && data.bandingTahun != null && (
                  <Line
                    type="monotone"
                    dataKey="banding"
                    name={`Tahun ${data.bandingTahun}`}
                    stroke="#8f8f8f"
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                    dot={false}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="semasa"
                  name={`Tahun ${data.tahun}`}
                  stroke="#024ad8"
                  strokeWidth={2.2}
                  dot={{ r: 3, fill: "#024ad8", strokeWidth: 0 }}
                  activeDot={{ r: 4.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h2 className="font-semibold text-ink">Program Mengikut Teras</h2>
          <p className="mt-0.5 text-xs text-graphite">Taburan bilangan program</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={terasBarData} margin={{ top: 8, right: 8, bottom: 8, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8e8e8" />
                <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: "#636363" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#636363" }} />
                <Tooltip
                  cursor={{ fill: "#f7f7f7" }}
                  contentStyle={{ borderRadius: 8, borderColor: "#e8e8e8", fontSize: 12 }}
                />
                <Bar dataKey="program" name="Program" fill="#1a1a1a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Penyertaan Sekolah */}
      <section className="card p-5 sm:p-6" aria-labelledby="dpd-sekolah-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="dpd-sekolah-heading" className="font-semibold text-ink">
              Penyertaan Mengikut Sekolah ({data.tahun})
            </h2>
            <p className="mt-0.5 text-xs text-graphite">
              {data.sekolah.length} sekolah merekodkan program · Jumlah {data.jumlahProgram.toLocaleString("ms-MY")} laporan
            </p>
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kod atau nama sekolah…"
            className="input sm:max-w-xs"
            aria-label="Cari sekolah"
          />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="hairline border-b text-left text-xs uppercase tracking-[0.6px] text-graphite">
                <th className="hidden w-12 pb-2 pr-3 font-medium sm:table-cell">Bil</th>
                <th className="hidden w-24 pb-2 pr-3 font-medium sm:table-cell">Kod</th>
                <th className="pb-2 pr-3 font-medium">Sekolah</th>
                <th className="w-20 pb-2 text-right font-medium sm:w-28">Program</th>
              </tr>
            </thead>
            <tbody>
              {visibleSchools.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-graphite">
                    Tiada sekolah sepadan dengan carian.
                  </td>
                </tr>
              ) : (
                visibleSchools.map((s, idx) => (
                  <tr key={`${s.code}-${s.name}`} className="hairline border-b last:border-0">
                    <td className="hidden py-2.5 pr-3 tabular-nums text-graphite sm:table-cell">
                      {idx + 1}
                    </td>
                    <td className="hidden py-2.5 pr-3 font-mono text-xs text-graphite sm:table-cell">
                      {s.code}
                    </td>
                    <td className="py-2.5 pr-3 text-ink">
                      <span className="block">{s.name}</span>
                      <span className="mt-0.5 block font-mono text-[11px] text-graphite sm:hidden">
                        {idx + 1}. {s.code}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-semibold tabular-nums text-ink">
                      {s.jumlah.toLocaleString("ms-MY")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!search.trim() && filteredSchools.length > 10 && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAllSchools((v) => !v)}
              className="btn-outline-ink !h-10 !min-h-0 px-4 py-0 text-xs"
            >
              {showAllSchools
                ? "Tunjuk 10 teratas"
                : `Tunjuk semua (${filteredSchools.length} sekolah)`}
            </button>
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
