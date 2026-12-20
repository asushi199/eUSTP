import Link from "next/link";
import PublicPageShell from "@/components/PublicPageShell";

export default async function DpdBerjayaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <PublicPageShell narrow>
      <div className="card mx-auto max-w-xl p-6 text-center sm:p-8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cloud text-xl text-primary">
          ✓
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
          Laporan DPD Berjaya Dihantar
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-graphite">
          No. Rujukan: <strong className="text-ink">DPD-{id}</strong>. Laporan telah
          direkodkan serta-merta dan dikira dalam analisis daerah tanpa perlu menunggu
          kelulusan.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <a href={`/laporan-dpd/${id}/pdf`} className="btn-primary">
            Muat Turun PDF
          </a>
          <Link href={`/laporan-dpd/${id}/cetak`} className="btn-outline-ink">
            Lihat & Cetak
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-4 border-t border-fog pt-4 text-sm">
          <Link href="/laporan-dpd?tab=tulis" className="link-blue">
            + Tulis laporan lain
          </Link>
          <Link href="/laporan-dpd" className="text-graphite hover:text-ink">
            Kembali ke Analisis
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
