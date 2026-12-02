import type { Metadata } from "next";
import Pentas from "@/components/maklum-balas/pembentangan/Pentas";
import { withDbTimeout } from "@/lib/db";
import { NAMA_ALAT_MB } from "@/lib/maklum-balas/enums";
import type { DataPentas } from "@/lib/maklum-balas/pembentangan";
import { muatDataPentasMb } from "@/lib/maklum-balas/pentas-data";
import { getBorangByToken } from "@/lib/maklum-balas/queries";
import { laluanUrus } from "@/lib/maklum-balas/url";

export const metadata: Metadata = {
  title: `Mod Pembentangan — ${NAMA_ALAT_MB} — NEXa Manjung`,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

function Notis({ tajuk, teks, href, label }: { tajuk: string; teks: string; href: string; label: string }) {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <div className="card p-6">
        <p className="font-semibold text-ink">{tajuk}</p>
        <p className="mt-1 text-sm text-graphite">{teks}</p>
        <a href={href} className="btn-outline-ink mt-4 inline-flex">
          {label}
        </a>
      </div>
    </main>
  );
}

/**
 * Mod pembentangan (projektor) maklum balas satu borang — dibuka oleh sektor melalui pautan urus.
 * Di luar kumpulan (public): kanvas penuh skrin, tiada menu portal.
 */
export default async function PembentanganUrusMbPage({ params }: Props) {
  const { token } = await params;
  const laluan = laluanUrus(token);

  let borang: Awaited<ReturnType<typeof getBorangByToken>>;
  try {
    borang = await withDbTimeout(getBorangByToken(token), 8000);
  } catch {
    return (
      <Notis
        tajuk="Pangkalan data perlahan"
        teks="Sila cuba sebentar lagi."
        href={`${laluan}/pembentangan`}
        label="Muat semula"
      />
    );
  }
  if (!borang) {
    return (
      <Notis
        tajuk="Pautan urus tidak sah"
        teks="Pautan ini salah atau sudah dijana semula. Hubungi USTP PPD Manjung."
        href="/tools/maklum-balas"
        label="Maklum Balas Sekolah"
      />
    );
  }

  // Gagal/perlahan = Pentas memakai salinan localStorage terakhir (jika ada).
  let awal: DataPentas | null = null;
  try {
    awal = await withDbTimeout(muatDataPentasMb(borang), 12_000);
  } catch {
    awal = null;
  }

  return (
    <Pentas
      mod={{ jenis: "urus", token }}
      idCache={borang.id}
      awal={awal}
      keluarHref={`${laluan}?tab=keputusan`}
    />
  );
}
