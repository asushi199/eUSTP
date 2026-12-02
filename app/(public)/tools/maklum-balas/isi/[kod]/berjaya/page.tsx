import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import TiketActionsMb from "@/components/maklum-balas/TiketActionsMb";
import { withDbTimeout } from "@/lib/db";
import { resolveBaseUrl } from "@/lib/maklum-balas/base-url";
import { ACCENT_MB, NAMA_ALAT_MB } from "@/lib/maklum-balas/enums";
import { getBorangAwamCached, getSchoolByCode } from "@/lib/maklum-balas/queries";
import { laluanIsi } from "@/lib/maklum-balas/url";

export const metadata: Metadata = {
  title: `Maklum balas dihantar — ${NAMA_ALAT_MB}`,
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ kod: string }>;
  searchParams: Promise<{ sekolah?: string; tiket?: string }>;
};

export default async function BerjayaMbPage({ params, searchParams }: Props) {
  const { kod: kodRaw } = await params;
  const kod = decodeURIComponent(kodRaw).trim().toUpperCase();
  const sp = await searchParams;
  const sekolah = (sp.sekolah ?? "").trim().toUpperCase();
  const tiket = (sp.tiket ?? "").trim().toUpperCase();
  const laluan = laluanIsi(kod);

  // Nombor tiket datang daripada URL dan MESTI sentiasa dipaparkan; nama sekolah/borang hanyalah hiasan.
  let namaSekolah: string | null = null;
  let tajuk = "Borang maklum balas";
  let sektor = "sektor berkaitan";
  try {
    const [borang, school] = await withDbTimeout(
      (async () => [await getBorangAwamCached(kod), sekolah ? await getSchoolByCode(sekolah) : null] as const)(),
    );
    if (borang) {
      tajuk = borang.borang.tajuk || tajuk;
      sektor = borang.borang.sektor || sektor;
    }
    namaSekolah = school?.name ?? null;
  } catch {
    /* paparkan tiket tanpa nama */
  }
  const urlSemak = `${await resolveBaseUrl()}${laluan}/semak`;

  return (
    <PublicPageShell narrow>
      <PageHeader
        eyebrow={`CoE Tools · ${NAMA_ALAT_MB}`}
        title="Maklum balas berjaya dihantar"
        accent={ACCENT_MB}
        description={`${tajuk} · ${sektor}`}
      />
      <div className="card mt-8 space-y-4 p-6">
        <div className="rounded-xl border border-fog bg-cloud/60 px-4 py-3 text-sm text-charcoal print:border-0 print:bg-transparent print:px-0">
          <p className="font-semibold text-ink">Penting: simpan nombor tiket anda sekarang</p>
          <p className="mt-1">
            Salin, muat turun fail teks, atau cetak halaman ini. Tiada carian awam jika nombor tiket hilang — hubungi
            pegawai {sektor}.
          </p>
        </div>

        <p className="text-sm text-graphite">Sekolah</p>
        <p className="text-lg font-semibold">
          {sekolah || "—"}
          {namaSekolah ? ` — ${namaSekolah}` : ""}
        </p>
        <div>
          <p className="text-sm text-graphite">Nombor tiket</p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-wider text-ink">{tiket || "—"}</p>
        </div>

        <TiketActionsMb
          schoolCode={sekolah}
          schoolName={namaSekolah}
          ticket={tiket}
          tajuk={tajuk}
          sektor={sektor}
          urlSemak={urlSemak}
        />

        <div className="flex flex-wrap gap-3 pt-2 print:hidden">
          <Link href={`${laluan}/semak?sekolah=${encodeURIComponent(sekolah)}`} className="btn-outline-ink">
            Semak maklum balas
          </Link>
          <Link href={laluan} className="btn-outline-ink">
            Kembali ke borang
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
