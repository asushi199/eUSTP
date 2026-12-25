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
  bolehKemaskini,
  isSesiSah,
  labelSesi,
  labelTarikh,
} from "@/lib/kunjung-bantu-pss/instrumen";
import { getGpmPss, getRekodPssByResit, getSesiDibukaPss } from "@/lib/kunjung-bantu-pss/queries";
import { pautanMuatSemula } from "@/lib/mjkd/ralat-db";
import { LALUAN_PANDUAN_PSS, TAJUK_PANDUAN_PSS } from "@/lib/resources/panduan-pss";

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
  const dibuka = await getSesiDibukaPss();
  const kod = sp.kod?.trim().toUpperCase() ?? "";
  const sesi = sp.sesi?.trim().toUpperCase() ?? "";
  const resit = sp.resit?.trim().toUpperCase() ?? "";
  const rekod =
    sp.kemaskini === "1" && kod && resit && isSesiSah(sesi)
      ? await getRekodPssByResit(kod, sesi, resit)
      : null;
  const gpm = rekod ? await getGpmPss(kod) : null;
  // Telefon GPM kekal di pelayan — halaman ini tanpa log masuk.
  return { schools, dibuka, rekod, namaGpm: gpm?.nama ?? "", gpmAdaTelefon: Boolean(gpm?.telefon) };
}

const LANGKAH = [
  ["Isi", "GPM memilih sekolah dan menjawab semua bahagian bagi sesi yang dibuka. Draf disimpan automatik."],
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
      description={TAJUK_RASMI_PSS}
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
  const { schools, dibuka, rekod, namaGpm, gpmAdaTelefon } = data;
  // Rekod dalam sesi yang sudah ditutup hanya boleh dibaiki jika PPD meminta pembetulan.
  const rekodDikunciSesi =
    rekod && rekod.status !== "DISAHKAN" && !bolehKemaskini(dibuka?.kod === rekod.sesi, rekod.status);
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
        rekodDikunciSesi ? (
          <div className="card mt-6 border-2 border-ink p-5 sm:p-6" role="status">
            <p className="text-lg font-semibold text-ink">{labelSesi(rekod.sesi)} telah ditutup</p>
            <p className="mt-1 text-[15px] text-charcoal">
              Jawapan tidak boleh dikemas kini lagi kecuali PPD meminta pembetulan. Anda masih boleh
              menyemak status dan mencetak rekod.
            </p>
            <Link href={`/laporan-kunjung-bantu-pss/semak?${qsSemak}`} className="btn-outline-ink mt-4 inline-flex">
              Lihat status & cetak
            </Link>
          </div>
        ) : rekod.status === "DISAHKAN" ? (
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

      <a
        href={LALUAN_PANDUAN_PSS}
        target="_blank"
        rel="noopener noreferrer"
        className="card mt-6 block p-5 hover:border-ink"
      >
        <span className="block font-semibold text-ink">Rujukan JPN: {TAJUK_PANDUAN_PSS} {"↗\uFE0E"}</span>
        <span className="mt-1 block text-sm leading-relaxed text-graphite">
          Senarai semak, contoh fail, modul dan pekeliling untuk membantu GPM menyediakan bukti.
        </span>
      </a>

      {!rekod && !dibuka ? (
        <div className="card mt-8 border-2 border-steel/70 p-5 sm:p-6" role="status">
          <p className="text-lg font-semibold text-ink">Tiada sesi dibuka buat masa ini</p>
          <p className="mt-1 text-[15px] text-charcoal">
            Borang akan dibuka oleh USTP PPD Manjung apabila sesi penilaian bermula. Sekolah yang sudah
            menghantar masih boleh menyemak status dan mencetak melalui Semak / Kemaskini.
          </p>
        </div>
      ) : null}

      {(rekod && rekod.status !== "DISAHKAN" && !rekodDikunciSesi) || (!rekod && dibuka) ? (
        <div className="mt-8">
          <BorangKunjungBantuPss
            key={rekod?.id ?? "baharu"}
            schools={schools}
            sesi={rekod?.sesi ?? dibuka?.kod ?? ""}
            tarikhAkhir={
              !rekod && dibuka?.tarikhAkhir ? labelTarikh(dibuka.tarikhAkhir) : ""
            }
            existing={
              rekod
                ? {
                    schoolCode: rekod.schoolCode,
                    sesi: rekod.sesi,
                    receiptToken: rekod.receiptToken,
                    namaGpm,
                    gpmAdaTelefon,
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
