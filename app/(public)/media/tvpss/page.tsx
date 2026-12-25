import type { Metadata } from "next";
import Link from "next/link";
import DbUnavailableNotice from "@/components/DbUnavailableNotice";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import SenaraiTvpss from "@/components/media/SenaraiTvpss";
import { withDbTimeout } from "@/lib/db";
import { MEDIA_SENARAI_TVPSS } from "@/lib/media/kategori";
import { listTvpss } from "@/lib/media/tvpss";
import { getModuleAccent } from "@/lib/module-theme";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${MEDIA_SENARAI_TVPSS.label} — NEXa Manjung`,
  description: MEDIA_SENARAI_TVPSS.blurb,
};

export default async function SenaraiTvpssPage() {
  const rows = await withDbTimeout(listTvpss()).catch((e) => {
    console.error("[media/tvpss] listTvpss gagal:", e instanceof Error ? e.message : e);
    return null;
  });

  return (
    <PublicPageShell>
      <Link href="/media" className="text-sm text-graphite hover:text-ink">
        ← CoE Media
      </Link>
      <PageHeader
        eyebrow="CoE Media"
        title={MEDIA_SENARAI_TVPSS.label}
        accent={getModuleAccent("/media")}
        description={MEDIA_SENARAI_TVPSS.blurb}
        className="mt-2"
      />
      {rows ? <SenaraiTvpss rows={rows} /> : <DbUnavailableNotice />}
    </PublicPageShell>
  );
}
