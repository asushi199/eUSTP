"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import FotoBuktiThumbsMb from "@/components/maklum-balas/FotoBuktiThumbsMb";
import { STATUS_MB, STATUS_MB_LABEL, isStatusMb, type StatusMb } from "@/lib/maklum-balas/enums";
import type { DataKeputusan } from "@/lib/maklum-balas/keputusan";
import { urusSorotanMb } from "@/lib/actions/maklum-balas-urus";
import { kiraStatus } from "@/lib/maklum-balas/ringkasan";
import { itemUntukSekolah } from "@/lib/maklum-balas/sasaran";
import { JENIS_SEKOLAH, labelJenisSekolah, type JenisSekolah } from "@/lib/sekolah/jenis-sekolah";
import { BarisTapis, PanelTapis, kelasCip } from "@/components/maklum-balas/ui";

type Props = {
  /** Token pautan urus (togol ★ Sorotan). */
  token: string;
  /** false = borang digantung (Sorotan tidak boleh diubah). */
  bolehSorot: boolean;
  /** Laluan halaman (tanpa query) — URL dikemas kini dengan replaceState. */
  laluan: string;
  data: DataKeputusan;
  itemId: string;
  status: StatusMb | "";
  jenis: JenisSekolah | "";
};

/**
 * "Mengikut perkara": semua jawapan sekolah bagi satu perkara. Data sudah dimuat, jadi bertukar
 * perkara / tapisan dibuat di pelayar (tiada navigasi pelayan).
 */
export default function PaparanItemMb({ token, bolehSorot, laluan, data, ...awal }: Props) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  /** Sorotan optimistik (id jawapan item -> nilai) sehingga data pelayan disegarkan. */
  const [sorotan, setSorotan] = useState<Record<string, boolean>>({});
  const [ralatSorot, setRalatSorot] = useState<string | null>(null);
  const [itemId, setItemId] = useState(awal.itemId);
  const [status, setStatus] = useState<StatusMb | "">(awal.status);
  const [jenis, setJenis] = useState<JenisSekolah | "">(awal.jenis);

  const aktif = data.items.filter((p) => p.aktif);
  const item = aktif.find((p) => p.id === itemId) ?? aktif[0];

  function tukar(patch: { p?: string; status?: StatusMb | ""; jenis?: JenisSekolah | "" }) {
    const p = patch.p ?? item?.id ?? "";
    const s = patch.status ?? status;
    const j = patch.jenis ?? jenis;
    setItemId(p);
    setStatus(s);
    setJenis(j);
    const q = new URLSearchParams({ tab: "keputusan", view: "perkara", p });
    if (s) q.set("status", s);
    if (j) q.set("jenis", j);
    window.history.replaceState(null, "", `${laluan}?${q.toString()}`);
  }

  if (!item) return <p className="card p-6 text-sm text-graphite">Belum ada perkara aktif.</p>;

  const sekolahMengikutKod = new Map(data.sekolah.map((s) => [s.code, s]));
  const jawapanMengikutId = new Map(data.jawapan.map((j) => [j.id, j]));
  const semua = data.jawapanItem
    .filter((it) => it.itemId === item.id)
    .map((it) => {
      const j = jawapanMengikutId.get(it.jawapanId)!;
      return { it, j, sekolah: sekolahMengikutKod.get(j.schoolCode) };
    })
    .filter((x) => x.sekolah)
    .sort((a, b) => a.j.schoolCode.localeCompare(b.j.schoolCode));
  const bilangan = kiraStatus(semua.map((x) => x.it));
  const dijangka = data.sekolah.filter((s) => itemUntukSekolah([item], s).length > 0).length;
  const disorot = (it: { id: string; dipilih: boolean }) => sorotan[it.id] ?? it.dipilih;
  // ★ Sorotan di atas; tanda sahaja (susunan pembentangan ikut mozek).
  const senarai = semua
    .filter((x) => (!status || x.it.status === status) && (!jenis || x.sekolah!.jenis === jenis))
    .sort((a, b) => Number(disorot(b.it)) - Number(disorot(a.it)));

  function togolSorotan(id: string, nilai: boolean) {
    setRalatSorot(null);
    setSorotan((m) => ({ ...m, [id]: nilai }));
    startTransition(async () => {
      const res = await urusSorotanMb(token, id, nilai).catch(() => ({ ok: false, error: undefined }));
      if (!res.ok) {
        setSorotan((m) => ({ ...m, [id]: !nilai }));
        setRalatSorot(res.error ?? "Gagal mengemas kini sorotan.");
        return;
      }
      router.refresh();
    });
  }
  const belumJawab = Math.max(dijangka - semua.length, 0);

  return (
    <div className="space-y-4">
      <PanelTapis>
        <BarisTapis label="Perkara">
          {aktif.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => tukar({ p: p.id })}
              className={`${kelasCip(p.id === item.id)} min-w-10 justify-center tabular-nums`}
              aria-pressed={p.id === item.id}
              title={p.perkara}
            >
              {p.bil}
            </button>
          ))}
        </BarisTapis>
        <BarisTapis label="Status">
          <button type="button" className={kelasCip(!status)} aria-pressed={!status} onClick={() => tukar({ status: "" })}>
            Semua <span className="tabular-nums opacity-70">{semua.length}</span>
          </button>
          {STATUS_MB.map((s) => (
            <button
              key={s}
              type="button"
              className={kelasCip(status === s)}
              aria-pressed={status === s}
              onClick={() => tukar({ status: s })}
            >
              {STATUS_MB_LABEL[s]} <span className="tabular-nums opacity-70">{bilangan[s]}</span>
            </button>
          ))}
        </BarisTapis>
        <BarisTapis label="Jenis sekolah">
          <button type="button" className={kelasCip(!jenis)} aria-pressed={!jenis} onClick={() => tukar({ jenis: "" })}>
            Semua
          </button>
          {JENIS_SEKOLAH.map((j) => (
            <button
              key={j}
              type="button"
              className={kelasCip(jenis === j)}
              aria-pressed={jenis === j}
              onClick={() => tukar({ jenis: j })}
            >
              {labelJenisSekolah(j)}
            </button>
          ))}
        </BarisTapis>
      </PanelTapis>

      <div className="card p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-graphite">Perkara {item.bil}</p>
        <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink">{item.perkara}</p>
        {item.tindakan ? (
          <p className="mt-2 text-sm text-graphite">
            <span className="font-medium text-charcoal">Tindakan:</span> {item.tindakan}
          </p>
        ) : null}
        <p className="mt-3 text-sm text-graphite">
          <span className="font-semibold tabular-nums text-ink">
            {semua.length} / {dijangka}
          </span>{" "}
          sekolah telah menjawab · {belumJawab} belum · {semua.filter((x) => disorot(x.it)).length} ★ Sorotan
        </p>
      </div>

      {ralatSorot ? <p className="text-sm text-bloom-deep">{ralatSorot}</p> : null}

      {senarai.length === 0 ? (
        <p className="card p-6 text-sm text-graphite">Tiada jawapan sepadan dengan tapisan.</p>
      ) : (
        <ul className="space-y-3">
          {senarai.map(({ it, j, sekolah }) => (
            <li key={it.id} className={`card p-5 ${disorot(it) ? "border-ink" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink">
                    {sekolah!.name}{" "}
                    <span className="font-mono text-xs font-normal text-graphite">
                      {sekolah!.code} · {labelJenisSekolah(sekolah!.jenis)} · {sekolah!.zone || "—"}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-graphite">
                    {j.namaPengisi} · {j.jawatanPengisi}
                  </p>
                </div>
                <span className="status-badge">{isStatusMb(it.status) ? STATUS_MB_LABEL[it.status] : it.status}</span>
              </div>
              {it.catatan ? (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink">{it.catatan}</p>
              ) : (
                <p className="mt-3 text-sm text-graphite">Tiada catatan.</p>
              )}
              {it.pautanBukti ? (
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
              <FotoBuktiThumbsMb foto={it.fotoBukti} className="mt-3" />
              {bolehSorot ? (
                <button
                  type="button"
                  className={`${kelasCip(disorot(it))} mt-4`}
                  aria-pressed={disorot(it)}
                  onClick={() => togolSorotan(it.id, !disorot(it))}
                  title="Tanda jawapan untuk dipaparkan / dibaca dalam Mod Pembentangan (kekunci S)"
                >
                  {disorot(it) ? "★ Sorotan" : "☆ Tanda Sorotan"}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
