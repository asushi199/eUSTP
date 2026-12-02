import type { Metadata } from "next";
import Link from "next/link";
import BorangIsiMb from "@/components/maklum-balas/BorangIsiMb";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import { withDbTimeout } from "@/lib/db";
import { listSchoolOptions } from "@/lib/direktori/queries";
import { isGasStorageConfigured } from "@/lib/gas-upload";
import {
  ACCENT_MB,
  NAMA_ALAT_MB,
  bakiHariTutup,
  borangTerbuka,
  formatTarikhMs,
} from "@/lib/maklum-balas/enums";
import { getBorangAwamCached, getJawapanByReceipt } from "@/lib/maklum-balas/queries";
import { pautanMuatSemula } from "@/lib/maklum-balas/ralat";
import { laluanIsi } from "@/lib/maklum-balas/url";

export const metadata: Metadata = {
  title: `${NAMA_ALAT_MB} — NEXa Manjung`,
  description: "Borang maklum balas sekolah daerah Manjung.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";
/** Muat naik gambar bukti melalui GAS boleh mengambil masa (tindakan pelayan halaman ini). */
export const maxDuration = 60;

type SP = { sekolah?: string; tiket?: string; kemaskini?: string };
type Props = { params: Promise<{ kod: string }>; searchParams: Promise<SP> };

/** Dimuat BERURUTAN dalam satu timeout. Borang + sekolah dicache; rekod kemaskini dibaca segar. */
async function muat(kod: string, sp: SP) {
  const data = await getBorangAwamCached(kod);
  if (!data) return null;
  const terbuka = borangTerbuka(data.borang);
  const schools = terbuka ? await listSchoolOptions() : [];
  const sekolah = sp.sekolah?.trim().toUpperCase();
  const tiket = sp.tiket?.trim().toUpperCase();
  const existing =
    terbuka && sp.kemaskini === "1" && sekolah && tiket
      ? await getJawapanByReceipt(data.borang.id, sekolah, tiket)
      : null;
  return { ...data, terbuka, schools, existing };
}

function BakiHari({ tutup }: { tutup: string }) {
  const { hari, namaHari } = bakiHariTutup(tutup);
  if (hari < 0) return null;
  const mendesak = hari <= 2;
  const tajuk =
    hari === 0
      ? "Hari terakhir! Borang ditutup malam ini."
      : mendesak
        ? `Tinggal ${hari} hari lagi sebelum borang ditutup!`
        : `Lagi ${hari} hari sebelum borang ditutup`;
  return (
    <div
      className={`card mt-6 flex items-center gap-5 p-5 sm:p-6 ${mendesak ? "border-bloom-deep/40 bg-bloom-rose/40" : ""}`}
      role="status"
    >
      <div
        className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-lg text-white ${
          mendesak ? "bg-bloom-deep" : "bg-ink"
        }`}
      >
        <span className="text-3xl font-semibold leading-none tabular-nums">{hari === 0 ? "!" : hari}</span>
        <span className="mt-1 text-[11px] font-semibold tracking-[0.12em]">{hari === 0 ? "AKHIR" : "HARI"}</span>
      </div>
      <div className="min-w-0">
        <p className={`text-lg font-semibold ${mendesak ? "text-bloom-deep" : "text-ink"}`}>{tajuk}</p>
        <p className="mt-1 text-sm text-graphite">
          Tarikh tutup: {namaHari}, {formatTarikhMs(tutup)}, jam 11:59 malam.
        </p>
      </div>
    </div>
  );
}

export default async function IsiBorangMbPage({ params, searchParams }: Props) {
  const { kod: kodRaw } = await params;
  const kod = decodeURIComponent(kodRaw).trim().toUpperCase();
  const sp = await searchParams;
  const laluan = laluanIsi(kod);

  let data: Awaited<ReturnType<typeof muat>>;
  try {
    data = await withDbTimeout(muat(kod, sp), 10_000);
  } catch {
    return (
      <PublicPageShell narrow>
        <PageHeader eyebrow="CoE Tools" title={NAMA_ALAT_MB} accent={ACCENT_MB} />
        <div className="card mt-8 p-6">
          <p className="font-semibold text-ink">Pangkalan data perlahan</p>
          <p className="mt-1 text-sm text-graphite">Jawapan anda belum hilang — sila cuba sebentar lagi.</p>
          <a href={pautanMuatSemula(laluan, sp)} className="btn-outline-ink mt-4 inline-flex">
            Muat semula
          </a>
        </div>
      </PublicPageShell>
    );
  }

  if (!data) {
    return (
      <PublicPageShell narrow>
        <PageHeader eyebrow="CoE Tools" title={NAMA_ALAT_MB} accent={ACCENT_MB} />
        <p className="card mt-8 p-6 text-sm text-graphite">
          Borang tidak dijumpai. Semak semula pautan yang diterima daripada sektor.
        </p>
      </PublicPageShell>
    );
  }

  const { borang, items, sudahHantar, terbuka, schools, existing } = data;
  const tiket = sp.tiket?.trim().toUpperCase();

  return (
    <PublicPageShell>
      <PageHeader
        eyebrow={`CoE Tools · ${NAMA_ALAT_MB}`}
        title={borang.tajuk || "Borang maklum balas"}
        accent={ACCENT_MB}
        description={`${borang.sektor} · PPD Manjung`}
      />

      {borang.penerangan || borang.pautanRujukan ? (
        <section className="card mt-6 space-y-4 p-6">
          {borang.penerangan ? (
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-charcoal">{borang.penerangan}</p>
          ) : null}
          {borang.pautanRujukan ? (
            <a href={borang.pautanRujukan} target="_blank" rel="noopener noreferrer" className="btn-ink">
              Lihat dokumen rujukan
            </a>
          ) : null}
        </section>
      ) : null}

      {!terbuka ? (
        <div className="card mt-6 p-6">
          <p className="font-semibold text-ink">
            {borang.pernahDibuka || borang.digantung ? "Borang ditutup" : "Borang belum dibuka"}
          </p>
          <p className="mt-1 text-sm text-graphite">
            Borang ini tidak menerima jawapan buat masa ini. Hubungi {borang.pegawai} ({borang.sektor}) jika anda perlu
            membuat pembetulan.
          </p>
          <Link href={`${laluan}/semak`} className="link-blue mt-3 inline-block text-sm">
            Semak status maklum balas sekolah
          </Link>
        </div>
      ) : (
        <>
          {existing ? (
            <div className="card mt-6 border-2 border-ink p-5 sm:p-6" role="status">
              <p className="text-lg font-semibold text-ink">Mod kemaskini</p>
              <p className="mt-1 text-[15px] text-charcoal">
                Jawapan yang telah dihantar dimuatkan di bawah. Ubah mana-mana perkara, kemudian tekan butang{" "}
                <span className="font-semibold">Kemaskini maklum balas</span> di bahagian bawah.
              </p>
            </div>
          ) : (
            <div className="card mt-6 flex flex-col gap-4 border-2 border-steel/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="min-w-0">
                <p className="text-lg font-semibold text-ink">Sudah menghantar?</p>
                <p className="mt-1 text-[15px] text-charcoal">
                  Tidak perlu isi semula. Semak status atau kemaskini jawapan dengan kod sekolah dan nombor tiket.
                </p>
              </div>
              <Link href={`${laluan}/semak`} className="btn-outline h-14 w-full shrink-0 text-base sm:w-auto sm:px-8">
                Semak / Kemaskini
              </Link>
            </div>
          )}

          {borang.tarikhTutup ? <BakiHari tutup={borang.tarikhTutup} /> : null}

          <div className="mt-8">
            <BorangIsiMb
              key={existing?.id ?? "baharu"}
              kodAwam={borang.kodAwam}
              tetapan={{
                catatanMin: borang.catatanMin,
                gaya5w1h: borang.gaya5w1h,
                modBukti: borang.modBukti,
                bolehGambar: borang.bolehGambar,
              }}
              gambarAktif={borang.bolehGambar && isGasStorageConfigured()}
              schools={schools}
              items={items}
              initialSchoolCode={existing ? existing.schoolCode : sp.sekolah?.trim().toUpperCase()}
              existing={
                existing
                  ? {
                      namaPengisi: existing.namaPengisi,
                      jawatanPengisi: existing.jawatanPengisi,
                      items: existing.items.map((it) => ({
                        itemId: it.itemId,
                        status: it.status,
                        catatan: it.catatan,
                        pautanBukti: it.pautanBukti,
                        fotoBukti: it.fotoBukti,
                      })),
                    }
                  : null
              }
              initialReceiptToken={existing ? tiket : undefined}
              sudahHantar={sudahHantar}
            />
          </div>
        </>
      )}
    </PublicPageShell>
  );
}
