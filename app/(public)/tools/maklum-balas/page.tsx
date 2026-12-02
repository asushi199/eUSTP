import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import { ACCENT_MB, NAMA_ALAT_MB } from "@/lib/maklum-balas/enums";
import { isKodAwam, laluanIsi } from "@/lib/maklum-balas/url";

export const metadata: Metadata = {
  title: `${NAMA_ALAT_MB} — CoE Tools — NEXa Manjung`,
  description:
    "Kumpul maklum balas pelaksanaan daripada sekolah daerah Manjung — perkara dimuat naik sektor, sekolah mengisi status, catatan dan bukti.",
};

type Props = { searchParams: Promise<{ kod?: string }> };

const LANGKAH_SEKTOR = [
  ["Mohon pautan urus", "Hubungi USTP PPD Manjung. Satu pautan untuk satu borang, dengan had perkara dan tempoh."],
  ["Isi tetapan & perkara", "Tajuk, penerangan, tarikh tutup; masukkan perkara satu demi satu atau import dari Excel."],
  ["Buka & kongsi", "Buka borang, kemudian hantar pautan / QR kepada sekolah melalui WhatsApp."],
  ["Pantau & muat turun", "Lihat sekolah yang belum menghantar mengikut PKG, jawapan mengikut perkara, dan eksport CSV."],
] as const;

/** Halaman pengenalan alat + masukkan kod borang (sekolah). */
export default async function MaklumBalasHubPage({ searchParams }: Props) {
  const sp = await searchParams;
  const kod = (sp.kod ?? "").trim().toUpperCase();
  if (isKodAwam(kod)) redirect(laluanIsi(kod));

  return (
    <PublicPageShell>
      <PageHeader
        eyebrow="CoE Tools"
        title={NAMA_ALAT_MB}
        accent={ACCENT_MB}
        description="Kumpul maklum balas pelaksanaan daripada sekolah — setiap sekolah menjawab status, catatan dan bukti bagi setiap perkara."
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="card p-6">
          <h2 className="text-lg font-semibold">Untuk sektor / unit PPD</h2>
          <ol className="mt-4 space-y-4">
            {LANGKAH_SEKTOR.map(([tajuk, isi], i) => (
              <li key={tajuk} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-semibold text-ink">{tajuk}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-graphite">{isi}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-lg border hairline bg-cloud/60 px-4 py-3 text-sm text-charcoal">
            Sudah ada pautan urus? Buka terus pautan itu — tiada log masuk diperlukan. Jangan kongsi pautan urus kepada
            sekolah.
          </p>
        </section>

        <section className="card h-fit p-6">
          <h2 className="text-lg font-semibold">Untuk sekolah</h2>
          <p className="mt-1 text-sm text-graphite">
            Buka pautan yang dihantar oleh sektor, atau masukkan kod borang (6 aksara).
          </p>
          <form method="get" className="mt-4 space-y-3">
            <label className="label" htmlFor="kod">
              Kod borang
            </label>
            <input
              id="kod"
              name="kod"
              className="input font-mono uppercase"
              required
              maxLength={6}
              minLength={6}
              defaultValue={kod}
              placeholder="Contoh: K7Q2MX"
              autoComplete="off"
            />
            {kod && !isKodAwam(kod) ? <p className="text-sm text-bloom-deep">Kod borang tidak sah.</p> : null}
            <button type="submit" className="btn-primary w-full">
              Buka borang
            </button>
          </form>
        </section>
      </div>
    </PublicPageShell>
  );
}
