import Link from "next/link";
import type { ReactNode } from "react";
import { BarisTapis, PanelTapis, kelasCip } from "@/components/maklum-balas/ui";
import {
  STATUS_MB,
  STATUS_MB_LABEL,
  STATUS_MB_SINGKAT,
  STATUS_MB_WARNA,
  formatMasaMs,
  isStatusMb,
  type StatusMb,
} from "@/lib/maklum-balas/enums";
import type { DataKeputusan } from "@/lib/maklum-balas/keputusan";
import { binaAnalisis, hitungKemajuan, kiraStatus } from "@/lib/maklum-balas/ringkasan";
import { itemUntukSekolah } from "@/lib/maklum-balas/sasaran";
import { JENIS_SEKOLAH, labelJenisSekolah, type JenisSekolah } from "@/lib/sekolah/jenis-sekolah";

/* ------------------------------- Analisis ------------------------------- */

export function TabelAnalisisMb({ data }: { data: DataKeputusan }) {
  const analisis = binaAnalisis({
    items: data.items,
    sekolah: data.sekolah,
    jawapan: data.jawapan,
    jawapanItem: data.jawapanItem,
  });
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold text-ink">Analisis mengikut perkara</h3>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b hairline text-xs uppercase tracking-wide text-graphite">
              <th className="w-16 px-4 py-3 font-semibold">Bil</th>
              <th className="px-4 py-3 font-semibold">Perkara</th>
              {STATUS_MB.map((s) => (
                <th key={s} className="px-3 py-3 text-right font-semibold">
                  {STATUS_MB_LABEL[s]}
                </th>
              ))}
              <th className="px-4 py-3 text-right font-semibold">Dihantar</th>
            </tr>
          </thead>
          <tbody>
            {analisis.baris.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-graphite">
                  Belum ada perkara aktif.
                </td>
              </tr>
            ) : (
              analisis.baris.map((b) => (
                <tr key={b.itemId} className="border-b hairline last:border-0">
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{b.bil}</td>
                  <td className="px-4 py-3">{b.perkaraRingkas}</td>
                  {STATUS_MB.map((s) => (
                    <td key={s} className="px-3 py-3 text-right tabular-nums">
                      {b.bilangan[s]}
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                    {b.dihantar} / {b.dijangka}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ------------------------------- Kemajuan ------------------------------- */

export function PaparanKemajuanMb({
  data,
  sekolahHref,
  analisis,
}: {
  data: DataKeputusan;
  sekolahHref: (kod: string) => string;
  /** Jadual analisis (dipapar selepas kad ringkasan). */
  analisis?: ReactNode;
}) {
  const aktif = data.items.filter((p) => p.aktif);
  const kemajuan = hitungKemajuan(data.sekolah, aktif, new Set(data.jawapan.map((j) => j.schoolCode)));
  const jumlahStatus = kiraStatus(data.jawapanItem);
  const peratus = kemajuan.dijangka > 0 ? Math.round((kemajuan.dihantar / kemajuan.dijangka) * 100) : 0;
  const sudahHantar = [...data.jawapan].sort((a, b) => b.tarikhHantar.localeCompare(a.tarikhHantar));
  const namaMengikutKod = new Map(data.sekolah.map((s) => [s.code, s.name]));

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <p className="text-sm text-graphite">Sekolah menghantar maklum balas</p>
        <p className="mt-1 text-3xl font-semibold tabular-nums text-ink">
          {kemajuan.dihantar}
          <span className="text-xl text-graphite"> / {kemajuan.dijangka}</span>
        </p>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-fog"
          role="progressbar"
          aria-valuenow={peratus}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Kemajuan penghantaran"
        >
          <div className="h-full bg-ink" style={{ width: `${peratus}%` }} />
        </div>
        <p className="mt-3 text-sm text-graphite">{kemajuan.belum.length} belum hantar</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {STATUS_MB.map((s) => (
            <li key={s} className="status-badge">
              {STATUS_MB_LABEL[s]}: {jumlahStatus[s]}
            </li>
          ))}
        </ul>
      </div>

      {analisis}

      <section>
        <h3 className="text-lg font-semibold text-ink">Belum menghantar (mengikut PKG)</h3>
        {kemajuan.belumMengikutZon.length === 0 ? (
          <p className="card mt-3 p-5 text-sm text-graphite">
            {kemajuan.dijangka === 0 ? "Tiada sekolah disasarkan." : "Semua sekolah telah menghantar."}
          </p>
        ) : (
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {kemajuan.belumMengikutZon.map((g) => (
              <div key={g.zon} className="card p-5">
                <p className="font-semibold text-ink">
                  {g.zon} <span className="text-graphite">({g.sekolah.length})</span>
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {g.sekolah.map((s) => (
                    <li key={s.code}>
                      <span className="font-mono text-xs text-graphite">{s.code}</span> {s.name}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h3 className="text-lg font-semibold text-ink">Sudah menghantar</h3>
        <div className="card mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b hairline text-xs uppercase tracking-wide text-graphite">
                <th className="px-4 py-3 font-semibold">Sekolah</th>
                <th className="px-4 py-3 font-semibold">Pengisi</th>
                <th className="px-4 py-3 font-semibold">Dihantar</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {sudahHantar.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-graphite">
                    Belum ada maklum balas.
                  </td>
                </tr>
              ) : (
                sudahHantar.map((j) => (
                  <tr key={j.id} className="border-b hairline last:border-0">
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-graphite">{j.schoolCode}</span>{" "}
                      {namaMengikutKod.get(j.schoolCode) ?? ""}
                    </td>
                    <td className="px-4 py-3">
                      {j.namaPengisi}
                      <span className="block text-xs text-graphite">{j.jawatanPengisi}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">{formatMasaMs(j.tarikhHantar)}</td>
                    <td className="px-4 py-3">
                      <Link href={sekolahHref(j.schoolCode)} className="text-sm text-ink underline hover:no-underline">
                        Buka
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------- Matriks -------------------------------- */

export function PaparanMatriksMb({
  data,
  status,
  jenis,
  tapisHref,
  sekolahHref,
}: {
  data: DataKeputusan;
  status: StatusMb | "";
  jenis: JenisSekolah | "";
  tapisHref: (patch: { status?: string; jenis?: string }) => string;
  sekolahHref: (kod: string) => string;
}) {
  const aktif = data.items.filter((p) => p.aktif);
  const jawapanMengikutKod = new Map(data.jawapan.map((j) => [j.schoolCode, j]));
  const itemMengikutKunci = new Map(data.jawapanItem.map((it) => [`${it.jawapanId}:${it.itemId}`, it]));
  const baris = data.sekolah
    .filter((s) => !jenis || s.jenis === jenis)
    .map((s) => ({ sekolah: s, terpakai: new Set(itemUntukSekolah(aktif, s).map((p) => p.id)) }))
    .filter((b) => b.terpakai.size > 0)
    .map((b) => {
      const j = jawapanMengikutKod.get(b.sekolah.code) ?? null;
      const sel = aktif.map((p) => {
        if (!b.terpakai.has(p.id)) return { jenis: "tidak-terpakai" as const };
        if (!j) return { jenis: "belum-hantar" as const };
        const it = itemMengikutKunci.get(`${j.id}:${p.id}`);
        return it ? { jenis: "jawab" as const, status: it.status } : { jenis: "belum-hantar" as const };
      });
      return { ...b, sel };
    })
    .filter((b) => !status || b.sel.some((c) => c.jenis === "jawab" && c.status === status));

  return (
    <div className="space-y-4">
      <PanelTapis
        kaki={
          <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-graphite">
            {STATUS_MB.map((s) => (
              <li key={s} className="flex items-center gap-1.5">
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-semibold ${STATUS_MB_WARNA[s]}`}
                >
                  {STATUS_MB_SINGKAT[s]}
                </span>
                {STATUS_MB_LABEL[s]}
              </li>
            ))}
            <li className="flex items-center gap-1.5">
              <span className="inline-flex h-5 w-5 items-center justify-center text-steel">·</span>belum hantar
            </li>
            <li className="flex items-center gap-1.5">
              <span className="inline-flex h-5 w-5 items-center justify-center text-steel">–</span>tidak terpakai
            </li>
          </ul>
        }
      >
        <BarisTapis label="Status">
          <Link href={tapisHref({ status: "" })} className={kelasCip(!status)}>
            Semua
          </Link>
          {STATUS_MB.map((s) => (
            <Link key={s} href={tapisHref({ status: s })} className={kelasCip(status === s)}>
              {STATUS_MB_LABEL[s]}
            </Link>
          ))}
        </BarisTapis>
        <BarisTapis label="Jenis sekolah">
          <Link href={tapisHref({ jenis: "" })} className={kelasCip(!jenis)}>
            Semua
          </Link>
          {JENIS_SEKOLAH.map((j) => (
            <Link key={j} href={tapisHref({ jenis: j })} className={kelasCip(jenis === j)}>
              {labelJenisSekolah(j)}
            </Link>
          ))}
        </BarisTapis>
      </PanelTapis>
      <div className="card overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b hairline text-xs text-graphite">
              <th className="sticky left-0 z-10 bg-white px-4 py-3 font-semibold">Sekolah</th>
              {aktif.map((p) => (
                <th key={p.id} className="px-2 py-3 text-center font-semibold" title={p.perkara} scope="col">
                  {p.bil}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {baris.length === 0 ? (
              <tr>
                <td colSpan={aktif.length + 1} className="px-4 py-8 text-center text-graphite">
                  Tiada sekolah sepadan dengan tapisan.
                </td>
              </tr>
            ) : (
              baris.map((b) => (
                <tr key={b.sekolah.code} className="border-b hairline last:border-0">
                  <td className="sticky left-0 z-10 whitespace-nowrap bg-white px-4 py-2">
                    <Link href={sekolahHref(b.sekolah.code)} className="hover:underline">
                      <span className="font-mono text-xs text-graphite">{b.sekolah.code}</span> {b.sekolah.name}
                    </Link>
                  </td>
                  {b.sel.map((c, i) => (
                    <td key={aktif[i]!.id} className="px-2 py-2 text-center">
                      {c.jenis === "jawab" && isStatusMb(c.status) ? (
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded text-xs font-semibold ${STATUS_MB_WARNA[c.status]}`}
                          title={STATUS_MB_LABEL[c.status]}
                        >
                          {STATUS_MB_SINGKAT[c.status]}
                        </span>
                      ) : c.jenis === "belum-hantar" ? (
                        <span className="text-steel" title="Belum hantar">
                          ·
                        </span>
                      ) : (
                        <span className="text-steel" title="Tidak terpakai">
                          –
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
