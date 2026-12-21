"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FunnelSimple, MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import StatusLencana from "@/components/kunjung-bantu/StatusLencana";
import { STATUS_LABEL } from "@/lib/kunjung-bantu/instrumen";

export type StatusPapar = keyof typeof STATUS_LABEL;

export type BarisSekolah = {
  code: string;
  name: string;
  zone: string | null;
  status: StatusPapar;
  /** Maklumat tambahan selepas zon (cth. "8/12 Lengkap · dihantar 3/1/2027"). */
  meta?: string;
  href: string;
};

const URUTAN: StatusPapar[] = ["DIHANTAR", "PERLU_PEMBETULAN", "DISAHKAN", "DRAF", "BELUM"];
/** Susunan petak: aliran kerja dari belum diisi hingga disahkan. */
const PETAK: StatusPapar[] = ["BELUM", "DRAF", "DIHANTAR", "PERLU_PEMBETULAN", "DISAHKAN"];
const SUDAH_HANTAR: StatusPapar[] = ["DISAHKAN", "DIHANTAR", "PERLU_PEMBETULAN"];
const WARNA_BAR: Partial<Record<StatusPapar, string>> = {
  DISAHKAN: "bg-primary",
  DIHANTAR: "bg-graphite",
  PERLU_PEMBETULAN: "bg-bloom-deep",
};

/**
 * Senarai sekolah mengikut status (Kunjung Bantu DELIMa / PSS), disusun:
 * kemajuan + petak status (3×2 di telefon, tiada leret) → cari + tapis zon → senarai.
 * Tapisan berlaku serta-merta di klien (±100 sekolah) — URL dikemas kini tanpa muat semula,
 * jadi butang Kembali dari halaman sekolah mengekalkan tapisan.
 */
export default function SenaraiStatusSekolah({
  baris,
  zon,
  awal,
}: {
  baris: BarisSekolah[];
  zon: string[];
  awal: { status?: string; zon?: string; q?: string };
}) {
  const [status, setStatus] = useState<StatusPapar | null>(
    URUTAN.includes(awal.status as StatusPapar) ? (awal.status as StatusPapar) : null,
  );
  const [zonDipilih, setZonDipilih] = useState(awal.zon && zon.includes(awal.zon) ? awal.zon : "");
  const [q, setQ] = useState(awal.q ?? "");
  const [panelZon, setPanelZon] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Segerakkan URL (tanpa navigasi) supaya tapisan kekal apabila kembali.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const url = new URL(window.location.href);
      const set = (k: string, v: string) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k));
      set("status", status ?? "");
      set("zon", zonDipilih);
      set("q", q.trim());
      window.history.replaceState(window.history.state, "", url.toString());
    }, 250);
    return () => window.clearTimeout(t);
  }, [status, zonDipilih, q]);

  useEffect(() => {
    if (!panelZon) return;
    function tutup(e: MouseEvent | TouchEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setPanelZon(false);
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") setPanelZon(false);
    }
    document.addEventListener("mousedown", tutup);
    document.addEventListener("touchstart", tutup);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", tutup);
      document.removeEventListener("touchstart", tutup);
      document.removeEventListener("keydown", esc);
    };
  }, [panelZon]);

  const kiraan = useMemo(() => {
    const k = Object.fromEntries(URUTAN.map((s) => [s, 0])) as Record<StatusPapar, number>;
    for (const b of baris) k[b.status] += 1;
    return k;
  }, [baris]);

  const jumlah = baris.length;
  const hantar = SUDAH_HANTAR.reduce((n, s) => n + kiraan[s], 0);
  const peratus = jumlah ? Math.round((hantar / jumlah) * 100) : 0;

  const cari = q.trim().toLowerCase();
  const ditapis = baris
    .filter((b) => !status || b.status === status)
    .filter((b) => !zonDipilih || b.zone === zonDipilih)
    .filter((b) => !cari || `${b.code} ${b.name}`.toLowerCase().includes(cari))
    .sort((a, b) => URUTAN.indexOf(a.status) - URUTAN.indexOf(b.status) || a.code.localeCompare(b.code));

  function petak(kunci: StatusPapar | null, label: string, n: number) {
    const aktif = status === kunci;
    const sifar = n === 0 && !aktif;
    const titik = kunci ? WARNA_BAR[kunci] : undefined;
    return (
      <button
        key={kunci ?? "SEMUA"}
        type="button"
        onClick={() => setStatus(kunci === null || aktif ? null : kunci)}
        aria-pressed={aktif}
        className={`flex min-w-0 flex-col items-start justify-between gap-1 rounded-lg border px-2.5 py-2 text-left transition ${
          aktif ? "border-ink bg-ink text-white" : "border-fog bg-white hover:border-steel"
        }`}
      >
        <span className="flex w-full items-center justify-between gap-1">
          <span
            className={`text-xl font-semibold leading-none tabular-nums ${
              aktif ? "text-white" : sifar ? "text-steel" : "text-ink"
            }`}
          >
            {n}
          </span>
          {titik ? (
            <span className={`h-2 w-2 shrink-0 rounded-full ${titik} ${sifar ? "opacity-30" : ""}`} aria-hidden />
          ) : null}
        </span>
        <span
          className={`w-full break-words text-[11px] font-medium leading-tight sm:text-xs ${
            aktif ? "text-white/80" : sifar ? "text-steel" : "text-graphite"
          }`}
        >
          {label}
        </span>
      </button>
    );
  }

  return (
    <>
      {/* Kemajuan */}
      <section className="card mt-4 p-4" aria-label="Kemajuan penghantaran">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm text-graphite">
            <span className="text-2xl font-semibold tabular-nums text-ink">{hantar}</span>
            <span className="tabular-nums"> / {jumlah}</span> sekolah sudah hantar
          </p>
          <span className="text-sm font-medium tabular-nums text-graphite">{peratus}%</span>
        </div>
        <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-fog" aria-hidden>
          {SUDAH_HANTAR.map((s) =>
            kiraan[s] > 0 ? (
              <span key={s} className={WARNA_BAR[s]} style={{ width: `${(kiraan[s] / jumlah) * 100}%` }} />
            ) : null,
          )}
        </div>

        {/* Status — petak boleh ditekan untuk menapis (tiada leret) */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Tapis status">
          {petak(null, "Semua", jumlah)}
          {PETAK.map((s) => petak(s, STATUS_LABEL[s], kiraan[s]))}
        </div>
      </section>

      {/* Cari + tapis zon */}
      <div className="mt-3 flex gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Cari sekolah</span>
          <MagnifyingGlass
            className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-graphite"
            aria-hidden
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari kod / nama sekolah"
            className="input pl-11"
            enterKeyHint="search"
          />
        </label>
        <div className="relative" ref={panelRef}>
          <button
            type="button"
            onClick={() => setPanelZon((v) => !v)}
            aria-expanded={panelZon}
            aria-label={zonDipilih ? `Zon: ${zonDipilih}` : "Tapis zon"}
            title="Tapis zon"
            className={`relative inline-flex h-11 w-11 items-center justify-center rounded-md border transition ${
              zonDipilih ? "border-ink bg-ink text-white" : "border-steel bg-white text-ink hover:border-ink"
            }`}
          >
            <FunnelSimple className="h-5 w-5" weight={zonDipilih ? "fill" : "regular"} aria-hidden />
          </button>
          {panelZon ? (
            <div className="absolute right-0 top-12 z-20 w-56 overflow-hidden rounded-lg border border-fog bg-white py-1 shadow-modal">
              <p className="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-graphite">Zon</p>
              {["", ...zon].map((z) => {
                const aktif = z === zonDipilih;
                return (
                  <button
                    key={z || "semua"}
                    type="button"
                    onClick={() => {
                      setZonDipilih(z);
                      setPanelZon(false);
                    }}
                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-cloud ${
                      aktif ? "font-semibold text-ink" : "text-charcoal"
                    }`}
                  >
                    {z || "Semua zon"}
                    {aktif ? <span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden /> : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>

      {zonDipilih || status || cari ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-graphite">
          <span>
            {ditapis.length} sekolah
          </span>
          {zonDipilih ? (
            <button
              type="button"
              onClick={() => setZonDipilih("")}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-cloud px-2.5 text-xs font-medium text-ink hover:bg-fog"
            >
              {zonDipilih}
              <X className="h-3.5 w-3.5" weight="bold" aria-label="Buang tapisan zon" />
            </button>
          ) : null}
        </div>
      ) : null}

      <ul className="card mt-3 divide-y divide-fog overflow-hidden">
        {ditapis.length === 0 ? (
          <li className="p-5 text-sm text-graphite">Tiada sekolah sepadan.</li>
        ) : (
          ditapis.map((b) => (
            <li key={b.code}>
              <Link
                href={b.href}
                className="flex flex-col gap-2 px-5 py-3 transition hover:bg-cloud sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">
                    {b.code} — {b.name}
                  </span>
                  <span className="block text-xs text-graphite">
                    {b.zone || "—"}
                    {b.meta ? ` · ${b.meta}` : ""}
                  </span>
                </span>
                <span className="self-start sm:self-auto">
                  <StatusLencana status={b.status} />
                </span>
              </Link>
            </li>
          ))
        )}
      </ul>
    </>
  );
}
