import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import PublicPageShell from "@/components/PublicPageShell";
import FotoBuktiThumbsMb from "@/components/maklum-balas/FotoBuktiThumbsMb";
import JanaTiketMb from "@/components/maklum-balas/urus/JanaTiketMb";
import { withDbTimeout } from "@/lib/db";
import {
  ACCENT_MB,
  NAMA_ALAT_MB,
  STATUS_MB_LABEL,
  formatMasaMs,
  isStatusMb,
} from "@/lib/maklum-balas/enums";
import {
  getBorangByToken,
  getJawapanBySchool,
  getSchoolByCode,
  listItem,
} from "@/lib/maklum-balas/queries";
import { itemUntukSekolah } from "@/lib/maklum-balas/sasaran";
import { laluanUrus } from "@/lib/maklum-balas/url";

export const metadata: Metadata = {
  title: `Jawapan sekolah — ${NAMA_ALAT_MB} — NEXa Manjung`,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string; kod: string }> };

async function muat(token: string, kod: string) {
  const borang = await getBorangByToken(token);
  if (!borang) return null;
  const school = await getSchoolByCode(kod);
  if (!school) return { borang, school: null, jawapan: null, items: [] };
  const jawapan = await getJawapanBySchool(borang.id, school.code);
  const items = itemUntukSekolah(await listItem(borang.id), school);
  return { borang, school, jawapan, items };
}

/** Jawapan penuh satu sekolah (baca sahaja) + jana semula tiket. */
export default async function UrusSekolahMbPage({ params }: Props) {
  const { token, kod: kodRaw } = await params;
  const kod = decodeURIComponent(kodRaw).trim().toUpperCase();
  const laluan = laluanUrus(token);

  let data: Awaited<ReturnType<typeof muat>>;
  try {
    data = await withDbTimeout(muat(token, kod));
  } catch {
    return (
      <PublicPageShell narrow>
        <p className="card p-6 text-sm text-graphite">Pangkalan data perlahan. Sila muat semula halaman ini.</p>
      </PublicPageShell>
    );
  }
  if (!data) {
    return (
      <PublicPageShell narrow>
        <p className="card p-6 text-sm text-graphite">Pautan urus tidak sah. Hubungi USTP PPD Manjung.</p>
      </PublicPageShell>
    );
  }
  const { borang, school, jawapan, items } = data;
  const jawapanMengikutItem = new Map(jawapan?.items.map((it) => [it.itemId, it]));

  return (
    <PublicPageShell>
      <PageHeader
        eyebrow={`CoE Tools · ${NAMA_ALAT_MB}`}
        title={school ? `${school.code} — ${school.name}` : kod}
        accent={ACCENT_MB}
        description={borang.tajuk || "Borang maklum balas"}
      />
      <p className="mt-4 text-sm">
        <Link href={`${laluan}?tab=keputusan`} className="text-graphite hover:text-ink">
          ← Keputusan
        </Link>
      </p>

      {!school ? (
        <p className="card mt-6 p-6 text-sm text-graphite">Kod sekolah tidak dijumpai.</p>
      ) : !jawapan ? (
        <p className="card mt-6 p-6 text-sm text-graphite">Sekolah ini belum menghantar maklum balas.</p>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-semibold text-ink">
                {jawapan.namaPengisi} · {jawapan.jawatanPengisi}
              </p>
              <p className="mt-1 text-sm text-graphite">
                Dihantar {formatMasaMs(jawapan.tarikhHantar)} · zon {school.zone || "—"}
              </p>
            </div>
            {!borang.digantung ? <JanaTiketMb token={token} schoolCode={school.code} /> : null}
          </div>
          <ol className="space-y-3">
            {items.map((p) => {
              const it = jawapanMengikutItem.get(p.id);
              return (
                <li key={p.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-graphite">
                        Perkara {p.bil}
                        {!p.aktif ? " · Tidak aktif" : ""}
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm text-ink">{p.perkara}</p>
                    </div>
                    <span className="status-badge">
                      {it ? (isStatusMb(it.status) ? STATUS_MB_LABEL[it.status] : it.status) : "Belum dijawab"}
                    </span>
                  </div>
                  {it?.catatan ? (
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink">{it.catatan}</p>
                  ) : null}
                  {it?.pautanBukti ? (
                    <p className="mt-2 text-sm">
                      <a
                        href={it.pautanBukti}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-ink underline hover:no-underline"
                      >
                        Pautan bukti
                      </a>
                    </p>
                  ) : null}
                  {it ? <FotoBuktiThumbsMb foto={it.fotoBukti} className="mt-3" /> : null}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </PublicPageShell>
  );
}
