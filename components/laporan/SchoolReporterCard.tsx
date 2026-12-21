"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SchoolOption } from "@/lib/direktori/queries";
import { DPD_ZON_OPTIONS, normalizeZonCoe } from "@/lib/laporan/dpd-options";
import {
  PELAPOR_JAWATAN_MAX,
  PELAPOR_KATEGORI_INFO,
  PELAPOR_NAMA_MAX,
  directoryReporterName,
  isPelaporLengkap,
  pelaporKategoriOrder,
  type PelaporKategoriDirektori,
  type PelaporPilihan,
  type SchoolReporterMap,
} from "@/lib/laporan/pelapor";
import { ChoiceIndicator, FormSectionCard } from "./FormSectionCard";

/**
 * Seksyen pilihan sekolah (combobox boleh cari) + Zon CoE + identiti pelapor.
 * Borang terbuka kepada semua: pelapor memilih GPICT / GPM / GP DELIMa (nama
 * ditarik daripada Direktori Sekolah) atau Lain-lain (taip nama & jawatan).
 * `utama` ialah identiti lalai laporan (DPD → GPICT, PSS → GPM).
 */
export default function SchoolReporterCard({
  schools,
  reporters,
  utama,
  pelapor,
  onPelaporChange,
  schoolCode,
  onSchoolChange,
  zon,
  onZonChange,
  sectionTitle = "Sekolah & Pelapor",
  step = 1,
}: {
  schools: SchoolOption[];
  reporters: SchoolReporterMap;
  utama: PelaporKategoriDirektori;
  pelapor: PelaporPilihan;
  onPelaporChange: (next: PelaporPilihan) => void;
  schoolCode: string;
  onSchoolChange: (code: string) => void;
  zon: string;
  onZonChange: (zon: string) => void;
  sectionTitle?: string;
  step?: number;
}) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const selectedSchool = useMemo(
    () => schools.find((s) => s.code === schoolCode) ?? null,
    [schools, schoolCode],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return schools;
    return schools.filter((s) =>
      `${s.code} ${s.name} ${s.zone}`.toLowerCase().includes(q),
    );
  }, [query, schools]);

  const kategori = pelapor.kategori;
  const isLain = kategori === "LAIN";
  const kategoriShort = PELAPOR_KATEGORI_INFO[kategori].short;
  const reporterName = isLain ? "" : directoryReporterName(reporters, schoolCode, kategori);
  const kategoriOrder = useMemo(() => pelaporKategoriOrder(utama), [utama]);

  const zoneAuto = selectedSchool ? normalizeZonCoe(selectedSchool.zone) : "";
  const isKnownZone = (DPD_ZON_OPTIONS as readonly string[]).includes(zoneAuto);
  const complete = Boolean(
    schoolCode && zon && isPelaporLengkap(pelapor, reporters, schoolCode),
  );

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  function selectSchool(sc: SchoolOption) {
    onSchoolChange(sc.code);
    const auto = normalizeZonCoe(sc.zone);
    if ((DPD_ZON_OPTIONS as readonly string[]).includes(auto)) {
      onZonChange(auto);
    } else {
      onZonChange("");
    }
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  }

  function clearSchool() {
    onSchoolChange("");
    onZonChange("");
    setQuery("");
    setOpen(true);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(prev + 1, Math.max(0, filtered.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[activeIndex];
      if (target) selectSchool(target);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function handleRefreshReporter() {
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 700);
  }

  return (
    <FormSectionCard
      step={step}
      title={sectionTitle}
      description="Pilih sekolah dan identiti anda. Nama GPICT, GPM atau GP DELIMa diisi automatik daripada Direktori Sekolah; pilih Lain-lain untuk mengisi nama dan jawatan sendiri."
      complete={complete}
    >
      <input type="hidden" name="schoolCode" value={schoolCode} />
      <input type="hidden" name="kategoriPelapor" value={kategori} />

      <div ref={containerRef} className="relative">
        <label className="label" htmlFor="carian-sekolah">
          Sekolah <span className="whitespace-nowrap">*</span>
        </label>

        {selectedSchool && !open ? (
          <div className="flex min-h-[48px] items-center justify-between gap-3 rounded-lg border border-ink/80 bg-white px-3.5 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink sm:text-[15px]">
                {selectedSchool.name}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-graphite">
                {selectedSchool.code}
                {selectedSchool.zone ? ` · ${normalizeZonCoe(selectedSchool.zone)}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={clearSchool}
              className="shrink-0 rounded-md border border-fog bg-cloud/60 px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-steel hover:bg-cloud"
            >
              Tukar
            </button>
          </div>
        ) : (
          <div className="relative">
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-graphite"
              aria-hidden
            >
              <circle cx="9" cy="9" r="6" />
              <path d="M13.5 13.5L17 17" />
            </svg>
            <input
              ref={inputRef}
              id="carian-sekolah"
              role="combobox"
              aria-expanded={open}
              aria-controls="senarai-pilihan-sekolah"
              aria-autocomplete="list"
              autoComplete="off"
              className="input h-12 pl-10 pr-10"
              placeholder="Taip kod atau nama sekolah (cth. ABA1031)…"
              value={query}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onKeyDown={handleKeyDown}
            />
            {query ? (
              <button
                type="button"
                aria-label="Kosongkan carian"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-sm text-graphite hover:bg-cloud hover:text-ink"
              >
                ×
              </button>
            ) : selectedSchool ? (
              <button
                type="button"
                aria-label="Tutup senarai"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setOpen(false);
                }}
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-xs text-graphite hover:bg-cloud hover:text-ink"
              >
                ×
              </button>
            ) : null}
          </div>
        )}

        {open && (
          <ul
            id="senarai-pilihan-sekolah"
            role="listbox"
            className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-fog bg-white py-1 shadow-modal"
          >
            {filtered.length === 0 ? (
              <li className="px-4 py-4 text-center text-sm text-graphite">
                Tiada sekolah sepadan dengan carian &ldquo;{query}&rdquo;.
              </li>
            ) : (
              filtered.map((s, idx) => {
                const isSelected = s.code === schoolCode;
                const isHighlighted = idx === activeIndex;
                return (
                  <li
                    key={s.code}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectSchool(s);
                    }}
                    className={`flex min-h-[46px] cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition ${
                      isHighlighted ? "bg-cloud/80" : "bg-white hover:bg-cloud/50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{s.name}</p>
                      <p className="font-mono text-[11px] text-graphite">{s.code}</p>
                    </div>
                    {s.zone ? (
                      <span className="shrink-0 rounded bg-cloud px-2 py-0.5 text-[11px] font-medium text-graphite">
                        {normalizeZonCoe(s.zone)}
                      </span>
                    ) : null}
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>

      {selectedSchool ? (
        <>
          <fieldset className="mt-5">
            <legend className="label">
              Anda mengisi sebagai <span className="whitespace-nowrap">*</span>
            </legend>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
              {kategoriOrder.map((k) => {
                const active = kategori === k;
                const info = PELAPOR_KATEGORI_INFO[k];
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onPelaporChange({ ...pelapor, kategori: k })}
                    aria-pressed={active}
                    className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
                      active
                        ? "border-ink bg-cloud/65 text-ink ring-1 ring-ink"
                        : "border-fog bg-white text-ink hover:border-ink/40 hover:bg-cloud/25"
                    }`}
                  >
                    <ChoiceIndicator active={active} />
                    <span className="leading-snug">{info.short}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div
            className={`mt-4 rounded-xl border p-4 ${
              isLain || reporterName
                ? "border-fog bg-cloud/50"
                : "border-amber-300 bg-amber-50/70"
            }`}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-graphite">
                  Zon CoE
                </p>
                {isKnownZone ? (
                  <>
                    <p className="mt-1 text-sm font-semibold text-ink">{zon}</p>
                    <input type="hidden" name="zon" value={zon} />
                  </>
                ) : (
                  <select
                    id="zon"
                    name="zon"
                    className="input mt-1.5 h-10 bg-white text-sm"
                    required
                    value={zon}
                    onChange={(e) => onZonChange(e.target.value)}
                  >
                    <option value="" disabled>
                      — Pilih Zon CoE —
                    </option>
                    {DPD_ZON_OPTIONS.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {isLain ? null : (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-graphite">
                    Pelapor ({kategoriShort})
                  </p>
                  {reporterName ? (
                    <p className="mt-1 text-sm font-semibold text-ink">{reporterName}</p>
                  ) : (
                    <p className="mt-1 text-sm font-medium text-amber-900">
                      Belum direkodkan dalam Direktori
                    </p>
                  )}
                </div>
              )}
            </div>

            {isLain ? (
              <div className="mt-3.5 grid gap-3 border-t border-fog/80 pt-3.5 sm:grid-cols-2 sm:gap-4">
                <div>
                  <label className="label" htmlFor="namaPelaporLain">
                    Nama penuh <span className="whitespace-nowrap">*</span>
                  </label>
                  <input
                    id="namaPelaporLain"
                    name="namaPelaporLain"
                    className="input bg-white"
                    required
                    minLength={3}
                    maxLength={PELAPOR_NAMA_MAX}
                    autoComplete="name"
                    value={pelapor.namaLain}
                    onChange={(e) => onPelaporChange({ ...pelapor, namaLain: e.target.value })}
                    placeholder="cth. Nur Aisyah binti Ahmad"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="jawatanPelaporLain">
                    Jawatan <span className="whitespace-nowrap">*</span>
                  </label>
                  <input
                    id="jawatanPelaporLain"
                    name="jawatanPelaporLain"
                    className="input bg-white"
                    required
                    minLength={2}
                    maxLength={PELAPOR_JAWATAN_MAX}
                    autoComplete="organization-title"
                    value={pelapor.jawatanLain}
                    onChange={(e) =>
                      onPelaporChange({ ...pelapor, jawatanLain: e.target.value })
                    }
                    placeholder="cth. Guru Bahasa Melayu"
                  />
                </div>
              </div>
            ) : (
              <div
                className={`mt-3.5 flex flex-col gap-2.5 border-t pt-3 text-xs sm:flex-row sm:items-center sm:justify-between ${
                  reporterName
                    ? "border-fog/80 text-graphite"
                    : "border-amber-200 text-amber-950"
                }`}
              >
                <p className="leading-relaxed">
                  {reporterName
                    ? `Nama ${kategoriShort} sudah bertukar atau tidak tepat? Kemas kini di Direktori Sekolah.`
                    : `Nama ${kategoriShort} bagi sekolah ini belum direkodkan. Kemas kini Direktori Sekolah, atau pilih identiti lain.`}
                </p>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link
                    href="/direktori/kemaskini"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline-ink !h-8 !min-h-0 px-3 py-0 text-[11px]"
                  >
                    Kemas kini Direktori ↗
                  </Link>
                  <button
                    type="button"
                    onClick={handleRefreshReporter}
                    className="inline-flex h-8 items-center rounded px-2 text-xs font-medium text-ink underline-offset-2 hover:underline"
                    disabled={refreshing}
                  >
                    {refreshing ? "Menyemak…" : "Muat semula"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <p className="mt-2.5 text-xs text-graphite">
          {schools.length} sekolah tersedia dalam senarai PPD Manjung.
        </p>
      )}
    </FormSectionCard>
  );
}
