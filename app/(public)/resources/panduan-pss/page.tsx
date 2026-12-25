import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import { getModuleAccent } from "@/lib/module-theme";
import {
  HURAIAN_PANDUAN_PSS,
  PAUTAN_JPN_PSS,
  SEKSYEN_PANDUAN_PSS,
  TAJUK_PANDUAN_PSS,
  sauhItemPss,
} from "@/lib/resources/panduan-pss";

export const metadata: Metadata = {
  title: `${TAJUK_PANDUAN_PSS} — NEXa Manjung`,
  description: HURAIAN_PANDUAN_PSS,
};

export default function PanduanPssPage() {
  return (
    <PublicPageShell>
      <Link href="/resources/nota" className="text-sm text-graphite hover:text-ink">
        ← Nota / Modul / Panduan STP
      </Link>
      <PageHeader
        eyebrow="CoE Resources"
        title={TAJUK_PANDUAN_PSS}
        accent={getModuleAccent("/resources")}
        description={HURAIAN_PANDUAN_PSS}
        className="mt-2"
      />

      <nav aria-label="Bahagian panduan" className="mt-6 flex flex-wrap gap-2">
        {SEKSYEN_PANDUAN_PSS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="inline-flex h-11 items-center rounded border border-fog bg-white px-4 text-sm font-medium text-ink hover:border-ink"
          >
            {s.tajuk}
          </a>
        ))}
      </nav>

      {SEKSYEN_PANDUAN_PSS.map((s) => (
        <section key={s.id} id={s.id} className="mt-10 scroll-mt-24">
          <h2 className="text-xl font-semibold text-ink">{s.tajuk}</h2>
          {s.nota ? (
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-graphite">{s.nota}</p>
          ) : null}
          <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
            {s.kumpulan.map((k) => (
              <div
                key={k.tajuk}
                className="card relative scroll-mt-24 p-5 has-[:target]:border-ink has-[:target]:ring-1 has-[:target]:ring-ink"
              >
                {/* Sauh setiap item instrumen — sasaran pautan daripada borang Kunjung Bantu PSS. */}
                {k.item?.map((i) => (
                  <span key={i} id={sauhItemPss(i)} className="absolute top-0 scroll-mt-24" aria-hidden />
                ))}
                <h3 className="font-semibold text-ink">{k.tajuk}</h3>
                {k.item ? (
                  <p className="mt-0.5 text-xs text-graphite">
                    Kunjung Bantu PSS: item {k.item.join(", ")}
                  </p>
                ) : null}
                <ul className="mt-2 divide-y divide-fog">
                  {k.bahan.map((b) => (
                    <li key={b.url}>
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-h-11 items-center justify-between gap-3 py-2 text-[15px] text-ink underline-offset-2 hover:underline"
                      >
                        <span className="min-w-0">{b.tajuk}</span>
                        <span className="shrink-0 text-xs text-graphite">
                          {b.tahun ? `${b.tahun} · ` : ""}
                          {b.jenis} {"↗\uFE0E"}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-ink">Laman asal JPN Perak</h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-graphite">
          Semua bahan di halaman ini disediakan oleh Sektor Sumber & Teknologi Pendidikan, JPN Perak
          (PERAK DRIFT) dan dibuka terus dari Google Drive JPN.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PAUTAN_JPN_PSS.map((p) => (
            <a
              key={p.url}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card block p-4 hover:border-ink"
            >
              <span className="block font-semibold text-ink">{p.tajuk} {"↗\uFE0E"}</span>
              <span className="mt-1 block text-sm text-graphite">{p.hurai}</span>
            </a>
          ))}
        </div>
      </section>
    </PublicPageShell>
  );
}
