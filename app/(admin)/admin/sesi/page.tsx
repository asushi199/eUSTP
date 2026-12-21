import Link from "next/link";
import ButangTamatSesi from "@/components/admin/sesi/ButangTamatSesi";
import {
  logKeluarPeranti,
  logKeluarPerantiLain,
  logKeluarSemuaPerantiStaf,
} from "@/lib/actions/sesi";
import { requireUser } from "@/lib/rbac";
import { LABEL_STATUS_SESI, namaPeranti, statusSesi } from "@/lib/sesi/peranti";
import { senaraiSesi, type BarisSesi } from "@/lib/sesi/sesi";

export const dynamic = "force-dynamic";

const masa = new Intl.DateTimeFormat("ms-MY", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kuala_Lumpur",
});

function BarisPeranti({
  s,
  semasa,
  tunjukNama = false,
}: {
  s: BarisSesi;
  semasa: boolean;
  tunjukNama?: boolean;
}) {
  const status = statusSesi(s);
  const peranti = namaPeranti(s.userAgent);
  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
          {tunjukNama ? `${s.nama} — ${peranti}` : peranti}
          {semasa ? (
            <span className="status-badge">
              <span className="status-dot bg-primary" />
              Peranti ini
            </span>
          ) : null}
        </p>
        <p className="mt-1 text-sm text-graphite">
          Log masuk {masa.format(s.logMasukPada)}
          {s.cara === "TELEGRAM" ? " melalui Telegram" : ""}
          {status === "AKTIF" ? ` · Aktif terakhir ${masa.format(s.aktifTerakhir)}` : ""}
        </p>
        <p className="mt-0.5 break-words text-xs text-graphite">
          {s.ip ? `IP ${s.ip}` : "IP tidak direkodkan"}
          {status === "AKTIF"
            ? ""
            : ` · ${LABEL_STATUS_SESI[status]}${s.tamatPada ? ` ${masa.format(s.tamatPada)}` : ""}`}
        </p>
      </div>
      {status === "AKTIF" && !semasa ? (
        <ButangTamatSesi
          tindakan={logKeluarPeranti.bind(null, s.id)}
          label="Log keluar"
          sahkan={`Log keluar ${peranti}${tunjukNama ? ` milik ${s.nama}` : ""}?`}
        />
      ) : null}
    </li>
  );
}

function Senarai({ children }: { children: React.ReactNode }) {
  return <ul className="card mt-3 divide-y divide-fog">{children}</ul>;
}

export default async function AdminSesiPage({
  searchParams,
}: {
  searchParams: Promise<{ papar?: string }>;
}) {
  const user = await requireUser();
  const isAdmin = user.peranan === "Admin";
  const semua = isAdmin && (await searchParams).papar === "semua";

  let sesi: BarisSesi[] | null = null;
  try {
    sesi = await senaraiSesi(semua ? undefined : Number(user.id));
  } catch (e) {
    console.error("[sesi] senarai gagal", e);
  }
  const aktif = (sesi ?? [])
    .filter((s) => statusSesi(s) === "AKTIF")
    .sort((a, b) => Number(b.id === user.sesiId) - Number(a.id === user.sesiId));
  const sejarah = (sesi ?? [])
    .filter((s) => statusSesi(s) !== "AKTIF")
    .sort((a, b) => b.logMasukPada.getTime() - a.logMasukPada.getTime())
    .slice(0, semua ? 50 : 20);

  const ikutStaf = new Map<number, BarisSesi[]>();
  if (semua) for (const s of aktif) ikutStaf.set(s.userId, [...(ikutStaf.get(s.userId) ?? []), s]);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Peranti &amp; Log Masuk</h1>
      <p className="mt-1 text-sm text-graphite">
        {semua
          ? "Peranti semua staf yang masih log masuk."
          : "Peranti yang masih log masuk dengan akaun anda."}{" "}
        Jenis peranti ialah anggaran; rekod disimpan 90 hari.
      </p>

      {isAdmin ? (
        <nav aria-label="Paparan" className="mt-4 flex gap-2">
          {[
            { href: "/admin/sesi", label: "Akaun saya", pilih: !semua },
            { href: "/admin/sesi?papar=semua", label: "Semua staf", pilih: semua },
          ].map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={t.pilih ? "page" : undefined}
              className={`${t.pilih ? "btn-ink" : "btn-outline-ink"} h-11 px-4 text-xs`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      ) : null}

      {sesi === null ? (
        <p role="alert" className="card mt-6 p-5 text-sm text-graphite">
          Senarai peranti tidak dapat dimuatkan sekarang. Sila muat semula halaman ini.
        </p>
      ) : (
        <>
          {semua ? (
            [...ikutStaf].map(([id, baris]) => (
              <section key={id} className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">
                    {baris[0]!.nama}{" "}
                    <span className="text-sm font-normal text-graphite">{baris.length} peranti</span>
                  </h2>
                  {baris.filter((s) => s.id !== user.sesiId).length > 1 ? (
                    <ButangTamatSesi
                      tindakan={logKeluarSemuaPerantiStaf.bind(null, id)}
                      label="Log keluar semua"
                      sahkan={`Log keluar semua peranti ${baris[0]!.nama}?`}
                    />
                  ) : null}
                </div>
                <Senarai>
                  {baris.map((s) => (
                    <BarisPeranti key={s.id} s={s} semasa={s.id === user.sesiId} />
                  ))}
                </Senarai>
              </section>
            ))
          ) : (
            <section className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Sedang log masuk</h2>
                {aktif.some((s) => s.id !== user.sesiId) ? (
                  <ButangTamatSesi
                    tindakan={logKeluarPerantiLain}
                    label="Log keluar semua peranti lain"
                    sahkan="Log keluar semua peranti lain? Peranti ini kekal log masuk."
                  />
                ) : null}
              </div>
              <Senarai>
                {aktif.map((s) => (
                  <BarisPeranti key={s.id} s={s} semasa={s.id === user.sesiId} />
                ))}
              </Senarai>
            </section>
          )}

          <p className="mt-4 text-sm text-graphite">
            Peranti yang tidak dikenali? Log keluarkan, kemudian{" "}
            <Link href="/tukar-kata-laluan" className="font-medium text-ink underline">
              tukar kata laluan
            </Link>{" "}
            — sesiapa yang tahu kata laluan lama masih boleh log masuk semula. Telegram yang
            disambungkan juga boleh log masuk semula sehingga sambungannya diputuskan.
          </p>

          {sejarah.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-lg font-semibold">Sejarah log masuk</h2>
              <Senarai>
                {sejarah.map((s) => (
                  <BarisPeranti key={s.id} s={s} semasa={false} tunjukNama={semua} />
                ))}
              </Senarai>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
