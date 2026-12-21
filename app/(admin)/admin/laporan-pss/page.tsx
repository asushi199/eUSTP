import Link from "next/link";
import DeleteLaporanButton from "@/components/laporan/DeleteLaporanButton";
import PssMonthlyChart from "@/components/laporan/PssMonthlyChart";
import StatusSelect from "@/components/laporan/StatusSelect";
import { formatTarikhMs } from "@/lib/laporan/dpd-options";
import { pssDimensiLabel } from "@/lib/laporan/pss-options";
import { listLaporanPss, pssMonthlyCounts } from "@/lib/laporan/queries";
import { requireKandunganAccess } from "@/lib/rbac";

export const dynamic = "force-dynamic";

function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

function monthLabel(key: string): string {
  const d = new Date(`${key}-01`);
  if (Number.isNaN(d.getTime())) return key;
  return d.toLocaleDateString("ms-MY", { month: "long", year: "numeric" });
}

export default async function AdminLaporanPssPage() {
  await requireKandunganAccess();
  const [rows, monthly] = await Promise.all([listLaporanPss(), pssMonthlyCounts()]);

  const byMonth = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = monthKey(r.tarikhMula);
    const list = byMonth.get(key) ?? [];
    list.push(r);
    byMonth.set(key, list);
  }

  return (
    <>
      <Link href="/admin/pelaporan" className="text-sm text-graphite hover:text-ink">
        ← CoE Reports
      </Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Laporan PSS — Admin</h1>
          <p className="mt-1 text-sm text-graphite">
            {rows.length} laporan dalam NEXa · arkib mengikut bulan (2026 disimpan secara statik).
          </p>
        </div>
        <Link href="/laporan-pss" className="btn-outline-ink !h-9 !min-h-0 px-3 py-0 text-xs">
          Buka Halaman Awam ↗
        </Link>
      </div>

      {monthly.length > 0 && (
        <div className="mt-6">
          <PssMonthlyChart data={monthly} />
        </div>
      )}

      <div className="mt-6 space-y-8">
        {byMonth.size === 0 && (
          <div className="card p-6 text-sm text-graphite">
            Belum ada laporan baharu dihantar melalui NEXa.
          </div>
        )}
        {[...byMonth.entries()].map(([key, list]) => (
          <section key={key}>
            <h2 className="text-lg font-semibold">{monthLabel(key)}</h2>
            <p className="text-xs text-graphite">{list.length} laporan</p>
            <div className="card mt-3 overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b hairline text-xs uppercase tracking-wide text-graphite">
                    <th className="px-4 py-3 font-semibold">#</th>
                    <th className="px-4 py-3 font-semibold">Tarikh / Tempoh</th>
                    <th className="px-4 py-3 font-semibold">Sekolah</th>
                    <th className="px-4 py-3 font-semibold">Program & Dimensi</th>
                    <th className="px-4 py-3 font-semibold">Pelapor</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {list.map((r) => (
                    <tr key={r.id} className="border-b hairline align-top last:border-0">
                      <td className="px-4 py-3 tabular-nums text-graphite">{r.id}</td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <p>{formatTarikhMs(r.tarikhMula)}</p>
                        {r.tempoh && <p className="text-xs text-graphite">{r.tempoh}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{r.schoolName}</p>
                        <p className="text-xs text-graphite">
                          {r.schoolCode}
                          {r.zon ? ` · ${r.zon}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink">{r.namaProgram}</p>
                        <p className="text-xs text-graphite">
                          {r.dimensi ? pssDimensiLabel(r.dimensi) : "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-graphite">
                        <p className="text-ink">{r.pelapor || "—"}</p>
                        {r.jawatan && <p className="mt-0.5">{r.jawatan}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <StatusSelect modul="pss" laporanId={r.id} status={r.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 whitespace-nowrap">
                          <Link href={`/laporan-pss/${r.id}/cetak`} className="link-blue text-sm">
                            Lihat
                          </Link>
                          <a
                            href={`/laporan-pss/${r.id}/pdf`}
                            className="text-xs font-medium text-ink hover:underline"
                          >
                            PDF
                          </a>
                          <DeleteLaporanButton modul="pss" laporanId={r.id} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
