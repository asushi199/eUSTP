import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, GearSix } from "@phosphor-icons/react/dist/ssr";

/**
 * Kepala seragam halaman admin CoE Reports (mudah alih dahulu):
 *   ← CoE Reports
 *   Tajuk                              [⚙]
 *   Buka borang ↗ · ringkasan kecil
 *   {children} — cth. pilihan sesi, terus di bawah tajuk
 *
 * Tetapan jarang digunakan, jadi ia hanya ikon di sebelah tajuk (bukan butang hitam besar),
 * dan pautan borang awam ialah pautan teks kecil.
 */
export default function KepalaAdminLaporan({
  tajuk,
  borangHref,
  borangLabel = "Buka borang",
  tetapanHref,
  tetapanLabel = "Tetapan",
  ringkasan,
  children,
}: {
  tajuk: string;
  borangHref?: string;
  borangLabel?: string;
  tetapanHref?: string;
  tetapanLabel?: string;
  ringkasan?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header>
      <Link href="/admin/pelaporan" className="text-sm text-graphite hover:text-ink">
        ← CoE Reports
      </Link>
      <div className="mt-2 flex items-start justify-between gap-3">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight">{tajuk}</h1>
        {tetapanHref ? (
          <Link
            href={tetapanHref}
            aria-label={tetapanLabel}
            title={tetapanLabel}
            className="-mr-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-graphite transition hover:bg-cloud hover:text-ink"
          >
            <GearSix className="h-6 w-6" weight="regular" aria-hidden />
          </Link>
        ) : null}
      </div>
      {borangHref || ringkasan ? (
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-graphite">
          {borangHref ? (
            <a
              href={borangHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-ink underline-offset-2 hover:underline"
            >
              {borangLabel}
              <ArrowUpRight className="h-3.5 w-3.5" weight="bold" aria-hidden />
            </a>
          ) : null}
          {borangHref && ringkasan ? <span aria-hidden>·</span> : null}
          {ringkasan ? <span>{ringkasan}</span> : null}
        </p>
      ) : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </header>
  );
}
