import Link from "next/link";
import TetapanSesiPss from "@/components/kunjung-bantu-pss/TetapanSesiPss";
import { withDbTimeout } from "@/lib/db";
import { NAMA_INSTRUMEN_PSS, hariIniMy } from "@/lib/kunjung-bantu-pss/instrumen";
import { listKodDrafPss, listKodSudahHantarPss, listSesiPss } from "@/lib/kunjung-bantu-pss/queries";
import { requireKandunganAccess } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function TetapanSesiPssPage() {
  await requireKandunganAccess();

  let data: { sesi: Awaited<ReturnType<typeof listSesiPss>>; bilangan: Record<string, number> };
  try {
    data = await withDbTimeout(
      (async () => {
        const sesi = await listSesiPss();
        const bilangan: Record<string, number> = {};
        // BERURUTAN — kolam serverless kecil.
        for (const s of sesi) {
          bilangan[s.kod] = (await listKodSudahHantarPss(s.kod)).length;
          bilangan[`${s.kod}:draf`] = (await listKodDrafPss(s.kod)).length;
        }
        return { sesi, bilangan };
      })(),
    );
  } catch {
    return (
      <p className="card p-6 text-sm text-graphite">
        Pangkalan data perlahan. Sila muat semula halaman ini.
      </p>
    );
  }

  return (
    <>
      <Link href="/admin/kunjung-bantu-pss" className="text-sm text-graphite hover:text-ink">
        ← {NAMA_INSTRUMEN_PSS}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Tetapan Sesi</h1>
      <p className="mt-1 max-w-2xl text-sm text-graphite">
        GPM hanya boleh mengisi sesi yang sedang <span className="font-semibold">Dibuka</span>, dan
        hanya satu sesi boleh dibuka pada satu masa. Tarikh mula dan akhir sebagai peringatan sahaja —
        sesi ditutup secara manual. Sekolah yang diminta membuat pembetulan masih boleh mengemas kini
        rekod selepas sesi ditutup.
      </p>
      <TetapanSesiPss
        sesi={data.sesi.map((s) => ({
          ...s,
          rekod: data.bilangan[s.kod] ?? 0,
          draf: data.bilangan[`${s.kod}:draf`] ?? 0,
        }))}
        hariIni={hariIniMy()}
      />
    </>
  );
}
