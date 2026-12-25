"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import {
  bilanganBahanSeksyen,
  cariBahanPss,
  seksyenBagiSauh,
} from "@/lib/resources/cari-panduan-pss";
import {
  SEKSYEN_PANDUAN_PSS,
  sauhItemPss,
  type BahanPss,
  type JenisBahan,
} from "@/lib/resources/panduan-pss";

const WARNA_JENIS: Record<JenisBahan, string> = {
  PDF: "bg-red-50 text-red-800",
  Word: "bg-slate-100 text-slate-700",
  Dokumen: "bg-slate-100 text-slate-700",
  Helaian: "bg-emerald-50 text-emerald-800",
  Slaid: "bg-amber-50 text-amber-800",
  Video: "bg-violet-50 text-violet-800",
};

/**
 * Kad bahagian bertindak sebagai suis: satu bahagian dibuka pada satu masa, tertutup pada mulanya.
 * Sauh (#nilam, #item-1-2 daripada borang Kunjung Bantu PSS) membuka bahagian yang betul.
 */
export default function PanduanPssExplorer({ accent }: { accent: string }) {
  const [carian, setCarian] = useState("");
  const [buka, setBuka] = useState<string | null>(null);
  /** Sauh untuk ditatal selepas bahagiannya dipaparkan. Objek baharu setiap kali = tatal semula. */
  const [sasaran, setSasaran] = useState<{ sauh: string } | null>(null);

  const mencari = carian.trim().length > 0;
  const hasil = useMemo(() => cariBahanPss(carian), [carian]);

  useEffect(() => {
    const ikutSauh = () => {
      const sauh = window.location.hash.slice(1);
      const id = seksyenBagiSauh(sauh);
      if (!id) return;
      setCarian("");
      setBuka(id);
      setSasaran({ sauh });
    };
    ikutSauh();
    window.addEventListener("hashchange", ikutSauh);
    return () => window.removeEventListener("hashchange", ikutSauh);
  }, []);

  useEffect(() => {
    if (sasaran) document.getElementById(sasaran.sauh)?.scrollIntoView({ block: "start" });
  }, [sasaran]);

  function pilih(id: string) {
    const tutup = buka === id;
    setBuka(tutup ? null : id);
    setSasaran(tutup ? null : { sauh: id });
    window.history.replaceState(
      window.history.state,
      "",
      tutup ? window.location.pathname : `#${id}`,
    );
  }

  return (
    <>
      <div className="relative mt-5 max-w-xl">
        <label htmlFor="carian-panduan-pss" className="sr-only">
          Cari fail
        </label>
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-graphite"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
        <input
          id="carian-panduan-pss"
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          className="input pl-10 pr-12"
          value={carian}
          onChange={(e) => setCarian(e.target.value)}
          placeholder="Cari nama fail, cth. carta organisasi"
        />
        {mencari ? (
          <button
            type="button"
            onClick={() => setCarian("")}
            aria-label="Kosongkan carian"
            className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center text-xl text-graphite hover:text-ink"
          >
            ×
          </button>
        ) : null}
      </div>

      <p className="sr-only" role="status">
        {mencari ? `${hasil.length} fail sepadan` : ""}
      </p>

      {mencari ? (
        hasil.length > 0 ? (
          <section className="mt-5" aria-label="Hasil carian">
            <p className="text-sm text-graphite">{hasil.length} fail sepadan</p>
            <ul className="card mt-2 divide-y divide-fog overflow-hidden">
              {hasil.map((h) => (
                <BarisFail key={h.bahan.url} bahan={h.bahan} lokasi={`${h.seksyen} · ${h.kumpulan}`} />
              ))}
            </ul>
          </section>
        ) : (
          <div className="card mt-5 px-4 py-8 text-center">
            <p className="font-semibold text-ink">Tiada fail sepadan</p>
            <p className="mt-1 text-sm text-graphite">
              Cuba perkataan lain yang lebih pendek, atau kosongkan carian untuk pilih bahagian.
            </p>
          </div>
        )
      ) : null}

      <div className={mencari ? "hidden" : undefined}>
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
          {SEKSYEN_PANDUAN_PSS.map((s) => {
            const aktif = buka === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-expanded={aktif}
                aria-controls={s.id}
                onClick={() => pilih(s.id)}
                className="card flex min-w-0 flex-col items-start gap-2.5 p-3 text-left transition hover:shadow-modal sm:flex-row sm:items-center sm:p-4"
                style={aktif ? { borderColor: accent, boxShadow: `0 0 0 1px ${accent}` } : undefined}
              >
                <span
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                  style={
                    aktif
                      ? { backgroundColor: accent, color: "#fff" }
                      : { backgroundColor: `${accent}14`, color: accent }
                  }
                  aria-hidden
                >
                  <IkonBahagian id={s.id} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold leading-snug text-ink">{s.tajuk}</span>
                  <span className="mt-0.5 block text-xs text-graphite">{bilanganBahanSeksyen(s)} fail</span>
                </span>
              </button>
            );
          })}
        </div>

        {SEKSYEN_PANDUAN_PSS.map((s) => (
          <section key={s.id} id={s.id} hidden={buka !== s.id} className="scroll-mt-20 pt-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="min-w-0 text-xl font-semibold text-ink">{s.tajuk}</h2>
              <button
                type="button"
                onClick={() => pilih(s.id)}
                className="inline-flex h-11 shrink-0 items-center px-1 text-sm font-medium text-graphite underline-offset-2 hover:text-ink hover:underline"
              >
                Tutup
              </button>
            </div>
            {s.nota ? (
              <p className="max-w-3xl text-sm leading-relaxed text-graphite">{s.nota}</p>
            ) : null}
            <div className="mt-3 grid items-start gap-3 md:grid-cols-2">
              {s.kumpulan.map((k) => {
                const disasar = k.item?.some((i) => sauhItemPss(i) === sasaran?.sauh);
                return (
                  <div
                    key={k.tajuk}
                    className={cn("card relative overflow-clip", disasar && "border-ink ring-1 ring-ink")}
                  >
                    {/* Sauh setiap item instrumen — sasaran pautan daripada borang Kunjung Bantu PSS. */}
                    {k.item?.map((i) => (
                      <span key={i} id={sauhItemPss(i)} className="absolute top-0 scroll-mt-20" aria-hidden />
                    ))}
                    <div className="border-b border-fog bg-cloud px-4 py-2.5">
                      <h3 className="text-sm font-semibold text-ink">{k.tajuk}</h3>
                      {k.item ? (
                        <p className="mt-0.5 text-xs text-graphite">
                          Kunjung Bantu PSS: item {k.item.join(", ")}
                        </p>
                      ) : null}
                    </div>
                    <ul className="divide-y divide-fog">
                      {k.bahan.map((b) => (
                        <BarisFail key={b.url} bahan={b} />
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

function BarisFail({ bahan, lokasi }: { bahan: BahanPss; lokasi?: string }) {
  return (
    <li>
      <a
        href={bahan.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-11 items-center gap-3 px-4 py-2 hover:bg-cloud"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm leading-snug text-ink">{bahan.tajuk}</span>
          {lokasi ? (
            <span className="mt-0.5 block text-xs leading-snug text-graphite">{lokasi}</span>
          ) : null}
        </span>
        {bahan.tahun ? (
          <span className="shrink-0 text-xs tabular-nums text-graphite">{bahan.tahun}</span>
        ) : null}
        <span
          className={cn(
            "shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold",
            WARNA_JENIS[bahan.jenis],
          )}
        >
          {bahan.jenis}
        </span>
      </a>
    </li>
  );
}

function IkonBahagian({ id }: { id: string }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-6 w-6",
  };
  switch (id) {
    case "modul":
      return (
        <svg {...common}>
          <path d="M5 4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z" />
          <path d="M9 3v18M12 8h3M12 12h3" />
        </svg>
      );
    case "pekeliling":
      return (
        <svg {...common}>
          <path d="M4 10v4a1 1 0 0 0 1 1h2l7 4V5L7 9H5a1 1 0 0 0-1 1z" />
          <path d="M17 8.5a4 4 0 0 1 0 7" />
        </svg>
      );
    case "fail-pss":
      return (
        <svg {...common}>
          <path d="M3 7a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
          <path d="M8 13h8" />
        </svg>
      );
    case "nilam":
      return (
        <svg {...common}>
          <path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5z" />
          <path d="M12 6.5v13" />
        </svg>
      );
    case "literasi":
      return (
        <svg {...common}>
          <path d="M9 18h6M10 21h4" />
          <path d="M8.5 15a6 6 0 1 1 7 0c-.6.5-.8 1-.8 1.5H9.3c0-.5-.2-1-.8-1.5z" />
        </svg>
      );
    case "tv-pss":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="12" rx="2" />
          <path d="m10.5 8.5 4 2.5-4 2.5zM8 21h8" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M7 3h8l4 4v14H7z" />
          <path d="M15 3v4h4" />
        </svg>
      );
  }
}
