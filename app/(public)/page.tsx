import { withDbTimeout } from "@/lib/db";
import { HOME_MODULES } from "@/lib/home-modules";
import {
  getAnalisisHomeSummaryCached,
  getPerkhidmatanHomeModulesCached,
  getTebusBukuHomeModuleCached,
} from "@/lib/home-cache";
import { bengkelHomeModule } from "@/lib/analisis/bengkel";
import { penyertaanHomeModule } from "@/lib/analisis/penyertaan";
import type { AnalisisHomeModule } from "@/lib/analisis/summary";
import { getDpdAvailableYears, getDpdSummary } from "@/lib/stats/dpd";
import { getPssAvailableYears, getPssSummary } from "@/lib/stats/pss";
import { currentStatsYear } from "@/lib/stats/year";
import { getSessionUser } from "@/lib/rbac";
import { isKnownPeranan } from "@/lib/roles";
import HomeAnalisisBand from "@/components/home/HomeAnalisisBand";
import { HomeWelcomeBanner } from "@/components/home/HomeWelcomeBanner";
import { HomeModuleIcon } from "@/components/home/HomeModuleIcon";
import { ModuleCard } from "@/components/home/ModuleCard";

export const dynamic = "force-dynamic";

/**
 * Petak statistik DPD/PSS halaman utama — guna arkib statik 2026 (0 egress) dan
 * beralih automatik kepada data langsung apabila laporan 2027 mula dihantar.
 */
const SHOW_LAPORAN_TILES: boolean = true;

/**
 * Kad "Bengkel" dalam CoE Analytics: HANYA untuk pegawai yang log masuk (akaun
 * staf; bukan pelawat awam dan bukan akaun MOE-DL sekolah) — arahan pimpinan
 * 2026-11-18 (dibentang dalam MJKD). Sebelum ini disorok untuk semua (2026-11-17).
 */
async function bolehLihatBengkel(): Promise<boolean> {
  try {
    const user = await getSessionUser();
    return !!user && user.authKind === "staff" && isKnownPeranan(user.peranan ?? "");
  } catch {
    // Sesi tidak dapat dibaca — anggap pelawat awam (halaman utama mesti terus render).
    return false;
  }
}

/**
 * Kad "Pensijilan Digital" dalam CoE Analytics. Disorok 2026-11-17, dipapar
 * semula 2026-11-24 (arahan pengguna). Tukar kepada false untuk menyoroknya.
 */
const SHOW_PENSIJILAN: boolean = true;

function AssuranceIcon() {
  return (
    <span
      className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#0d9488]/12 text-[#0d9488]"
      aria-hidden
    >
      <svg
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3 w-3"
      >
        <path d="M2 6l3 3 5-5" />
      </svg>
    </span>
  );
}

export default async function HomePage() {
  /**
   * Halaman utama mesti sentiasa render. Jika DB gagal/lambat (>8s), JANGAN
   * papar angka palsu — papar notis "statistik tidak tersedia" secara jujur,
   * dan log ralat sebenar ke log Vercel untuk diagnosis.
   */
  const statsYear = currentStatsYear();
  const showBengkel = await bolehLihatBengkel();
  const analisis = await getAnalisisHomeSummaryCached().catch((e) => {
    console.error(
      "[home] getAnalisisHomeSummary gagal:",
      e instanceof Error ? e.message : e,
    );
    return null;
  });
  const perkhidmatan = await getPerkhidmatanHomeModulesCached(statsYear).catch((e) => {
    console.error(
      "[home] getPerkhidmatanHomeModules gagal:",
      e instanceof Error ? e.message : e,
    );
    return null;
  });
  const tebusBuku = await getTebusBukuHomeModuleCached().catch((e) => {
    console.error(
      "[home] getTebusBukuHomeModule gagal:",
      e instanceof Error ? e.message : e,
    );
    return null;
  });
  const [dpdYears, pssYears] = SHOW_LAPORAN_TILES
    ? await Promise.all([
        withDbTimeout(getDpdAvailableYears()).catch((e) => {
          console.error(
            "[home] getDpdAvailableYears gagal:",
            e instanceof Error ? e.message : e,
          );
          return null;
        }),
        withDbTimeout(getPssAvailableYears()).catch((e) => {
          console.error(
            "[home] getPssAvailableYears gagal:",
            e instanceof Error ? e.message : e,
          );
          return null;
        }),
      ])
    : [null, null];
  const dpdYear = dpdYears && dpdYears.length > 0 ? Math.max(...dpdYears) : null;
  const pssYear = pssYears && pssYears.length > 0 ? Math.max(...pssYears) : null;
  const [dpd, pss] = await Promise.all([
    SHOW_LAPORAN_TILES && dpdYear != null
      ? withDbTimeout(getDpdSummary(dpdYear)).catch((e) => {
          console.error("[home] getDpdSummary gagal:", e instanceof Error ? e.message : e);
          return null;
        })
      : Promise.resolve(null),
    SHOW_LAPORAN_TILES && pssYear != null
      ? withDbTimeout(getPssSummary(pssYear)).catch((e) => {
          console.error("[home] getPssSummary gagal:", e instanceof Error ? e.message : e);
          return null;
        })
      : Promise.resolve(null),
  ]);
  const laporanModules: AnalisisHomeModule[] = [];
  if (dpd && dpdYear != null && dpdYears) {
    laporanModules.push({
      id: "laporan-dpd",
      label: "Laporan DPD",
      headlineValue: dpd.jumlahProgram.toLocaleString("ms-MY"),
      headlineLabel: `Program · ${dpd.jumlahSekolahAktif.toLocaleString("ms-MY")} sekolah`,
      laporanExplore: { year: dpdYear, years: dpdYears },
      tiles: [],
      bars: [],
    });
  }
  if (pss && pssYear != null && pssYears) {
    laporanModules.push({
      id: "laporan-pss",
      label: "Laporan PSS",
      headlineValue: pss.jumlahLaporan.toLocaleString("ms-MY"),
      headlineLabel: `Laporan · ${pss.bilSekolahAktif.toLocaleString("ms-MY")} sekolah`,
      laporanExplore: { year: pssYear, years: pssYears },
      tiles: [],
      bars: [],
    });
  }

  return (
    <>
      <HomeWelcomeBanner />

      <section
        id="coe-analytics"
        className="portal-welcome-analytics scroll-mt-20 px-4 pb-8 sm:px-8 sm:pb-10"
      >
        <div className="portal-analytics-panel mx-auto max-w-6xl">
          <h2 className="flex items-center gap-3 text-lg font-semibold tracking-tight text-ink sm:text-xl">
            <span className="h-0.5 w-7 shrink-0 rounded bg-primary" aria-hidden />
            CoE Analytics
          </h2>
          {analisis || perkhidmatan || laporanModules.length > 0 ? (
            <HomeAnalisisBand
              indikator={[
                ...(analisis ?? []).filter((m) => SHOW_PENSIJILAN || m.id !== "pensijilan"),
                ...(showBengkel ? [bengkelHomeModule] : []),
                ...(tebusBuku ? [tebusBuku] : []),
                penyertaanHomeModule,
              ]}
              perkhidmatan={perkhidmatan?.modules ?? null}
              laporan={laporanModules}
              years={perkhidmatan?.years ?? [statsYear]}
              initialYear={perkhidmatan?.year ?? statsYear}
            />
          ) : (
            <div className="card mt-3 p-4 text-sm text-graphite">
              Analisis tidak dapat dimuatkan buat masa ini. Sila muat semula halaman
              sebentar lagi.
            </div>
          )}
          {SHOW_LAPORAN_TILES && laporanModules.length === 0 ? (
            <div className="card mt-3 p-4 text-sm text-graphite">
              Statistik laporan tidak dapat dimuatkan buat masa ini.
            </div>
          ) : null}
        </div>
      </section>

      <section id="modul" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:px-8 sm:py-12">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              {"// 01 — MODUL"}
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Satu Platform, Semua Sumber.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-graphite">
            Pilih modul yang diperlukan untuk meneruskan urusan anda.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {HOME_MODULES.map((mod, index) => (
            <ModuleCard
              key={mod.internalHref}
              href={mod.href}
              title={mod.title}
              accent={mod.accent}
              index={index}
              cta={mod.cta}
              items={mod.items}
              moreLabel={mod.moreLabel}
              icon={<HomeModuleIcon iconKey={mod.iconKey} />}
            />
          ))}
        </div>
      </section>

      <section
        className="mx-auto flex max-w-6xl flex-col items-start justify-center gap-3 border-t border-fog px-4 py-6 text-sm text-graphite sm:flex-row sm:items-center sm:gap-12 sm:px-8"
        aria-label="Ciri portal"
      >
        <span className="flex items-center gap-2">
          <AssuranceIcon /> Mesra telefon
        </span>
        <span className="flex items-center gap-2">
          <AssuranceIcon /> Akses terus
        </span>
        <span className="flex items-center gap-2">
          <AssuranceIcon /> Tanpa log masuk tambahan
        </span>
      </section>
    </>
  );
}
