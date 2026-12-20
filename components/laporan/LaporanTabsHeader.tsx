import Link from "next/link";

export type LaporanTab = "analisis" | "tulis" | "senarai";

type TabDef = {
  id: LaporanTab;
  label: string;
  href: string;
};

/**
 * Kepala modul Laporan DPD / PSS — reka letak bersih dengan tab berstruktur
 * dan satu butang tindakan utama (#024ad8).
 */
export default function LaporanTabsHeader({
  eyebrow,
  title,
  description,
  basePath,
  activeTab,
  accent,
  liveCount,
}: {
  eyebrow: string;
  title: string;
  description: string;
  basePath: string;
  activeTab: LaporanTab;
  accent: string;
  liveCount?: number;
}) {
  const tabs: TabDef[] = [
    { id: "analisis", label: "Analisis", href: basePath },
    { id: "tulis", label: "Tulis Laporan", href: `${basePath}?tab=tulis` },
    {
      id: "senarai",
      label: liveCount != null && liveCount > 0 ? `Senarai (${liveCount})` : "Senarai Laporan",
      href: `${basePath}?tab=senarai`,
    },
  ];

  return (
    <header className="border-b border-fog pb-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: accent }}
              aria-hidden
            />
            <p className="text-xs font-semibold tracking-[0.08em] text-graphite">
              {eyebrow}
            </p>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-graphite">{description}</p>
        </div>

        {activeTab !== "tulis" && (
          <Link href={`${basePath}?tab=tulis`} className="btn-primary shrink-0">
            + Tulis Laporan
          </Link>
        )}
      </div>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Bahagian laporan">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex min-h-[40px] items-center rounded-md border px-4 text-sm font-medium transition ${
                isActive
                  ? "border-ink bg-ink text-white"
                  : "border-fog bg-white text-graphite hover:border-ink/40 hover:text-ink"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
