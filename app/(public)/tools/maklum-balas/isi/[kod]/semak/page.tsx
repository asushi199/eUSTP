import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import { withDbTimeout } from "@/lib/db";
import {
  ACCENT_MB,
  NAMA_ALAT_MB,
  STATUS_MB_LABEL,
  borangTerbuka,
  formatMasaMs,
  isStatusMb,
} from "@/lib/maklum-balas/enums";
import { getBorangAwamCached, getJawapanByReceipt, getSchoolByCode } from "@/lib/maklum-balas/queries";
import { pautanMuatSemula } from "@/lib/maklum-balas/ralat";
import { itemUntukSekolah } from "@/lib/maklum-balas/sasaran";
import { laluanIsi } from "@/lib/maklum-balas/url";

export const metadata: Metadata = {
  title: `Semak maklum balas — ${NAMA_ALAT_MB} — NEXa Manjung`,
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type SP = { sekolah?: string; tiket?: string };
type Props = { params: Promise<{ kod: string }>; searchParams: Promise<SP> };

async function muat(kod: string, sekolah: string, tiket: string) {
  const data = await getBorangAwamCached(kod);
  if (!data) return null;
  let rekod: Awaited<ReturnType<typeof getJawapanByReceipt>> = null;
  let school: Awaited<ReturnType<typeof getSchoolByCode>> = null;
  let error: string | null = null;
  if (sekolah && tiket) {
    school = await getSchoolByCode(sekolah);
    if (!school) error = "Kod sekolah tidak dijumpai.";
    else {
      rekod = await getJawapanByReceipt(data.borang.id, school.code, tiket);
      if (!rekod) error = "Nombor tiket tidak sepadan atau rekod tidak dijumpai.";
    }
  }
  return { ...data, rekod, school, error };
}

export default async function SemakMbPage({ params, searchParams }: Props) {
  const { kod: kodRaw } = await params;
  const kod = decodeURIComponent(kodRaw).trim().toUpperCase();
  const sp = await searchParams;
  const sekolah = (sp.sekolah ?? "").trim().toUpperCase();
  const tiket = (sp.tiket ?? "").trim().toUpperCase();
  const laluan = laluanIsi(kod);

  let data: Awaited<ReturnType<typeof muat>>;
  try {
    data = await withDbTimeout(muat(kod, sekolah, tiket));
  } catch {
    return (
      <PublicPageShell narrow>
        <PageHeader eyebrow="CoE Tools" title="Semak / kemaskini maklum balas" accent={ACCENT_MB} />
        <div className="card mt-8 p-6">
          <p className="font-semibold text-ink">Pangkalan data perlahan</p>
          <a href={pautanMuatSemula(`${laluan}/semak`, sp)} className="btn-outline-ink mt-4 inline-flex">
            Muat semula
          </a>
        </div>
      </PublicPageShell>
    );
  }
  if (!data) {
    return (
      <PublicPageShell narrow>
        <PageHeader eyebrow="CoE Tools" title="Semak / kemaskini maklum balas" accent={ACCENT_MB} />
        <p className="card mt-8 p-6 text-sm text-graphite">Borang tidak dijumpai.</p>
      </PublicPageShell>
    );
  }

  const { borang, items, rekod, school, error } = data;
  const terbuka = borangTerbuka(borang);
  const statusMengikutItem = new Map(rekod?.items.map((it) => [it.itemId, it.status]));
  const itemSekolah = school ? itemUntukSekolah(items, school) : [];

  return (
    <PublicPageShell narrow>
      <PageHeader
        eyebrow={`CoE Tools · ${NAMA_ALAT_MB}`}
        title="Semak / kemaskini maklum balas"
        accent={ACCENT_MB}
        description={`${borang.tajuk || "Borang maklum balas"} · ${borang.sektor}. Masukkan kod sekolah dan nombor tiket.`}
      />

      <form className="card mt-8 grid gap-4 p-6 sm:grid-cols-2" method="get">
        <div>
          <label className="label" htmlFor="sekolah">
            Kod sekolah
          </label>
          <input
            id="sekolah"
            name="sekolah"
            className="input uppercase"
            required
            defaultValue={sekolah}
            placeholder="Contoh: ABA1001"
          />
        </div>
        <div>
          <label className="label" htmlFor="tiket">
            Nombor tiket
          </label>
          <input id="tiket" name="tiket" className="input font-mono uppercase" required defaultValue={tiket} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="btn-ink">
            Semak
          </button>
        </div>
      </form>

      {error && <p className="mt-4 text-sm text-bloom-deep">{error}</p>}

      {rekod && school && (
        <div className="card mt-6 space-y-4 p-6">
          <div>
            <p className="font-semibold">
              {school.code} — {school.name}
            </p>
            <p className="mt-1 text-sm text-graphite">
              {rekod.namaPengisi} · {rekod.jawatanPengisi} · dihantar {formatMasaMs(rekod.tarikhHantar)}
            </p>
          </div>
          <ul className="divide-y divide-fog text-sm">
            {itemSekolah.map((p) => {
              const status = statusMengikutItem.get(p.id);
              return (
                <li key={p.id} className="flex items-baseline justify-between gap-4 py-2">
                  <span className="min-w-0">
                    <span className="font-medium">Perkara {p.bil}</span>{" "}
                    <span className="text-graphite">{p.perkara.length > 80 ? `${p.perkara.slice(0, 79)}…` : p.perkara}</span>
                  </span>
                  <span className="status-badge shrink-0">
                    {status && isStatusMb(status) ? STATUS_MB_LABEL[status] : "Belum diisi"}
                  </span>
                </li>
              );
            })}
          </ul>
          {terbuka ? (
            <Link
              href={`${laluan}?${new URLSearchParams({ sekolah, tiket, kemaskini: "1" }).toString()}`}
              className="btn-primary h-14 w-full text-base sm:w-auto sm:px-10"
            >
              Kemaskini maklum balas
            </Link>
          ) : (
            <p className="text-sm text-graphite">Borang ditutup — tidak boleh dikemas kini.</p>
          )}
        </div>
      )}

      <p className="mt-6 text-sm">
        <Link href={laluan} className="link-blue">
          ← Kembali ke borang
        </Link>
      </p>
    </PublicPageShell>
  );
}
