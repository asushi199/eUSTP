import Link from "next/link";
import type { Metadata } from "next";
import PublicPageShell from "@/components/PublicPageShell";
import LaporanPssForm from "@/components/laporan/LaporanPssForm";
import LaporanTabsHeader, { type LaporanTab } from "@/components/laporan/LaporanTabsHeader";
import PssAnalisisView from "@/components/laporan/PssAnalisisView";
import { listSchoolOptions } from "@/lib/direktori/queries";
import { formatTarikhMs } from "@/lib/laporan/dpd-options";
import { pssDimensiLabel } from "@/lib/laporan/pss-options";
import { getSchoolReporterMap } from "@/lib/laporan/queries";
import { getModuleAccent } from "@/lib/module-theme";
import {
  getPssAnalisis,
  getPssAvailableYears,
  listPssPublic,
} from "@/lib/stats/pss";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Laporan PSS — NEXa Manjung",
  description:
    "Analisis dan pelaporan aktiviti Pusat Sumber Sekolah (PSS) daerah Manjung.",
};

function parseTab(raw: string | undefined): LaporanTab {
  if (raw === "tulis" || raw === "senarai") return raw;
  return "analisis";
}

export default async function LaporanPssPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; tahun?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const activeTab = parseTab(sp.tab);
  const accent = getModuleAccent("/laporan-pss");

  const years = await getPssAvailableYears();
  const defaultYear = years[0] ?? 2026;
  const requestedYear = Number(sp.tahun);
  const selectedYear =
    Number.isInteger(requestedYear) && years.includes(requestedYear)
      ? requestedYear
      : defaultYear;

  const page = Math.max(1, Number(sp.page) || 1);

  const [analisis, formData, listData] = await Promise.all([
    activeTab === "analisis" ? getPssAnalisis(selectedYear) : Promise.resolve(null),
    activeTab === "tulis"
      ? Promise.all([listSchoolOptions(), getSchoolReporterMap()])
      : Promise.resolve(null),
    activeTab === "senarai" ? listPssPublic(page, 20) : Promise.resolve(null),
  ]);

  return (
    <PublicPageShell>
      <LaporanTabsHeader
        eyebrow="CoE Reports · Pusat Sumber Sekolah"
        title="Laporan PSS"
        description="Analisis aktiviti Pusat Sumber Sekolah daerah Manjung serta borang penghantaran laporan OPR yang terbuka kepada semua warga sekolah."
        basePath="/laporan-pss"
        activeTab={activeTab}
        accent={accent}
      />

      <div className="mt-5">
        {activeTab === "analisis" && analisis && (
          <PssAnalisisView data={analisis} years={years} />
        )}

        {activeTab === "tulis" && formData && (
          <div className="mx-auto max-w-3xl">
            {formData[0].length === 0 ? (
              <div className="card p-6 text-sm text-graphite">
                Senarai sekolah belum tersedia. Sila hubungi pentadbir USTP.
              </div>
            ) : (
              <LaporanPssForm schools={formData[0]} reporters={formData[1]} />
            )}
          </div>
        )}

        {activeTab === "senarai" && listData && (
          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-semibold text-ink">Senarai Laporan PSS</h2>
                <p className="mt-0.5 text-xs text-graphite">
                  {listData.total > 0
                    ? `${listData.total.toLocaleString("ms-MY")} laporan dihantar melalui NEXa`
                    : "Rekod 2026 disimpan dalam arkib Google Drive; penghantaran baharu bermula tahun 2027."}
                </p>
              </div>
              <Link href="/laporan-pss?tab=tulis" className="btn-outline-ink !h-9 !min-h-0 px-3 py-0 text-xs">
                + Tulis Laporan
              </Link>
            </div>

            {listData.items.length === 0 ? (
              <div className="mt-6 rounded-lg border border-dashed border-fog px-6 py-10 text-center">
                <p className="text-sm font-medium text-ink">Belum ada laporan baharu dalam NEXa.</p>
                <p className="mt-1 text-xs text-graphite">
                  Statistik 2026 boleh dirujuk melalui tab{" "}
                  <Link href="/laporan-pss" className="link-blue">
                    Analisis
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[600px] text-sm">
                    <thead>
                      <tr className="hairline border-b text-left text-xs uppercase tracking-[0.6px] text-graphite">
                        <th className="pb-2 pr-3 font-medium">Tarikh</th>
                        <th className="pb-2 pr-3 font-medium">Sekolah</th>
                        <th className="pb-2 pr-3 font-medium">Program</th>
                        <th className="pb-2 pr-3 font-medium">Dimensi</th>
                        <th className="pb-2 text-right font-medium">Laporan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {listData.items.map((r) => (
                        <tr key={r.id} className="hairline border-b last:border-0">
                          <td className="py-2.5 pr-3 whitespace-nowrap tabular-nums">
                            {formatTarikhMs(r.tarikhMula)}
                          </td>
                          <td className="py-2.5 pr-3">
                            {r.schoolCode} {r.schoolName}
                          </td>
                          <td className="py-2.5 pr-3 font-medium text-ink">{r.namaProgram}</td>
                          <td className="py-2.5 pr-3 whitespace-nowrap text-xs text-graphite">
                            {r.dimensi ? pssDimensiLabel(r.dimensi) : "—"}
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-3">
                              <Link href={`/laporan-pss/${r.id}/cetak`} className="link-blue">
                                Lihat
                              </Link>
                              <a
                                href={`/laporan-pss/${r.id}/pdf`}
                                className="text-xs font-medium text-ink underline-offset-2 hover:underline"
                              >
                                PDF
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {Math.ceil(listData.total / listData.perPage) > 1 && (
                  <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Muka surat">
                    {page > 1 ? (
                      <Link
                        href={`/laporan-pss?tab=senarai&page=${page - 1}`}
                        className="btn-outline-ink !h-9 !min-h-0 px-3 py-0 text-xs"
                      >
                        Sebelum
                      </Link>
                    ) : (
                      <span />
                    )}
                    <span className="text-xs text-graphite">
                      Muka {page} / {Math.ceil(listData.total / listData.perPage)}
                    </span>
                    {page < Math.ceil(listData.total / listData.perPage) ? (
                      <Link
                        href={`/laporan-pss?tab=senarai&page=${page + 1}`}
                        className="btn-outline-ink !h-9 !min-h-0 px-3 py-0 text-xs"
                      >
                        Seterusnya
                      </Link>
                    ) : (
                      <span />
                    )}
                  </nav>
                )}
              </>
            )}
          </section>
        )}
      </div>
    </PublicPageShell>
  );
}
