import Link from "next/link";
import DeleteLaporanButton from "@/components/laporan/DeleteLaporanButton";
import StatusSelect from "@/components/laporan/StatusSelect";
import { formatTarikhMs } from "@/lib/laporan/dpd-options";
import { listLaporanDpd } from "@/lib/laporan/queries";
import { requireKandunganAccess } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminLaporanDpdPage() {
  await requireKandunganAccess();
  const rows = await listLaporanDpd();

  return (
    <>
      <Link href="/admin/pelaporan" className="text-sm text-graphite hover:text-ink">
        ← CoE Reports
      </Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Laporan DPD — Admin</h1>
          <p className="mt-1 text-sm text-graphite">
            {rows.length} laporan dalam NEXa (arkib 2025–2026 disimpan secara statik).
          </p>
        </div>
        <Link href="/laporan-dpd" className="btn-outline-ink !h-9 !min-h-0 px-3 py-0 text-xs">
          Buka Halaman Awam ↗
        </Link>
      </div>

      <div className="card mt-6 overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead>
            <tr className="border-b hairline text-xs uppercase tracking-wide text-graphite">
              <th className="px-4 py-3 font-semibold">#</th>
              <th className="px-4 py-3 font-semibold">Tarikh</th>
              <th className="px-4 py-3 font-semibold">Sekolah / Zon</th>
              <th className="px-4 py-3 font-semibold">Program & Teras</th>
              <th className="px-4 py-3 font-semibold">Pelapor</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-graphite">
                  Belum ada laporan baharu dihantar melalui NEXa.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-b hairline align-top last:border-0">
                <td className="px-4 py-3 tabular-nums text-graphite">{r.id}</td>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                  {formatTarikhMs(r.tarikh)}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-ink">{r.organisasi}</p>
                  {r.zon && <p className="text-xs text-graphite">{r.zon}</p>}
                </td>
                <td className="px-4 py-3">
                  <p className="text-ink">{r.namaProgram}</p>
                  <p className="text-xs text-graphite">
                    {r.terasKod || r.teras || "—"}
                    {r.inisiatifKod ? ` · ${r.inisiatifKod}` : ""}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-graphite">
                  <p className="text-ink">{r.namaPelapor || "—"}</p>
                  {r.jawatanPelapor && <p className="mt-0.5">{r.jawatanPelapor}</p>}
                  {r.emailPelapor && <p className="mt-0.5">{r.emailPelapor}</p>}
                </td>
                <td className="px-4 py-3">
                  <StatusSelect modul="dpd" laporanId={r.id} status={r.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3 whitespace-nowrap">
                    <Link href={`/laporan-dpd/${r.id}/cetak`} className="link-blue text-sm">
                      Lihat
                    </Link>
                    <a
                      href={`/laporan-dpd/${r.id}/pdf`}
                      className="text-xs font-medium text-ink hover:underline"
                    >
                      PDF
                    </a>
                    <DeleteLaporanButton modul="dpd" laporanId={r.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
