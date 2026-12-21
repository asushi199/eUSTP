import KepalaAdminLaporan from "@/components/admin-laporan/KepalaAdminLaporan";
import SenaraiStatusSekolah, { type BarisSekolah } from "@/components/admin-laporan/SenaraiStatusSekolah";
import { withDbTimeout } from "@/lib/db";
import { listSchoolOptions } from "@/lib/direktori/queries";
import {
  ITEM_DIISI,
  NAMA_INSTRUMEN,
  SESI_KUNJUNG_BANTU,
  kiraYa,
} from "@/lib/kunjung-bantu/instrumen";
import { listKodDraf, listRekodAdmin } from "@/lib/kunjung-bantu/queries";
import { requireKandunganAccess } from "@/lib/rbac";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ status?: string; zon?: string; q?: string }> };

export default async function AdminKunjungBantuPage({ searchParams }: Props) {
  await requireKandunganAccess();
  const sp = await searchParams;

  let data: {
    schools: Awaited<ReturnType<typeof listSchoolOptions>>;
    rekod: Awaited<ReturnType<typeof listRekodAdmin>>;
    draf: string[];
  };
  try {
    data = await withDbTimeout(
      (async () => {
        const schools = await listSchoolOptions();
        const rekod = await listRekodAdmin();
        const draf = await listKodDraf();
        return { schools, rekod, draf };
      })(),
    );
  } catch {
    return (
      <p className="card p-6 text-sm text-graphite">
        Pangkalan data perlahan. Sila muat semula halaman ini.
      </p>
    );
  }

  const peta = new Map(data.rekod.map((r) => [r.schoolCode, r]));
  const drafSet = new Set(data.draf);
  const baris: BarisSekolah[] = data.schools.map((s) => {
    const r = peta.get(s.code);
    const status: BarisSekolah["status"] = r ? r.status : drafSet.has(s.code) ? "DRAF" : "BELUM";
    const meta = [
      r ? `${kiraYa(r.jawapan).ya}/${ITEM_DIISI.length} Ya · dihantar ${r.tarikhHantar.toLocaleDateString("ms-MY")}` : "",
      r?.tarikhPenilaian ? `lawatan ${r.tarikhPenilaian}` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      code: s.code,
      name: s.name,
      zone: s.zone,
      status,
      meta,
      href: `/admin/kunjung-bantu/${encodeURIComponent(s.code)}`,
    };
  });
  const zon = [...new Set(data.schools.map((s) => s.zone).filter(Boolean))].sort() as string[];

  return (
    <>
      <KepalaAdminLaporan
        tajuk={NAMA_INSTRUMEN}
        borangHref="/laporan-kunjung-bantu"
        ringkasan={`Sesi ${SESI_KUNJUNG_BANTU.replace("-", "–")}`}
      />

      <SenaraiStatusSekolah baris={baris} zon={zon} awal={{ status: sp.status, zon: sp.zon, q: sp.q }} />
    </>
  );
}
