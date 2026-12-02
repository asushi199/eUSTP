import Link from "next/link";
import AdminBorangBaharuMb from "@/components/maklum-balas/admin/AdminBorangBaharuMb";
import { withDbTimeout } from "@/lib/db";
import { requireKandunganAccess } from "@/lib/rbac";
import { resolveBaseUrl } from "@/lib/maklum-balas/base-url";
import {
  HAD_ITEM_LALAI,
  HARI_BUKA_LALAI,
  HARI_BUKA_MAKS,
  NAMA_ALAT_MB,
  STATUS_BORANG_LABEL,
  formatMasaMs,
  formatTarikhMs,
  hariIniKl,
  statusBorang,
  tambahHari,
} from "@/lib/maklum-balas/enums";
import { listPegawaiPilihan } from "@/lib/direktori-ppd/queries";
import { listBorangAdmin } from "@/lib/maklum-balas/queries";

export const dynamic = "force-dynamic";

async function muat() {
  const borang = await listBorangAdmin();
  const pegawai = await listPegawaiPilihan();
  return { borang, pegawai };
}

export default async function AdminMaklumBalasPage() {
  await requireKandunganAccess();
  let data: Awaited<ReturnType<typeof muat>>;
  try {
    data = await withDbTimeout(muat(), 10_000);
  } catch {
    return (
      <p className="card p-6 text-sm text-graphite">
        Pangkalan data perlahan. Sila muat semula halaman ini.
      </p>
    );
  }
  const baseUrl = await resolveBaseUrl();
  const hari = hariIniKl();

  return (
    <>
      <Link href="/admin/tools" className="text-sm text-graphite hover:text-ink">
        ← CoE Tools
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">{NAMA_ALAT_MB}</h1>
      <p className="mt-1 max-w-3xl text-sm text-graphite">
        Alat CoE Tools untuk sektor/unit lain mengumpul maklum balas sekolah. Setiap penggunaan memerlukan
        pautan urus baharu daripada USTP — satu pautan untuk satu borang, dengan had perkara dan tempoh.
        Hanya hash pautan disimpan; pautan dipaparkan sekali sahaja.
      </p>

      <div className="mt-8">
        <AdminBorangBaharuMb
          baseUrl={baseUrl}
          pegawaiPilihan={data.pegawai}
          hariIni={hari}
          tarikhMaksMuktamad={tambahHari(hari, HARI_BUKA_MAKS)}
          awal={{
            sektor: "",
            pegawai: "",
            tujuan: "",
            hadItem: HAD_ITEM_LALAI,
            tarikhTutupMaks: tambahHari(hari, HARI_BUKA_LALAI),
            bolehGambar: true,
          }}
        />
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Semua borang ({data.borang.length})</h2>
        {data.borang.length === 0 ? (
          <p className="card mt-3 p-6 text-sm text-graphite">Belum ada borang.</p>
        ) : (
          <div className="card mt-3 overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b hairline text-xs uppercase tracking-wide text-graphite">
                  <th className="px-4 py-3 font-semibold">Kod</th>
                  <th className="px-4 py-3 font-semibold">Borang</th>
                  <th className="px-4 py-3 font-semibold">Sektor / pegawai</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Perkara</th>
                  <th className="px-4 py-3 text-right font-semibold">Jawapan</th>
                  <th className="px-4 py-3 font-semibold">Had tutup</th>
                  <th className="px-4 py-3 font-semibold">Dicipta</th>
                </tr>
              </thead>
              <tbody>
                {data.borang.map((b) => {
                  const st = statusBorang(b);
                  return (
                    <tr key={b.id} className="border-b hairline last:border-0">
                      <td className="px-4 py-3 font-mono text-xs">
                        <Link href={`/admin/maklum-balas/${b.id}`} className="link-blue">
                          {b.kodAwam}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        {b.tajuk || <span className="text-graphite">(belum bertajuk)</span>}
                        {b.tujuan ? <span className="block text-xs text-graphite">{b.tujuan}</span> : null}
                      </td>
                      <td className="px-4 py-3">
                        {b.sektor}
                        <span className="block text-xs text-graphite">{b.pegawai}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="status-badge">{STATUS_BORANG_LABEL[st]}</span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {b.bilItem} / {b.hadItem}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{b.bilJawapan}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">{formatTarikhMs(b.tarikhTutupMaks)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">{formatMasaMs(b.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
