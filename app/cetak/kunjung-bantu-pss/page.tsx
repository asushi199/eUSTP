import type { Metadata } from "next";
import Link from "next/link";
import ButangCetak from "@/components/kunjung-bantu/ButangCetak";
import CetakInstrumenPss from "@/components/kunjung-bantu-pss/CetakInstrumenPss";
import { withDbTimeout } from "@/lib/db";
import { NAMA_INSTRUMEN_PSS, isSesiSah, kiraNisbah } from "@/lib/kunjung-bantu-pss/instrumen";
import { getRekodPss, getRekodPssByResit, getSekolah } from "@/lib/kunjung-bantu-pss/queries";
import { getSessionUser } from "@/lib/rbac";
import { canManageKandungan } from "@/lib/roles";
import { kenalJenisSekolah, peringkat } from "@/lib/sekolah/jenis-sekolah";

export const metadata: Metadata = {
  title: `Cetak — ${NAMA_INSTRUMEN_PSS}`,
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ kod?: string; sesi?: string; resit?: string }>;
};

/**
 * Halaman cetak A4 (di luar susun atur awam). Akses: kod + sesi + nombor tiket sekolah,
 * ATAU staf PPD (Admin/Pegawai) dengan kod + sesi sahaja.
 */
export default async function CetakKunjungBantuPssPage({ searchParams }: Props) {
  const sp = await searchParams;
  const kod = (sp.kod ?? "").trim().toUpperCase();
  const sesi = (sp.sesi ?? "").trim().toUpperCase();
  const resit = (sp.resit ?? "").trim().toUpperCase();
  const user = await getSessionUser();
  const staf = Boolean(user && user.authKind !== "moe-dl" && canManageKandungan(user.peranan));

  let data: {
    sekolah: Awaited<ReturnType<typeof getSekolah>>;
    rekod: Awaited<ReturnType<typeof getRekodPss>>;
  } | null = null;
  let gagal = false;
  if (kod && isSesiSah(sesi) && (resit || staf)) {
    try {
      data = await withDbTimeout(
        (async () => {
          const sekolah = await getSekolah(kod);
          const rekod = resit
            ? await getRekodPssByResit(kod, sesi, resit)
            : staf
              ? await getRekodPss(kod, sesi)
              : null;
          return { sekolah, rekod };
        })(),
      );
    } catch {
      gagal = true;
    }
  }

  const qs = `kod=${encodeURIComponent(kod)}&sesi=${encodeURIComponent(sesi)}`;
  const kembali = staf
    ? `/admin/kunjung-bantu-pss/${encodeURIComponent(kod)}?sesi=${encodeURIComponent(sesi)}`
    : `/laporan-kunjung-bantu-pss/semak?${qs}&resit=${encodeURIComponent(resit)}`;
  const jenis = data?.sekolah ? kenalJenisSekolah(data.sekolah.name, data.sekolah.code) : null;
  const nisbah = data?.rekod ? kiraNisbah(data.rekod.jawapan, jenis ? peringkat(jenis) : null) : null;

  return (
    <main className="min-h-screen bg-white px-4 py-6 print:p-0">
      <div className="no-print mx-auto mb-6 flex max-w-[190mm] flex-wrap items-center justify-between gap-3">
        <Link href={kembali} className="text-sm text-graphite hover:text-ink">
          ← Kembali
        </Link>
        {data?.rekod ? <ButangCetak /> : null}
      </div>
      {data?.rekod && data.sekolah ? (
        <CetakInstrumenPss sekolah={data.sekolah} rekod={data.rekod} nisbah={nisbah} />
      ) : (
        <p className="mx-auto max-w-[190mm] text-sm text-graphite">
          {gagal
            ? "Pangkalan data perlahan. Sila muat semula halaman ini."
            : "Rekod tidak dijumpai. Pastikan kod sekolah, sesi dan nombor tiket betul."}
        </p>
      )}
    </main>
  );
}
