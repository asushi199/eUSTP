import type { Metadata } from "next";
import Link from "next/link";
import BorangKunjungBantuPss from "@/components/kunjung-bantu-pss/BorangKunjungBantuPss";
import DbPerlahan from "@/components/mjkd/DbPerlahan";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import { withDbTimeout } from "@/lib/db";
import { listSchoolOptions } from "@/lib/direktori/queries";
import {
  ACCENT_KUNJUNG_BANTU_PSS,
  NAMA_INSTRUMEN_PSS,
  TAJUK_RASMI_PSS,
  isSesiSah,
  sesiLalai,
  sesiTerbuka,
} from "@/lib/kunjung-bantu-pss/instrumen";
import { getNamaPeranan, getRekodPssByResit } from "@/lib/kunjung-bantu-pss/queries";
import { pautanMuatSemula } from "@/lib/mjkd/ralat-db";

export const metadata: Metadata = {
  title: `${NAMA_INSTRUMEN_PSS} — NEXa Manjung`,
  description: `${TAJUK_RASMI_PSS} — pengisian kendiri GPM sekolah daerah Manjung.`,
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type SP = { kod?: string; sesi?: string; resit?: string; kemaskini?: string };
type Props = { searchParams: Promise<SP> };

/** Dimuat BERURUTAN (kolam serverless kecil) dalam satu timeout. */
async function muatData(sp: SP) {
  const schools = await listSchoolOptions();
  const kod = sp.kod?.trim().toUpperCase() ?? "";
  const sesi = sp.sesi?.trim().toUpperCase() ?? "";
  const resit = sp.resit?.trim().toUpperCase() ?? "";
  const rekod =
    sp.kemaskini === "1" && kod && resit && isSesiSah(sesi)
      ? await getRekodPssByResit(kod, sesi, resit)
      : null;
  const namaGpm = rekod ? await getNamaPeranan(kod, "GPM") : "";
  return { schools, rekod, namaGpm };
}

const LANGKAH = [
  ["Isi", "GPM memilih sesi, sekolah dan menjawab semua bahagian. Jawapan disimpan dalam peranti."],
  ["Hantar", "Simpan nombor tiket — untuk semak status, kemaskini dan cetak."],
  ["Lawatan PPD", "Pegawai USTP menyemak bukti di PSS berdasarkan jawapan anda."],
  ["Disahkan", "Jika lengkap, PPD mengesahkan dan cop pengesahan dipaparkan pada cetakan."],
] as const;

export default async function LaporanKunjungBantuPssPage({ searchParams }: Props) {
  const sp = await searchParams;
  const header = (
    <PageHeader
      eyebrow="CoE Reports"
      title={NAMA_INSTRUMEN_PSS}
      accent={ACCENT_KUNJUNG_BANTU_PSS}
      description={`${TAJUK_RASMI_PSS} · Awal Tahun & Akhir Tahun`}
    />
  );

  let data: Awaited<ReturnType<typeof muatData>>;
  try {
    data = await withDbTimeout(muatData(sp), 10_000);
  } catch {
    return (
      <PublicPageShell narrow>
        {header}
        <DbPerlahan href={pautanMuatSemula("/laporan-kunjung-bantu-pss", sp)} />
      </PublicPageShell>
    );
  }
  const { schools, rekod, namaGpm } = data;
  const mintaKemaskini = sp.kemaskini === "1";
  const qsSemak = rekod
    ? `kod=${encodeURIComponent(rekod.schoolCode)}&sesi=${encodeURIComponent(rekod.sesi)}&resit=${encodeURIComponent(rekod.receiptToken)}`
    : "";

  return (
    <PublicPageShell>
      {header}
      <div className="mt-4 text-sm">
        <Link href="/laporan" className="text-graphite hover:text-ink">
          ← Hub laporan
        </Link>
      </div>

      {rekod ? (
        rekod.status === "DISAHKAN" ? (
          <div className="card mt-6 border-2 border-ink p-5 sm:p-6" role="status">
            <p className="text-lg font-semibold text-ink">Rekod ini telah disahkan oleh PPD</p>
            <p className="mt-1 text-[15px] text-charcoal">
              Rekod yang disahkan dikunci dan tidak boleh dikemas kini. Anda masih boleh mencetaknya.
            </p>
            <Link href={`/laporan-kunjung-bantu-pss/semak?${qsSemak}`} className="btn-outline-ink mt-4 inline-flex">
              Lihat status & cetak
            </Link>
          </div>
        ) : (
          <div className="card mt-6 border-2 border-ink p-5 sm:p-6" role="status">
            <p className="text-lg font-semibold text-ink">Mod kemaskini</p>
            <p className="mt-1 text-[15px] text-charcoal">
              Jawapan yang telah dihantar dimuatkan di bawah.
              {rekod.status === "PERLU_PEMBETULAN"
                ? " Item bertanda merah perlu dibaiki mengikut ulasan PPD."
                : ""}{" "}
              Tekan <span className="font-semibold">Kemaskini</span> selepas selesai.
            </p>
          </div>
        )
      ) : (
        <>
          {mintaKemaskini ? (
            <p className="card mt-6 p-5 text-sm text-bloom-deep">
              Nombor tiket tidak sepadan. Sila semak semula melalui halaman Semak / Kemaskini.
            </p>
          ) : null}
          <div className="card mt-6 flex flex-col gap-4 border-2 border-steel/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="min-w-0">
              <p className="text-lg font-semibold text-ink">Sudah menghantar?</p>
              <p className="mt-1 text-[15px] text-charcoal">
                Semak status semakan PPD, kemaskini jawapan atau cetak dengan kod sekolah, sesi dan
                nombor tiket.
              </p>
            </div>
            <Link
              href="/laporan-kunjung-bantu-pss/semak"
              className="btn-outline h-14 w-full shrink-0 text-base sm:w-auto sm:px-8"
            >
              Semak / Kemaskini
            </Link>
          </div>
          <ol className="mt-6 grid gap-3 sm:grid-cols-4">
            {LANGKAH.map(([tajuk, hurai], i) => (
              <li key={tajuk} className="card p-4">
                <p className="text-xs font-semibold text-graphite">Langkah {i + 1}</p>
                <p className="mt-1 font-semibold text-ink">{tajuk}</p>
                <p className="mt-1 text-sm leading-relaxed text-graphite">{hurai}</p>
              </li>
            ))}
          </ol>
        </>
      )}

      {rekod?.status !== "DISAHKAN" ? (
        <div className="mt-8">
          <BorangKunjungBantuPss
            key={rekod?.id ?? "baharu"}
            schools={schools}
            sesiPilihan={sesiTerbuka()}
            sesiAwal={sesiLalai()}
            existing={
              rekod
                ? {
                    schoolCode: rekod.schoolCode,
                    sesi: rekod.sesi,
                    receiptToken: rekod.receiptToken,
                    namaGpm,
                    jawapan: rekod.jawapan,
                    gambarUrl: rekod.gambarUrl,
                    semakan: rekod.status === "PERLU_PEMBETULAN" ? rekod.semakan : {},
                  }
                : null
            }
          />
        </div>
      ) : null}
    </PublicPageShell>
  );
}
