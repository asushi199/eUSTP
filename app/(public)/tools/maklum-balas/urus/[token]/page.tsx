import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import {
  PaparanKemajuanMb,
  PaparanMatriksMb,
  TabelAnalisisMb,
} from "@/components/maklum-balas/keputusan/RingkasanKeputusanMb";
import PaparanItemMb from "@/components/maklum-balas/keputusan/PaparanItemMb";
import ImportPukalMb from "@/components/maklum-balas/urus/ImportPukalMb";
import KongsiBorangMb from "@/components/maklum-balas/urus/KongsiBorangMb";
import PerkaraUrusMb from "@/components/maklum-balas/urus/PerkaraUrusMb";
import TetapanBorangMb from "@/components/maklum-balas/urus/TetapanBorangMb";
import { Segmen, TabGaris } from "@/components/maklum-balas/ui";
import { withDbTimeout } from "@/lib/db";
import { listSchoolOptions } from "@/lib/direktori/queries";
import { qrDataUrl, resolveBaseUrl } from "@/lib/maklum-balas/base-url";
import {
  ACCENT_MB,
  NAMA_ALAT_MB,
  STATUS_BORANG_LABEL,
  borangTerbuka,
  formatMasaMs,
  formatTarikhMs,
  hariIniKl,
  isModBukti,
  isStatusMb,
  statusBorang,
  type StatusMb,
} from "@/lib/maklum-balas/enums";
import { muatDataKeputusan } from "@/lib/maklum-balas/keputusan";
import {
  bilanganJawapanMengikutItem,
  getBorangByToken,
  listItem,
  type BorangRow,
} from "@/lib/maklum-balas/queries";
import { pautanMuatSemula } from "@/lib/maklum-balas/ralat";
import { laluanIsi, laluanUrus } from "@/lib/maklum-balas/url";
import { JENIS_SEKOLAH, type JenisSekolah } from "@/lib/sekolah/jenis-sekolah";

export const metadata: Metadata = {
  title: `Urus borang — ${NAMA_ALAT_MB} — NEXa Manjung`,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

const TAB = [
  { value: "tetapan", label: "Tetapan" },
  { value: "perkara", label: "Perkara" },
  { value: "kongsi", label: "Buka & kongsi" },
  { value: "keputusan", label: "Keputusan" },
] as const;
type Tab = (typeof TAB)[number]["value"];

const PAPARAN = [
  { value: "kemajuan", label: "Kemajuan" },
  { value: "perkara", label: "Ikut perkara" },
  { value: "matriks", label: "Matriks" },
] as const;
type Paparan = (typeof PAPARAN)[number]["value"];

type SP = { tab?: string; view?: string; p?: string; status?: string; jenis?: string };
type Props = { params: Promise<{ token: string }>; searchParams: Promise<SP> };

async function muat(token: string, tab: Tab | null, paparan: Paparan) {
  const borang = await getBorangByToken(token);
  if (!borang) return null;
  const t: Tab = tab ?? (borang.pertamaDibuka ? "keputusan" : borang.tajuk ? "perkara" : "tetapan");
  const items = await listItem(borang.id);
  const bilJawapan = t === "perkara" || t === "kongsi" ? await bilanganJawapanMengikutItem(borang.id) : null;
  const sekolah = t === "perkara" ? await listSchoolOptions() : [];
  const keputusan =
    t === "keputusan" ? await muatDataKeputusan(borang.id, { denganTeks: paparan === "perkara" }) : null;
  return { borang, tab: t, items, bilJawapan, sekolah, keputusan };
}

function Pengepala({ borang }: { borang: BorangRow | null }) {
  return (
    <PageHeader
      eyebrow={`CoE Tools · ${NAMA_ALAT_MB}`}
      title={borang?.tajuk || "Urus borang maklum balas"}
      accent={ACCENT_MB}
      description={borang ? `${borang.sektor} · ${borang.pegawai}` : "Pautan urus sektor."}
    />
  );
}

export default async function UrusBorangMbPage({ params, searchParams }: Props) {
  const { token } = await params;
  const sp = await searchParams;
  const tabDiminta = TAB.some((t) => t.value === sp.tab) ? (sp.tab as Tab) : null;
  const paparan: Paparan = PAPARAN.some((v) => v.value === sp.view) ? (sp.view as Paparan) : "kemajuan";
  const status: StatusMb | "" = sp.status && isStatusMb(sp.status) ? sp.status : "";
  const jenis: JenisSekolah | "" =
    sp.jenis && (JENIS_SEKOLAH as readonly string[]).includes(sp.jenis) ? (sp.jenis as JenisSekolah) : "";
  const laluan = laluanUrus(token);

  let data: Awaited<ReturnType<typeof muat>>;
  try {
    data = await withDbTimeout(muat(token, tabDiminta, paparan), 10_000);
  } catch {
    return (
      <PublicPageShell>
        <Pengepala borang={null} />
        <div className="card mt-8 p-6">
          <p className="font-semibold text-ink">Pangkalan data perlahan</p>
          <p className="mt-1 text-sm text-graphite">Sila cuba sebentar lagi.</p>
          <a href={pautanMuatSemula(laluan, sp)} className="btn-outline-ink mt-4 inline-flex">
            Muat semula
          </a>
        </div>
      </PublicPageShell>
    );
  }

  if (!data) {
    return (
      <PublicPageShell narrow>
        <Pengepala borang={null} />
        <div className="card mt-8 p-6">
          <p className="font-semibold text-ink">Pautan urus tidak sah</p>
          <p className="mt-1 text-sm text-graphite">
            Pautan ini salah, sudah dijana semula, atau borang telah dipadam. Hubungi USTP PPD Manjung untuk
            pautan baharu.
          </p>
        </div>
      </PublicPageShell>
    );
  }

  const { borang, tab, items, bilJawapan, sekolah, keputusan } = data;
  const st = statusBorang(borang);
  const terbuka = borangTerbuka(borang);
  const bolehUbah = !borang.digantung;
  const hari = hariIniKl();
  const baseUrl = await resolveBaseUrl();
  const urlIsi = `${baseUrl}${laluanIsi(borang.kodAwam)}`;
  const adaJawapan = bilJawapan ? [...bilJawapan.values()].some((n) => n > 0) : false;
  const href = (q: Record<string, string>) => `${laluan}?${new URLSearchParams(q).toString()}`;
  const sekolahHref = (kod: string) => `${laluan}/sekolah/${encodeURIComponent(kod)}`;

  return (
    <PublicPageShell>
      <Pengepala borang={borang} />

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-graphite">
        <span className="status-badge">{STATUS_BORANG_LABEL[st]}</span>
        <span>
          Kod borang <span className="font-mono text-ink">{borang.kodAwam}</span>
        </span>
        <span>
          {items.length} / {borang.hadItem} perkara
        </span>
        <span>Had tutup {formatTarikhMs(borang.tarikhTutupMaks)}</span>
        {borang.tarikhTutup ? <span>Tutup {formatTarikhMs(borang.tarikhTutup)}</span> : null}
      </div>

      {borang.digantung ? (
        <div className="card mt-4 border-2 border-bloom-deep/40 p-5" role="status">
          <p className="font-semibold text-bloom-deep">Borang ini digantung oleh USTP</p>
          <p className="mt-1 text-sm text-charcoal">
            Sekolah tidak boleh menghantar dan tetapan tidak boleh diubah. Keputusan masih boleh dilihat dan dimuat
            turun. Hubungi USTP PPD Manjung untuk maklumat lanjut.
          </p>
        </div>
      ) : (
        <p className="mt-4 rounded-lg border hairline bg-cloud/60 px-4 py-3 text-sm text-charcoal">
          <span className="font-semibold text-ink">Pautan halaman ini rahsia.</span> Sesiapa yang memilikinya boleh
          mengurus borang dan melihat semua jawapan — jangan kongsi kepada sekolah. Untuk sekolah, guna pautan dalam
          tab &quot;Buka &amp; kongsi&quot;.
        </p>
      )}

      <div className="mt-8">
        <TabGaris
          label="Bahagian urus borang"
          item={TAB.map((t) => ({ href: href({ tab: t.value }), label: t.label, aktif: tab === t.value }))}
        />
      </div>

      <div className="mt-6">
        {tab === "tetapan" ? (
          <TetapanBorangMb
            token={token}
            hariIni={hari}
            tarikhTutupMaks={borang.tarikhTutupMaks}
            bolehGambar={borang.bolehGambar}
            bolehUbah={bolehUbah}
            awal={{
              tajuk: borang.tajuk,
              penerangan: borang.penerangan,
              pautanRujukan: borang.pautanRujukan,
              tarikhTutup: borang.tarikhTutup,
              catatanMin: borang.catatanMin,
              gaya5w1h: borang.gaya5w1h,
              modBukti: isModBukti(borang.modBukti) ? borang.modBukti : "PILIHAN",
            }}
          />
        ) : tab === "perkara" ? (
          <div className="space-y-6">
            {terbuka ? (
              <p className="rounded-lg border hairline bg-cloud/60 px-4 py-3 text-sm text-charcoal">
                Borang sedang dibuka. Perubahan pada perkara terus dilihat oleh sekolah — elak mengubah maksud perkara
                yang sudah dijawab.
              </p>
            ) : null}
            {bolehUbah ? (
              <ImportPukalMb
                token={token}
                bilSediaAda={items.length}
                hadItem={borang.hadItem}
                adaJawapan={adaJawapan}
                kodSekolah={sekolah.map((s) => s.code)}
              />
            ) : null}
            <PerkaraUrusMb
              token={token}
              hadItem={borang.hadItem}
              bolehUbah={bolehUbah}
              sekolah={sekolah.map((s) => ({ code: s.code, name: s.name }))}
              items={items.map((p) => ({
                id: p.id,
                bil: p.bil,
                perkara: p.perkara,
                tindakan: p.tindakan,
                panduan: p.panduan,
                sasaran: p.sasaran,
                sekolahKhusus: p.sekolahKhusus,
                aktif: p.aktif,
                bilJawapan: bilJawapan?.get(p.id) ?? 0,
              }))}
            />
          </div>
        ) : tab === "kongsi" ? (
          <KongsiBorangMb
            token={token}
            terbuka={terbuka}
            digantung={borang.digantung}
            urlIsi={urlIsi}
            qr={await qrDataUrl(urlIsi)}
            tajuk={borang.tajuk}
            sektor={borang.sektor}
            tarikhTutup={borang.tarikhTutup}
            syarat={[
              { label: "Tajuk diisi", ok: borang.tajuk.trim().length >= 3 },
              { label: "Sekurang-kurangnya satu perkara aktif", ok: items.some((p) => p.aktif) },
              {
                label: "Tarikh tutup ditetapkan (hari ini atau kemudian)",
                ok: Boolean(borang.tarikhTutup && borang.tarikhTutup >= hari),
              },
              { label: "Dalam tempoh had USTP", ok: borang.tarikhTutupMaks >= hari },
            ]}
          />
        ) : keputusan ? (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <Segmen
                label="Paparan keputusan"
                item={PAPARAN.map((v) => ({
                  href: href({ tab: "keputusan", view: v.value }),
                  label: v.label,
                  aktif: paparan === v.value,
                }))}
              />
              <div className="grid grid-cols-[auto_1fr] gap-2 sm:flex">
                <a href={`${laluan}/eksport`} className="btn-outline-ink btn-sm">
                  Eksport CSV
                </a>
                <a href={`${laluan}/pembentangan`} className="btn-primary btn-sm">
                  Mod Pembentangan
                </a>
              </div>
            </div>
            {!keputusan.items.some((p) => p.aktif) ? (
              <div className="card p-8 text-center">
                <p className="text-lg font-semibold text-ink">Belum ada perkara aktif</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-graphite">
                  Keputusan dipaparkan di sini selepas perkara ditambah dan borang dibuka kepada sekolah.
                </p>
                <Link href={href({ tab: "perkara" })} className="btn-outline-ink btn-sm mt-5 inline-flex">
                  Ke tab Perkara
                </Link>
              </div>
            ) : paparan === "kemajuan" ? (
              <div className="space-y-6">
                <PaparanKemajuanMb data={keputusan} sekolahHref={sekolahHref} analisis={<TabelAnalisisMb data={keputusan} />} />
              </div>
            ) : paparan === "matriks" ? (
              <PaparanMatriksMb
                data={keputusan}
                status={status}
                jenis={jenis}
                sekolahHref={sekolahHref}
                tapisHref={(patch) => {
                  const s = patch.status ?? status;
                  const j = patch.jenis ?? jenis;
                  return href({
                    tab: "keputusan",
                    view: "matriks",
                    ...(s ? { status: s } : {}),
                    ...(j ? { jenis: j } : {}),
                  });
                }}
              />
            ) : (
              <PaparanItemMb
                key={`${sp.p ?? ""}|${status}|${jenis}`}
                token={token}
                bolehSorot={!borang.digantung}
                laluan={laluan}
                data={keputusan}
                itemId={sp.p ?? ""}
                status={status}
                jenis={jenis}
              />
            )}
            {borang.urusTerakhir ? (
              <p className="text-xs text-graphite">Kemas kini terakhir oleh sektor: {formatMasaMs(borang.urusTerakhir)}</p>
            ) : null}
          </div>
        ) : null}
      </div>
    </PublicPageShell>
  );
}
