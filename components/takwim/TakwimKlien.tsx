"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { hantarSemulaSentra, type HasilTakwim } from "@/lib/actions/takwim";
import { cn } from "@/lib/cn";
import {
  BULAN,
  FOKUS,
  agendaBulan,
  tapisTakwim,
  type AktivitiTakwim,
  type KodFokus,
} from "@/lib/takwim/takwim";
import AgendaTakwim from "./AgendaTakwim";
import BorangTakwim from "./BorangTakwim";
import ButiranTakwim from "./ButiranTakwim";
import CartaGantt from "./CartaGantt";
import DialogTakwim from "./DialogTakwim";

type Props = {
  tahun: number;
  tahunAda: number[];
  hariIni: string;
  senarai: AktivitiTakwim[];
  /** Sesi yang belum sampai ke Sentra (termasuk pemadaman). */
  tertunggak: number;
  sentraAktif: boolean;
  isAdmin: boolean;
};

type Mod = { jenis: "tambah" } | { jenis: "butiran"; id: number } | { jenis: "sunting"; id: number };

/** Ringkasan selepas simpan/padam/hantar semula: Sentra, bilik dan Tuan PPD. */
export function mesejSegerak(utama: string, r: Extract<HasilTakwim, { ok: true }>["segerak"]) {
  const baik = [utama];
  const amaran: string[] = [];
  if (r.dihantar > 0) baik.push("Sentra dikemas kini.");
  if (r.slotBilik > 0) baik.push(`${r.slotBilik} slot bilik ditempah.`);
  if (r.tertunggak > 0) amaran.push(`${r.tertunggak} tarikh masih menunggu dihantar ke Sentra.`);
  if (r.gagal.length > 0) amaran.push(`Belum masuk Sentra — ${r.gagal.join("; ")}`);
  if (r.tiadaAkaunPpd) amaran.push("Akaun Pegawai PPD belum ditetapkan di Sentra.");
  if (r.tindihPpd.length > 0) {
    amaran.push(`Bertindih masa dengan program Tuan PPD: ${[...new Set(r.tindihPpd)].slice(0, 3).join(", ")}.`);
  }
  return { baik: baik.join(" "), amaran: amaran.join(" ") };
}

export default function TakwimKlien({
  tahun,
  tahunAda,
  hariIni,
  senarai,
  tertunggak,
  sentraAktif,
  isAdmin,
}: Props) {
  const [paparan, setPaparan] = useState<"gantt" | "agenda">("gantt");
  const [bulan, setBulan] = useState(() =>
    hariIni.startsWith(`${tahun}-`) ? Number(hariIni.slice(5, 7)) : 1,
  );
  const [fokus, setFokus] = useState<KodFokus[]>([]);
  const [carian, setCarian] = useState("");
  const [ppdSahaja, setPpdSahaja] = useState(false);
  const [mod, setMod] = useState<Mod | null>(null);
  const [mesej, setMesej] = useState<{ baik: string; amaran: string } | null>(null);
  const [menghantar, mulaHantar] = useTransition();

  const ditapis = useMemo(
    () => tapisTakwim(senarai, { fokus, carian, ppdSahaja }),
    [senarai, fokus, carian, ppdSahaja],
  );
  const modCarian = carian.trim().length > 0;
  const bulanDipapar = useMemo(
    () =>
      (modCarian ? BULAN.map((_, i) => i + 1) : [bulan])
        .map((b) => ({ bulan: b, ...agendaBulan(ditapis, tahun, b) }))
        .filter((g) => !modCarian || g.minggu.length > 0),
    [ditapis, tahun, bulan, modCarian],
  );

  const dipilih = mod && "id" in mod ? senarai.find((a) => a.id === mod.id) : undefined;
  const pilih = (a: AktivitiTakwim) => {
    setMesej(null);
    setMod({ jenis: "butiran", id: a.id });
  };
  const siap = (utama: string, r: Extract<HasilTakwim, { ok: true }>["segerak"]) => {
    setMod(null);
    setMesej(mesejSegerak(utama, r));
  };

  function hantarSemula() {
    setMesej(null);
    mulaHantar(async () => {
      const r = await hantarSemulaSentra();
      setMesej(r.ok ? mesejSegerak("Penyegerakan selesai.", r.segerak) : { baik: "", amaran: r.error });
    });
  }

  const tahunPilihan = [...new Set([...tahunAda, Number(hariIni.slice(0, 4)), tahun])].sort((a, b) => a - b);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Takwim USTP {tahun}</h1>
          <p className="mt-1 text-sm text-graphite">
            {senarai.length} aktiviti · {senarai.filter((a) => a.perluPpd).length} perlu kehadiran Tuan PPD
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setMesej(null);
            setMod({ jenis: "tambah" });
          }}
        >
          Tambah aktiviti
        </button>
      </div>

      {mesej ? (
        <div className="card p-4 text-sm" role="status">
          {mesej.baik ? <p className="text-ink">{mesej.baik}</p> : null}
          {mesej.amaran ? <p className="mt-1 font-medium text-bloom-deep">{mesej.amaran}</p> : null}
        </div>
      ) : null}

      {tertunggak > 0 ? (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <p className="text-graphite">
            <span className="font-semibold text-ink">{tertunggak} tarikh belum masuk ke Sentra.</span>{" "}
            {sentraAktif
              ? "Buka aktiviti berkenaan untuk melihat sebabnya, atau hantar semula."
              : "Penyegerakan Sentra belum diaktifkan pada pelayan."}
          </p>
          {sentraAktif ? (
            <button type="button" className="btn-outline-ink btn-sm" onClick={hantarSemula} disabled={menghantar}>
              {menghantar ? "Menghantar…" : "Hantar semula"}
            </button>
          ) : null}
        </div>
      ) : null}

      <section className="card space-y-3 p-3 sm:p-4" aria-label="Penapis takwim">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-fog p-0.5" role="tablist" aria-label="Paparan">
            {(
              [
                ["gantt", "Carta Gantt"],
                ["agenda", "Agenda"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={paparan === k}
                onClick={() => setPaparan(k)}
                className={cn(
                  "h-10 rounded px-4 text-sm font-semibold",
                  paparan === k ? "bg-ink text-white" : "text-graphite hover:text-ink",
                )}
              >
                {l}
              </button>
            ))}
          </div>
          <nav className="flex flex-wrap gap-1" aria-label="Tahun">
            {tahunPilihan.map((t) => (
              <Link
                key={t}
                href={`/admin/takwim?tahun=${t}`}
                aria-current={t === tahun ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 items-center rounded-md border px-3 text-sm font-semibold tabular-nums",
                  t === tahun ? "border-ink text-ink" : "border-fog text-graphite hover:text-ink",
                )}
              >
                {t}
              </Link>
            ))}
          </nav>
          <input
            type="search"
            className="input min-w-[12rem] flex-1 basis-48"
            value={carian}
            onChange={(e) => setCarian(e.target.value)}
            placeholder={`Cari aktiviti ${tahun}…`}
            aria-label="Cari aktiviti"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Tapis fokus">
          {FOKUS.map((f) => {
            const on = fokus.includes(f.kod);
            return (
              <button
                key={f.kod}
                type="button"
                aria-pressed={on}
                onClick={() => setFokus((v) => (on ? v.filter((k) => k !== f.kod) : [...v, f.kod]))}
                className={cn(
                  "inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-full border px-3 py-1 text-left text-xs font-medium",
                  on ? "border-ink bg-ink text-white" : "border-fog bg-white text-charcoal hover:border-steel",
                )}
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: f.warna }} aria-hidden />
                {f.label}
              </button>
            );
          })}
          <label className="ml-1 inline-flex min-h-[2.25rem] cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={ppdSahaja} onChange={(e) => setPpdSahaja(e.target.checked)} />
            Perlu Tuan PPD sahaja
          </label>
        </div>
      </section>

      {senarai.length === 0 ? (
        <p className="card p-8 text-center text-sm text-graphite">Belum ada aktiviti bagi tahun {tahun}.</p>
      ) : ditapis.length === 0 ? (
        <p className="card p-8 text-center text-sm text-graphite">Tiada aktiviti sepadan dengan penapis.</p>
      ) : paparan === "gantt" ? (
        <CartaGantt tahun={tahun} senarai={ditapis} hariIni={hariIni} onPilih={pilih} />
      ) : (
        <AgendaTakwim
          tahun={tahun}
          bulan={bulan}
          onBulan={setBulan}
          modCarian={modCarian}
          kumpulan={bulanDipapar}
          onPilih={pilih}
        />
      )}

      {mod?.jenis === "tambah" ? (
        <DialogTakwim tajuk="Tambah aktiviti" onTutup={() => setMod(null)}>
          <BorangTakwim
            tahun={tahun}
            bulan={paparan === "agenda" ? bulan : undefined}
            isAdmin={isAdmin}
            onBatal={() => setMod(null)}
            onSiap={(r) => siap("Aktiviti ditambah.", r)}
          />
        </DialogTakwim>
      ) : null}
      {mod?.jenis === "butiran" && dipilih ? (
        <DialogTakwim tajuk={dipilih.aktiviti} onTutup={() => setMod(null)}>
          <ButiranTakwim
            aktiviti={dipilih}
            onSunting={() => setMod({ jenis: "sunting", id: dipilih.id })}
            onPadam={(r) => siap("Aktiviti dipadam.", r)}
          />
        </DialogTakwim>
      ) : null}
      {mod?.jenis === "sunting" && dipilih ? (
        <DialogTakwim tajuk="Sunting aktiviti" onTutup={() => setMod(null)}>
          <BorangTakwim
            tahun={tahun}
            asal={dipilih}
            isAdmin={isAdmin}
            onBatal={() => setMod({ jenis: "butiran", id: dipilih.id })}
            onSiap={(r) => siap("Perubahan disimpan.", r)}
          />
        </DialogTakwim>
      ) : null}
    </div>
  );
}
