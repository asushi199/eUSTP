import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import PanduanPssExplorer from "@/components/resources/PanduanPssExplorer";
import { getModuleAccent } from "@/lib/module-theme";
import {
  HURAIAN_PANDUAN_PSS,
  PAUTAN_JPN_PSS,
  TAJUK_PANDUAN_PSS,
} from "@/lib/resources/panduan-pss";

export const metadata: Metadata = {
  title: `${TAJUK_PANDUAN_PSS} — NEXa Manjung`,
  description: HURAIAN_PANDUAN_PSS,
};

export default function PanduanPssPage() {
  const accent = getModuleAccent("/resources");
  return (
    <PublicPageShell className="max-sm:pt-5">
      <Link href="/resources/nota" className="text-sm text-graphite hover:text-ink">
        ← Nota / Modul / Panduan STP
      </Link>
      <PageHeader
        eyebrow="CoE Resources"
        title={TAJUK_PANDUAN_PSS}
        accent={accent}
        description={HURAIAN_PANDUAN_PSS}
        className="mt-2"
      />

      <PanduanPssExplorer accent={accent} />

      <section className="mt-10">
        <h2 className="text-base font-semibold text-ink">Laman asal JPN Perak</h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-graphite">
          Semua bahan di halaman ini disediakan oleh Sektor Sumber & Teknologi Pendidikan, JPN Perak
          (PERAK DRIFT) dan dibuka terus dari Google Drive JPN.
        </p>
        <ul className="card mt-3 divide-y divide-fog overflow-hidden">
          {PAUTAN_JPN_PSS.map((p) => (
            <li key={p.url}>
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-3 px-4 py-2.5 hover:bg-cloud"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{p.tajuk}</span>
                  <span className="block text-xs leading-relaxed text-graphite">{p.hurai}</span>
                </span>
                <span className="shrink-0 text-graphite" aria-hidden>
                  {"↗\uFE0E"}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </PublicPageShell>
  );
}
