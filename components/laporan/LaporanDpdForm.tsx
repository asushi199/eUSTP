"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createLaporanDpd } from "@/lib/actions/laporan";
import type { SchoolOption } from "@/lib/direktori/queries";
import {
  DPD_JENIS_PROGRAM_OPTIONS,
  DPD_LOKASI_OPTIONS,
  DPD_TERAS_TREE,
  getDpdTerasByKod,
} from "@/lib/laporan/dpd-options";
import { LAPORAN_MIN_PHOTOS } from "@/lib/laporan/photos";
import type { SchoolReporterMap } from "@/lib/laporan/queries";
import PhotoInput, { type PickedPhoto } from "./PhotoInput";
import SchoolReporterCard from "./SchoolReporterCard";

export default function LaporanDpdForm({
  schools,
  reporters,
}: {
  schools: SchoolOption[];
  reporters: SchoolReporterMap;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);

  const [schoolCode, setSchoolCode] = useState("");
  const [zon, setZon] = useState("");
  const [lokasiKategori, setLokasiKategori] = useState<string>("");
  const [terasKod, setTerasKod] = useState<string>("");
  const [strategiKod, setStrategiKod] = useState<string>("");
  const [inisiatifKod, setInisiatifKod] = useState<string>("");

  const activeTeras = useMemo(() => getDpdTerasByKod(terasKod), [terasKod]);
  const strategiOptions = useMemo(() => activeTeras?.strategi ?? [], [activeTeras]);
  const inisiatifOptions = useMemo(
    () => strategiOptions.find((s) => s.kod === strategiKod)?.inisiatif ?? [],
    [strategiOptions, strategiKod],
  );

  const hasReporter = Boolean(schoolCode && reporters[schoolCode]?.gpict?.trim());

  function onTerasChange(nextKod: string) {
    setTerasKod(nextKod);
    const teras = getDpdTerasByKod(nextKod);
    if (teras && teras.strategi.length === 1) {
      setStrategiKod(teras.strategi[0]!.kod);
    } else {
      setStrategiKod("");
    }
    setInisiatifKod("");
  }

  function onStrategiChange(nextKod: string) {
    setStrategiKod(nextKod);
    const st = strategiOptions.find((s) => s.kod === nextKod);
    if (st && st.inisiatif.length === 1) {
      setInisiatifKod(st.inisiatif[0]!.kod);
    } else {
      setInisiatifKod("");
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!schoolCode) {
      setError("Sila pilih sekolah.");
      return;
    }
    if (!hasReporter) {
      setError(
        "Nama GPICT bagi sekolah ini belum direkodkan. Sila kemas kini Direktori Sekolah terlebih dahulu.",
      );
      return;
    }
    if (photos.length < LAPORAN_MIN_PHOTOS) {
      setError("Sila muat naik sekurang-kurangnya 1 gambar program (format landskap).");
      return;
    }

    const formData = new FormData(e.currentTarget);
    formData.set("schoolCode", schoolCode);
    formData.set("zon", zon);
    formData.set("terasKod", terasKod);
    formData.set("strategiKod", strategiKod);
    formData.set("inisiatifKod", inisiatifKod);
    formData.delete("photos");
    for (const p of photos) formData.append("photos", p.file);

    startTransition(async () => {
      const res = await createLaporanDpd(formData);
      if (!res.ok || !res.id) {
        setError(res.error ?? "Gagal menghantar laporan.");
        return;
      }
      router.push(`/laporan-dpd/berjaya/${res.id}`);
    });
  }

  const countFields = [
    ["bilMurid", "Bil. Murid", "murid"],
    ["bilGuru", "Bil. Guru", "guru"],
    ["bilPentadbir", "Bil. Pentadbir", "pentadbir"],
    ["bilSwasta", "Bil. Warga Sektor Swasta", "swasta"],
  ] as const;

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <SchoolReporterCard
        schools={schools}
        reporters={reporters}
        role="GPICT"
        schoolCode={schoolCode}
        onSchoolChange={setSchoolCode}
        zon={zon}
        onZonChange={setZon}
        sectionTitle="1. Sekolah & Pelapor (GPICT)"
      />

      <section className="card p-5 sm:p-7">
        <h2 className="text-base font-semibold text-ink sm:text-lg">
          2. Maklumat Program
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="tarikh">
              Tarikh Program *
            </label>
            <input id="tarikh" name="tarikh" type="date" className="input" required />
          </div>

          <div className="sm:col-span-2">
            <label className="label" htmlFor="namaProgram">
              Nama Program *
            </label>
            <input
              id="namaProgram"
              name="namaProgram"
              className="input"
              required
              maxLength={300}
              placeholder="cth. Bengkel Kecerdasan Buatan (AI) untuk Murid"
            />
          </div>

          <div className="sm:col-span-2">
            <fieldset>
              <legend className="label">Tempat / Lokasi Program *</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {DPD_LOKASI_OPTIONS.map((opt) => {
                  const active = lokasiKategori === opt;
                  return (
                    <label
                      key={opt}
                      className={`inline-flex min-h-[40px] cursor-pointer items-center rounded-md border px-3.5 text-xs font-medium transition ${
                        active
                          ? "border-ink bg-ink text-white"
                          : "border-fog bg-white text-ink hover:border-ink/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="lokasiKategori"
                        value={opt}
                        required
                        checked={active}
                        onChange={() => setLokasiKategori(opt)}
                        className="sr-only"
                      />
                      {opt}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            {lokasiKategori === "LAIN-LAIN" && (
              <div className="mt-3 max-w-md">
                <label className="label" htmlFor="lokasiLain">
                  Nyatakan Lokasi *
                </label>
                <input
                  id="lokasiLain"
                  name="lokasiLain"
                  className="input"
                  required
                  maxLength={250}
                  placeholder="cth. Dewan Perbandaran Manjung"
                />
              </div>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="label" htmlFor="jenisProgram">
              Jenis Program *
            </label>
            <select
              id="jenisProgram"
              name="jenisProgram"
              className="input"
              required
              defaultValue=""
            >
              <option value="" disabled>
                — Pilih jenis program —
              </option>
              {DPD_JENIS_PROGRAM_OPTIONS.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="text-base font-semibold text-ink sm:text-lg">
          3. Teras Dasar Pendidikan Digital
        </h2>
        <p className="mt-1 text-xs text-graphite">
          Pilih Teras terlebih dahulu; senarai Strategi dan Inisiatif akan ditapis secara automatik.
        </p>

        <div className="mt-5 space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {DPD_TERAS_TREE.map((t) => {
              const active = terasKod === t.kod;
              return (
                <button
                  key={t.kod}
                  type="button"
                  onClick={() => onTerasChange(t.kod)}
                  aria-pressed={active}
                  className={`rounded-lg border p-3.5 text-left transition ${
                    active
                      ? "border-ink bg-ink text-white"
                      : "border-fog bg-white text-ink hover:border-ink/40"
                  }`}
                >
                  <span
                    className={`block text-[11px] font-semibold tracking-wide ${
                      active ? "text-white/80" : "text-graphite"
                    }`}
                  >
                    {t.shortLabel}
                  </span>
                  <span className="mt-1 block text-sm font-medium leading-snug">{t.tajuk}</span>
                </button>
              );
            })}
          </div>
          {/* Medan tersembunyi untuk pengesahan native HTML */}
          <input type="hidden" name="terasKod" value={terasKod} />

          <div className="grid gap-4 pt-1">
            <div>
              <label className="label" htmlFor="strategiKod">
                Strategi *
              </label>
              <select
                id="strategiKod"
                name="strategiKod"
                className="input"
                required
                value={strategiKod}
                disabled={!activeTeras}
                onChange={(e) => onStrategiChange(e.target.value)}
              >
                <option value="" disabled>
                  {activeTeras ? "— Pilih strategi —" : "Pilih Teras dahulu"}
                </option>
                {strategiOptions.map((s) => (
                  <option key={s.kod} value={s.kod}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="inisiatifKod">
                Inisiatif *
              </label>
              <select
                id="inisiatifKod"
                name="inisiatifKod"
                className="input"
                required
                value={inisiatifKod}
                disabled={!strategiKod}
                onChange={(e) => setInisiatifKod(e.target.value)}
              >
                <option value="" disabled>
                  {strategiKod ? "— Pilih inisiatif —" : "Pilih Strategi dahulu"}
                </option>
                {inisiatifOptions.map((i) => (
                  <option key={i.kod} value={i.kod}>
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="text-base font-semibold text-ink sm:text-lg">
          4. Bilangan Penglibatan
        </h2>
        <p className="mt-1 text-xs text-graphite">
          {activeTeras
            ? activeTeras.kpiKind === "inisiatif"
              ? `${activeTeras.shortLabel} dikira sebagai 1 inisiatif; rekod bilangan peserta yang hadir jika ada.`
              : `Untuk ${activeTeras.shortLabel}, KPI utama ialah ${activeTeras.kpiLabel}.`
            : "Isi 0 jika kategori berkenaan tidak terlibat."}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {countFields.map(([name, label, kind]) => {
            const highlighted = activeTeras?.kpiKind === kind;
            return (
              <div key={name}>
                <label className="label" htmlFor={name}>
                  {label} *
                  {highlighted && (
                    <span className="ml-1 text-[11px] font-normal text-primary">(KPI)</span>
                  )}
                </label>
                <input
                  id={name}
                  name={name}
                  type="number"
                  min={0}
                  max={9999999}
                  step={1}
                  required
                  defaultValue={0}
                  className={`input tabular-nums ${highlighted ? "border-ink" : ""}`}
                />
              </div>
            );
          })}
        </div>
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="text-base font-semibold text-ink sm:text-lg">
          5. Gambar Program (Landskap) *
        </h2>
        <p className="mt-1 text-xs text-graphite">
          Disimpan secara automatik ke Google Drive dan dimasukkan ke dalam laporan PDF.
        </p>
        <div className="mt-4">
          <PhotoInput photos={photos} onChange={setPhotos} disabled={pending} />
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-bloom-rose bg-bloom-rose/30 px-4 py-3 text-sm text-bloom-deep"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-graphite">
          Laporan terus direkodkan dan dikira dalam statistik tanpa perlu menunggu kelulusan.
        </p>
        <button
          type="submit"
          className="btn-primary w-full sm:w-auto"
          disabled={pending || !schoolCode || !hasReporter}
        >
          {pending ? "Menghantar laporan…" : "Hantar Laporan DPD"}
        </button>
      </div>
    </form>
  );
}
