import Link from "next/link";
import StatusLencana from "@/components/kunjung-bantu/StatusLencana";
import SemakanPegawaiPssForm from "@/components/kunjung-bantu-pss/SemakanPegawaiPssForm";
import { withDbTimeout } from "@/lib/db";
import {
  NAMA_INSTRUMEN_PSS,
  isSesiSah,
  kiraLengkap,
  kiraNisbah,
  labelSesi,
} from "@/lib/kunjung-bantu-pss/instrumen";
import { getRekodPss, getSekolah, pilihanSesiPss } from "@/lib/kunjung-bantu-pss/queries";
import { listPegawaiAktif } from "@/lib/maklumat/queries";
import { requireKandunganAccess } from "@/lib/rbac";
import { kenalJenisSekolah, peringkat } from "@/lib/sekolah/jenis-sekolah";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ kod: string }>; searchParams: Promise<{ sesi?: string }> };

function hariIniMy(): string {
  // Tarikh tempatan Malaysia (UTC+8) dalam format YYYY-MM-DD.
  return new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
}

export default async function AdminKunjungBantuPssSekolahPage({ params, searchParams }: Props) {
  const user = await requireKandunganAccess();
  const kod = decodeURIComponent((await params).kod).trim().toUpperCase();
  const sesiMinta = ((await searchParams).sesi ?? "").trim().toUpperCase();

  let data: {
    sesi: string;
    sekolah: Awaited<ReturnType<typeof getSekolah>>;
    rekod: Awaited<ReturnType<typeof getRekodPss>>;
    pegawai: { nama: string; jawatan: string }[];
  };
  try {
    data = await withDbTimeout(
      (async () => {
        const sesi = isSesiSah(sesiMinta) ? sesiMinta : (await pilihanSesiPss()).lalai;
        const sekolah = await getSekolah(kod);
        const rekod = sekolah ? await getRekodPss(kod, sesi) : null;
        const pegawai = rekod
          ? (await listPegawaiAktif()).map((p) => ({ nama: p.nama, jawatan: p.jawatan }))
          : [];
        return { sesi, sekolah, rekod, pegawai };
      })(),
    );
  } catch {
    return (
      <p className="card p-6 text-sm text-graphite">
        Pangkalan data perlahan. Sila muat semula halaman ini.
      </p>
    );
  }
  const { sesi, sekolah, rekod, pegawai } = data;
  // Akaun log masuk mungkin akaun kongsi — hanya pilih lalai jika nama sepadan pegawai sebenar.
  const lalai = pegawai.find((p) => p.nama === user.nama);
  const jenis = sekolah ? kenalJenisSekolah(sekolah.name, sekolah.code) : null;
  const nisbah = rekod ? kiraNisbah(rekod.jawapan, jenis ? peringkat(jenis) : null) : null;

  return (
    <>
      <Link
        href={`/admin/kunjung-bantu-pss?sesi=${encodeURIComponent(sesi)}`}
        className="text-sm text-graphite hover:text-ink"
      >
        ← {NAMA_INSTRUMEN_PSS}
      </Link>
      {!sekolah ? (
        <p className="card mt-6 p-6 text-sm text-graphite">Kod sekolah tidak dijumpai.</p>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                {sekolah.code} — {sekolah.name}
              </h1>
              <p className="mt-1 text-sm text-graphite">
                {sekolah.zone || "—"} · {labelSesi(sesi)}
              </p>
            </div>
            {rekod ? <StatusLencana status={rekod.status} /> : <StatusLencana status="BELUM" />}
          </div>

          {!rekod ? (
            <p className="card mt-6 p-6 text-sm text-graphite">
              Sekolah ini belum menghantar instrumen bagi {labelSesi(sesi)}. Minta GPM mengisi di{" "}
              <Link href="/laporan-kunjung-bantu-pss" className="link-blue" target="_blank">
                borang awam
              </Link>
              .
            </p>
          ) : (
            <>
              <div className="card mt-6 grid gap-3 p-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <p>
                  <span className="block text-xs text-graphite">Pelapor (GPM)</span>
                  {rekod.namaPelapor || "—"}
                </p>
                <p>
                  <span className="block text-xs text-graphite">Dihantar · nombor tiket</span>
                  {rekod.tarikhHantar.toLocaleString("ms-MY")} ·{" "}
                  <span className="font-mono">{rekod.receiptToken}</span>
                </p>
                <p>
                  <span className="block text-xs text-graphite">Pengurusan</span>
                  {kiraLengkap(rekod.jawapan).lengkap}/{kiraLengkap(rekod.jawapan).jumlah} item Lengkap
                </p>
                {rekod.status === "DIHANTAR" && rekod.disemakPada && rekod.tarikhHantar > rekod.disemakPada ? (
                  <p className="text-graphite sm:col-span-2 lg:col-span-3">
                    Sekolah telah mengemaskini selepas semakan terakhir.
                  </p>
                ) : null}
              </div>
              <div className="mt-6">
                <SemakanPegawaiPssForm
                  key={rekod.tarikhHantar.toISOString()}
                  schoolCode={sekolah.code}
                  sesi={sesi}
                  status={rekod.status}
                  jawapan={rekod.jawapan}
                  nisbah={nisbah}
                  gambarUrl={rekod.gambarUrl}
                  semakan={rekod.semakan}
                  isu={rekod.isu}
                  ulasanPegawai={rekod.ulasanPegawai}
                  namaPegawai={rekod.namaPegawai || lalai?.nama || ""}
                  jawatanPegawai={rekod.jawatanPegawai || lalai?.jawatan || ""}
                  pegawaiPilihan={pegawai}
                  tarikhPenilaian={rekod.tarikhPenilaian ?? hariIniMy()}
                />
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}
