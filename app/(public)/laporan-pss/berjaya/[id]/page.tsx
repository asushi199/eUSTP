import Link from "next/link";
import PublicPageShell from "@/components/PublicPageShell";

export default async function PssBerjayaPage({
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
          Laporan PSS Berjaya Dihantar
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-graphite">
          No. Rujukan: <strong className="text-ink">PSS-{id}</strong>. Laporan OPR anda
          telah direkodkan serta-merta dan dikira dalam analisis daerah.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <a href={`/laporan-pss/${id}/pdf`} className="btn-primary">
            Muat Turun PDF (OPR)
          </a>
          <Link href={`/laporan-pss/${id}/cetak`} className="btn-outline-ink">
            Lihat & Cetak
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-4 border-t border-fog pt-4 text-sm">
          <Link href="/laporan-pss?tab=tulis" className="link-blue">
            + Tulis laporan lain
          </Link>
          <Link href="/laporan-pss" className="text-graphite hover:text-ink">
            Kembali ke Analisis
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
