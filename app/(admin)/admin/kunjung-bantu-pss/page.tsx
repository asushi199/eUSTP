import Link from "next/link";
import KepalaAdminLaporan from "@/components/admin-laporan/KepalaAdminLaporan";
import PilihSesi from "@/components/admin-laporan/PilihSesi";
import SenaraiStatusSekolah, { type BarisSekolah } from "@/components/admin-laporan/SenaraiStatusSekolah";
import { withDbTimeout } from "@/lib/db";
import { listSchoolOptions } from "@/lib/direktori/queries";
import {
  NAMA_INSTRUMEN_PSS,
  isSesiSah,
  kiraLengkap,
  kiraNisbah,
  LABEL_STATUS_SESI,
  labelSesi,
} from "@/lib/kunjung-bantu-pss/instrumen";
import { listKodDrafPss, listRekodPssAdmin, pilihanSesiPss } from "@/lib/kunjung-bantu-pss/queries";
import { requireKandunganAccess } from "@/lib/rbac";
import { kenalJenisSekolah, peringkat } from "@/lib/sekolah/jenis-sekolah";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ sesi?: string; status?: string; zon?: string; q?: string }> };

export default async function AdminKunjungBantuPssPage({ searchParams }: Props) {
  await requireKandunganAccess();
  const sp = await searchParams;
  const sesiMinta = (sp.sesi ?? "").trim().toUpperCase();

  let data: {
    sesi: string;
    pilihan: Awaited<ReturnType<typeof pilihanSesiPss>>["senarai"];
    schools: Awaited<ReturnType<typeof listSchoolOptions>>;
    rekod: Awaited<ReturnType<typeof listRekodPssAdmin>>;
    draf: string[];
  };
  try {
    data = await withDbTimeout(
      (async () => {
        const { senarai, lalai } = await pilihanSesiPss();
        const sesi = isSesiSah(sesiMinta) ? sesiMinta : lalai;
        const schools = await listSchoolOptions();
        const rekod = await listRekodPssAdmin(sesi);
        const draf = await listKodDrafPss(sesi);
        return { sesi, pilihan: senarai, schools, rekod, draf };
      })(),
    );
  } catch {
    return (
      <p className="card p-6 text-sm text-graphite">
        Pangkalan data perlahan. Sila muat semula halaman ini.
      </p>
    );
  }

  const sesi = data.sesi;
  const sesiIni = data.pilihan.find((x) => x.kod === sesi) ?? null;
  const peta = new Map(data.rekod.map((r) => [r.schoolCode, r]));
  const drafSet = new Set(data.draf);
  const baris: BarisSekolah[] = data.schools.map((s) => {
    const r = peta.get(s.code);
    const status: BarisSekolah["status"] = r ? r.status : drafSet.has(s.code) ? "DRAF" : "BELUM";
    const lengkap = r ? kiraLengkap(r.jawapan) : null;
    const jenis = kenalJenisSekolah(s.name, s.code);
    const nisbah = r ? kiraNisbah(r.jawapan, jenis ? peringkat(jenis) : null) : null;
    const meta = [
      r && lengkap
        ? `${lengkap.lengkap}/${lengkap.jumlah} Lengkap · dihantar ${r.tarikhHantar.toLocaleDateString("ms-MY")}`
        : "",
      nisbah ? `nisbah buku ${nisbah.patuh ? "patuh" : "belum patuh"}` : "",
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
      href: `/admin/kunjung-bantu-pss/${encodeURIComponent(s.code)}?sesi=${encodeURIComponent(sesi)}`,
    };
  });
  const zon = [...new Set(data.schools.map((s) => s.zone).filter(Boolean))].sort() as string[];

  const pilihanSesi = data.pilihan.some((x) => x.kod === sesi)
    ? data.pilihan
    : [{ kod: sesi, status: "DITUTUP" as const }, ...data.pilihan];
  const adaDibuka = data.pilihan.some((x) => x.status === "DIBUKA");

  return (
    <>
      <KepalaAdminLaporan
        tajuk={NAMA_INSTRUMEN_PSS}
        borangHref="/laporan-kunjung-bantu-pss"
        tetapanHref="/admin/kunjung-bantu-pss/sesi"
        tetapanLabel="Tetapan Sesi"
      >
        <PilihSesi
          nilai={sesi}
          asas="/admin/kunjung-bantu-pss"
          pilihan={pilihanSesi.map((s) => ({
            kod: s.kod,
            label: `${labelSesi(s.kod)} · ${LABEL_STATUS_SESI[s.status]}${
              s.kod === sesi && !sesiIni ? " (belum didaftarkan)" : ""
            }`,
          }))}
        />
      </KepalaAdminLaporan>
      {!adaDibuka ? (
        <p className="card mt-4 border-2 border-steel/70 p-4 text-sm text-ink">
          Tiada sesi dibuka — GPM belum boleh mengisi borang. Buka sesi di{" "}
          <Link href="/admin/kunjung-bantu-pss/sesi" className="font-semibold underline">
            Tetapan Sesi
          </Link>
          .
        </p>
      ) : null}

      <SenaraiStatusSekolah
        key={sesi}
        baris={baris}
        zon={zon}
        awal={{ status: sp.status, zon: sp.zon, q: sp.q }}
      />
    </>
  );
}
