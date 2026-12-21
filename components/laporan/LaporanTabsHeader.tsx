import Link from "next/link";

export type LaporanTab = "analisis" | "tulis" | "senarai";

type TabDef = {
  id: LaporanTab;
  label: string;
  mobileLabel?: string;
  href: string;
};

/**
 * Kepala modul Laporan DPD / PSS — reka letak bersih dengan tab garis bawah
 * satu baris (mesra telefon) dan satu butang tindakan utama (#024ad8).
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
  const hasLiveCount = liveCount != null && liveCount > 0;
  const tabs: TabDef[] = [
    { id: "analisis", label: "Analisis", href: basePath },
    { id: "tulis", label: "Tulis Laporan", href: `${basePath}?tab=tulis` },
    {
      id: "senarai",
      label: hasLiveCount ? `Senarai (${liveCount})` : "Senarai Laporan",
      mobileLabel: hasLiveCount ? `Senarai (${liveCount})` : "Senarai",
      href: `${basePath}?tab=senarai`,
    },
  ];

  return (
    <header className="border-b border-fog">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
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
          <p className="mt-1.5 text-sm leading-relaxed text-graphite">{description}</p>
        </div>

        {activeTab !== "tulis" && (
          <Link
            href={`${basePath}?tab=tulis`}
            className="btn-primary h-10 self-start px-5 text-xs sm:h-11 sm:shrink-0 sm:px-6 sm:text-sm"
          >
            + Tulis Laporan
          </Link>
        )}
      </div>

      <nav
        className="-mb-px mt-5 flex gap-5 overflow-x-auto sm:gap-7"
        aria-label="Bahagian laporan"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex shrink-0 items-center whitespace-nowrap border-b-2 py-3 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                isActive
                  ? "border-ink font-semibold text-ink"
                  : "border-transparent font-medium text-graphite hover:border-fog hover:text-ink"
              }`}
            >
              {tab.mobileLabel ? (
                <>
                  <span className="sm:hidden">{tab.mobileLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </>
              ) : (
                tab.label
              )}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
