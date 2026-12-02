import Link from "next/link";
import { notFound } from "next/navigation";
import AdminKawalanBorangMb from "@/components/maklum-balas/admin/AdminKawalanBorangMb";
import { withDbTimeout } from "@/lib/db";
import { requireKandunganAccess } from "@/lib/rbac";
import { resolveBaseUrl } from "@/lib/maklum-balas/base-url";
import {
  HARI_BUKA_MAKS,
  MOD_BUKTI_LABEL,
  STATUS_BORANG_LABEL,
  formatMasaMs,
  formatTarikhMs,
  hariIniKl,
  isModBukti,
  statusBorang,
  tambahHari,
} from "@/lib/maklum-balas/enums";
import { listPegawaiPilihan } from "@/lib/direktori-ppd/queries";
import { getBorangById, listBorangAdmin } from "@/lib/maklum-balas/queries";
import { laluanIsi } from "@/lib/maklum-balas/url";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

async function muat(id: string) {
  const borang = await getBorangById(id);
  if (!borang) return null;
  const semua = await listBorangAdmin();
  const kiraan = semua.find((b) => b.id === borang.id);
  const pegawai = await listPegawaiPilihan();
  return { borang, bilItem: kiraan?.bilItem ?? 0, bilJawapan: kiraan?.bilJawapan ?? 0, pegawai };
}

export default async function AdminMaklumBalasDetailPage({ params }: Props) {
  await requireKandunganAccess();
  const { id } = await params;
  let data: Awaited<ReturnType<typeof muat>>;
  try {
    data = await withDbTimeout(muat(id), 10_000);
  } catch {
    return (
      <p className="card p-6 text-sm text-graphite">
        Pangkalan data perlahan. Sila muat semula halaman ini.
      </p>
    );
  }
  if (!data) notFound();
  const { borang: b, bilItem, bilJawapan, pegawai } = data;
  const baseUrl = await resolveBaseUrl();
  const hari = hariIniKl();
  const st = statusBorang(b);

  const ringkasan: [string, React.ReactNode][] = [
    ["Status", <span key="s" className="status-badge">{STATUS_BORANG_LABEL[st]}</span>],
    ["Tajuk", b.tajuk || "(belum bertajuk)"],
    ["Perkara", `${bilItem} / ${b.hadItem}`],
    ["Sekolah menghantar", String(bilJawapan)],
    ["Tarikh tutup (sektor)", b.tarikhTutup ? formatTarikhMs(b.tarikhTutup) : "—"],
    ["Bukti", isModBukti(b.modBukti) ? MOD_BUKTI_LABEL[b.modBukti] : b.modBukti],
    ["Pertama dibuka", b.pertamaDibuka ? formatMasaMs(b.pertamaDibuka) : "—"],
    ["Pautan urus terakhir digunakan", b.urusTerakhir ? formatMasaMs(b.urusTerakhir) : "Belum"],
    ["Dicipta", `${formatMasaMs(b.createdAt)}${b.dibuatOleh ? ` · ${b.dibuatOleh}` : ""}`],
  ];

  return (
    <>
      <Link href="/admin/maklum-balas" className="text-sm text-graphite hover:text-ink">
        ← Maklum Balas Sekolah
      </Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{b.tajuk || "(belum bertajuk)"}</h1>
          <p className="mt-1 text-sm text-graphite">
            {b.sektor} · {b.pegawai} · kod <span className="font-mono">{b.kodAwam}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={laluanIsi(b.kodAwam)} target="_blank" rel="noopener noreferrer" className="btn-outline-ink btn-sm">
            Lihat borang sekolah
          </a>
          <a href={`/admin/maklum-balas/${b.id}/eksport`} className="btn-outline-ink btn-sm">
            Eksport CSV
          </a>
          <a href={`/admin/maklum-balas/${b.id}/pembentangan`} className="btn-primary btn-sm">
            Mod Pembentangan
          </a>
        </div>
      </div>

      <dl className="card mt-6 grid gap-x-6 gap-y-3 p-6 text-sm sm:grid-cols-2">
        {ringkasan.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs uppercase tracking-wide text-graphite">{k}</dt>
            <dd className="mt-0.5 text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8">
        <AdminKawalanBorangMb
          id={b.id}
          kodAwam={b.kodAwam}
          digantung={b.digantung}
          baseUrl={baseUrl}
          pegawaiPilihan={pegawai}
          hariIni={hari}
          tarikhMaksMuktamad={tambahHari(hari, HARI_BUKA_MAKS)}
          nilai={{
            sektor: b.sektor,
            pegawai: b.pegawai,
            tujuan: b.tujuan,
            hadItem: b.hadItem,
            tarikhTutupMaks: b.tarikhTutupMaks,
            bolehGambar: b.bolehGambar,
          }}
        />
      </div>
    </>
  );
}
