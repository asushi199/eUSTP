import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Kawalan paparan alat Maklum Balas Sekolah — tiga aras visual yang berbeza supaya halaman urus
 * tidak dipenuhi butang yang serupa: tab bergaris (bahagian halaman) › segmen (paparan) › cip (tapisan).
 * Tiada hook — boleh dipakai komponen pelayan & klien.
 */

/** Tab bergaris untuk bahagian utama halaman (boleh tatal mendatar pada telefon). */
export function TabGaris({
  label,
  item,
}: {
  label: string;
  item: { href: string; label: string; aktif: boolean }[];
}) {
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max justify-between gap-3 border-b hairline sm:justify-start sm:gap-6">
        {item.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              aria-current={t.aktif ? "page" : undefined}
              className={`-mb-px inline-flex h-11 items-center border-b-2 text-[12px] font-semibold uppercase tracking-[0.4px] transition sm:text-[13px] sm:tracking-[0.7px] ${
                t.aktif ? "border-ink text-ink" : "border-transparent text-graphite hover:text-ink"
              }`}
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Kawalan bersegmen (pautan) — pilih satu paparan. Penuh lebar pada telefon/tablet kecil. */
export function Segmen({
  label,
  item,
}: {
  label: string;
  item: { href: string; label: string; aktif: boolean }[];
}) {
  return (
    <nav
      aria-label={label}
      className="grid w-full rounded-lg border border-steel/60 bg-white p-1 md:inline-grid md:w-auto"
      style={{ gridTemplateColumns: `repeat(${item.length}, minmax(0, 1fr))` }}
    >
      {item.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.aktif ? "page" : undefined}
          className={`flex h-9 items-center justify-center whitespace-nowrap rounded-md px-4 text-sm font-semibold transition ${
            t.aktif ? "bg-ink text-white" : "text-charcoal hover:bg-cloud"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** Kelas cip tapisan (Link atau button). */
export function kelasCip(aktif: boolean): string {
  return `inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm transition ${
    aktif ? "border-ink bg-ink font-semibold text-white" : "border-steel/70 bg-white text-charcoal hover:border-ink hover:text-ink"
  }`;
}

/** Panel tapisan: baris berlabel (label kiri pada skrin lebar, di atas pada telefon). */
export function PanelTapis({ children, kaki }: { children: ReactNode; kaki?: ReactNode }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="space-y-3">{children}</div>
      {kaki ? <div className="mt-4 border-t hairline pt-3">{kaki}</div> : null}
    </div>
  );
}

export function BarisTapis({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[7rem_1fr] sm:items-start">
      <span className="pt-1.5 text-xs font-semibold uppercase tracking-wide text-graphite">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
