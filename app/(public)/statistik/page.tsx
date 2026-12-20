import Link from "next/link";
import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import BreakdownBarChart from "@/components/stats/BreakdownBarChart";
import MonthlyLineChart from "@/components/stats/MonthlyLineChart";
import StatKpiTiles from "@/components/stats/StatKpiTiles";
import { getModuleAccent } from "@/lib/module-theme";
import { getDpdAnalisis, getDpdAvailableYears } from "@/lib/stats/dpd";
import { getPssAnalisis, getPssAvailableYears } from "@/lib/stats/pss";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Statistik Laporan — NEXa Manjung",
  description:
    "Ringkasan statistik Laporan DPD dan Laporan PSS sekolah-sekolah daerah Manjung.",
};

export default async function StatistikPage({
  searchParams,
}: {
  searchParams: Promise<{ tahun?: string }>;
}) {
  const sp = await searchParams;
  const [dpdYears, pssYears] = await Promise.all([
    getDpdAvailableYears(),
    getPssAvailableYears(),
  ]);
  const allYears = [...new Set([...dpdYears, ...pssYears])].sort((a, b) => b - a);
  const requested = Number(sp.tahun);
  const tahun =
    Number.isInteger(requested) && allYears.includes(requested)
      ? requested
      : (allYears[0] ?? 2026);

  const hasPssForYear = pssYears.includes(tahun);
  const [dpd, pss] = await Promise.all([
    dpdYears.includes(tahun) ? getDpdAnalisis(tahun) : Promise.resolve(null),
    hasPssForYear ? getPssAnalisis(tahun) : Promise.resolve(null),
  ]);

  const accent = getModuleAccent("/statistik");

  return (
    <PublicPageShell>
      <PageHeader
        eyebrow="Statistik"
        title={`Statistik Laporan ${tahun}`}
        accent={accent}
        description="Ringkasan bersepadu Laporan DPD dan Laporan PSS daerah Manjung (arkib statik 2025–2026; data langsung mulai 2027)."
      />

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Pilih tahun">
        {allYears.map((y) => {
          const active = y === tahun;
          return (
            <Link
              key={y}
              href={`/statistik?tahun=${y}`}
              role="tab"
              aria-selected={active}
              className={`inline-flex h-9 items-center rounded-md border px-3.5 text-sm font-medium tabular-nums transition ${
                active
                  ? "border-ink bg-ink text-white"
                  : "border-fog bg-white text-graphite hover:border-ink/40 hover:text-ink"
              }`}
            >
              {y}
            </Link>
          );
        })}
      </div>

      {/* ---------- DPD ---------- */}
      {dpd && (
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-xl font-semibold">Pelaporan Dasar Pendidikan Digital (DPD)</h2>
            <Link href={`/laporan-dpd?tahun=${tahun}`} className="link-blue text-sm">
              Buka papan penuh DPD →
            </Link>
          </div>
          <div className="mt-4">
            <StatKpiTiles
              tiles={[
                { label: "Jumlah Program", value: dpd.jumlahProgram },
                { label: "Sekolah Menghantar", value: dpd.jumlahSekolahAktif },
                {
                  label: "Bil. Murid (Teras 1)",
                  value: dpd.teras.find((t) => t.kod === "TERAS 1")?.kpiValue ?? 0,
                },
                {
                  label: "Bil. Pendidik (Teras 2)",
                  value: dpd.teras.find((t) => t.kod === "TERAS 2")?.kpiValue ?? 0,
                },
                {
                  label: "Bil. Pemimpin (Teras 3)",
                  value: dpd.teras.find((t) => t.kod === "TERAS 3")?.kpiValue ?? 0,
                },
              ]}
            />
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <MonthlyLineChart
              title={`Jumlah Program Sebulan (${tahun})`}
              data={dpd.bulanan}
              seriesName="Program"
            />
            <BreakdownBarChart
              title={`Jumlah Program Ikut Teras (${tahun})`}
              data={dpd.teras.map((t) => ({ label: t.shortLabel, jumlah: t.program }))}
              seriesName="Program"
            />
          </div>
        </section>
      )}

      {/* ---------- PSS ---------- */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-xl font-semibold">
            Laporan Pengurusan Pusat Sumber Sekolah (PSS)
          </h2>
          {pss && (
            <Link href={`/laporan-pss?tahun=${tahun}`} className="link-blue text-sm">
              Buka papan penuh PSS →
            </Link>
          )}
        </div>

        {!pss ? (
          <div className="card mt-4 p-5 text-sm text-graphite">
            Tiada rekod PSS bagi tahun {tahun}. Rekod PSS bermula tahun 2026.
          </div>
        ) : (
          <>
            <div className="mt-4">
              <StatKpiTiles
                tiles={[
                  { label: "Jumlah Laporan PSS", value: pss.jumlahLaporan },
                  { label: "Sekolah Menghantar", value: pss.jumlahSekolahAktif },
                  {
                    label: pss.bulanTertinggi
                      ? `Bulan Tertinggi (${pss.bulanTertinggi.bulan})`
                      : "Bulan Tertinggi",
                    value: pss.bulanTertinggi?.jumlah ?? 0,
                  },
                ]}
              />
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <MonthlyLineChart
                title={`Jumlah Laporan Sebulan (${tahun})`}
                data={pss.bulanan}
                seriesName="Laporan"
              />
              <BreakdownBarChart
                title={`Jumlah Laporan Ikut Dimensi (${tahun})`}
                data={pss.dimensi.map((d) => ({ label: d.label, jumlah: d.jumlah }))}
                seriesName="Laporan"
              />
            </div>
          </>
        )}
      </section>
    </PublicPageShell>
  );
}
