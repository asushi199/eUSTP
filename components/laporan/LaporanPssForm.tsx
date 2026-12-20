"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createLaporanPss } from "@/lib/actions/laporan";
import type { SchoolOption } from "@/lib/direktori/queries";
import { LAPORAN_MIN_PHOTOS } from "@/lib/laporan/photos";
import { PSS_DIMENSI_OPTIONS, computePssTempoh } from "@/lib/laporan/pss-options";
import type { SchoolReporterMap } from "@/lib/laporan/queries";
import PhotoInput, { type PickedPhoto } from "./PhotoInput";
import SchoolReporterCard from "./SchoolReporterCard";

export default function LaporanPssForm({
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
  const [dimensi, setDimensi] = useState<string>("");
  const [tarikhMula, setTarikhMula] = useState("");
  const [tarikhTamat, setTarikhTamat] = useState("");
  const [tempoh, setTempoh] = useState("");
  const [tempohManual, setTempohManual] = useState(false);

  const hasReporter = Boolean(schoolCode && reporters[schoolCode]?.gpm?.trim());

  function onStartDateChange(value: string) {
    setTarikhMula(value);
    const nextEnd = !tarikhTamat || tarikhTamat < value ? value : tarikhTamat;
    setTarikhTamat(nextEnd);
    if (!tempohManual) {
      setTempoh(computePssTempoh(value, nextEnd));
    }
  }

  function onEndDateChange(value: string) {
    setTarikhTamat(value);
    if (!tempohManual && tarikhMula) {
      setTempoh(computePssTempoh(tarikhMula, value));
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
        "Nama GPM bagi sekolah ini belum direkodkan. Sila kemas kini Direktori Sekolah terlebih dahulu.",
      );
      return;
    }
    if (!dimensi) {
      setError("Sila pilih dimensi PSS.");
      return;
    }
    if (photos.length < LAPORAN_MIN_PHOTOS) {
      setError("Sila muat naik sekurang-kurangnya 1 gambar program (format landskap).");
      return;
    }

    const formData = new FormData(e.currentTarget);
    formData.set("schoolCode", schoolCode);
    formData.set("zon", zon);
    formData.set("dimensi", dimensi);
    formData.set("tempoh", tempoh);
    formData.delete("photos");
    for (const p of photos) formData.append("photos", p.file);

    startTransition(async () => {
      const res = await createLaporanPss(formData);
      if (!res.ok || !res.id) {
        setError(res.error ?? "Gagal menghantar laporan.");
        return;
      }
      router.push(`/laporan-pss/berjaya/${res.id}`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <SchoolReporterCard
        schools={schools}
        reporters={reporters}
        role="GPM"
        schoolCode={schoolCode}
        onSchoolChange={setSchoolCode}
        zon={zon}
        onZonChange={setZon}
        sectionTitle="1. Sekolah & Pelapor (GPM)"
      />

      <section className="card p-5 sm:p-7">
        <h2 className="text-base font-semibold text-ink sm:text-lg">
          2. Maklumat Program
        </h2>
        <div className="mt-5 space-y-5">
          <fieldset>
            <legend className="label">Dimensi PSS *</legend>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {PSS_DIMENSI_OPTIONS.map((opt) => {
                const active = dimensi === opt.kod;
                return (
                  <button
                    key={opt.kod}
                    type="button"
                    onClick={() => setDimensi(opt.kod)}
                    aria-pressed={active}
                    className={`rounded-lg border px-3.5 py-3 text-left text-sm font-medium transition ${
                      active
                        ? "border-ink bg-ink text-white"
                        : "border-fog bg-white text-ink hover:border-ink/40"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <input type="hidden" name="dimensi" value={dimensi} />
          </fieldset>

          <div>
            <label className="label" htmlFor="namaProgram">
              Nama Program *
            </label>
            <input
              id="namaProgram"
              name="namaProgram"
              className="input"
              required
              maxLength={300}
              placeholder="cth. Program Jom Baca Bersama 10 Minit"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="tarikhMula">
                Tarikh Program Bermula *
              </label>
              <input
                id="tarikhMula"
                name="tarikhMula"
                type="date"
                className="input"
                required
                value={tarikhMula}
                onChange={(e) => onStartDateChange(e.target.value)}
              />
            </div>

            <div>
              <label className="label" htmlFor="tarikhTamat">
                Tarikh Program Tamat *
              </label>
              <input
                id="tarikhTamat"
                name="tarikhTamat"
                type="date"
                className="input"
                required
                min={tarikhMula || undefined}
                value={tarikhTamat}
                onChange={(e) => onEndDateChange(e.target.value)}
              />
            </div>

            <div>
              <label className="label" htmlFor="tempoh">
                Tempoh *
              </label>
              <input
                id="tempoh"
                name="tempoh"
                className="input"
                required
                maxLength={100}
                placeholder="cth. 1 hari"
                value={tempoh}
                onChange={(e) => {
                  setTempohManual(true);
                  setTempoh(e.target.value);
                }}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="text-base font-semibold text-ink sm:text-lg">
          3. Penyertaan
        </h2>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:max-w-md">
          <div>
            <label className="label" htmlFor="bilGuru">
              Bil. Pegawai / Guru Terlibat *
            </label>
            <input
              id="bilGuru"
              name="bilGuru"
              type="number"
              min={0}
              max={9999999}
              step={1}
              required
              defaultValue={0}
              className="input tabular-nums"
            />
          </div>
          <div>
            <label className="label" htmlFor="bilMurid">
              Bil. Murid Terlibat *
            </label>
            <input
              id="bilMurid"
              name="bilMurid"
              type="number"
              min={0}
              max={9999999}
              step={1}
              required
              defaultValue={0}
              className="input tabular-nums"
            />
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="text-base font-semibold text-ink sm:text-lg">
          4. Butiran Laporan OPR
        </h2>
        <div className="mt-5 space-y-4">
          <div>
            <label className="label" htmlFor="objektif">
              Objektif Program (secara ringkas) *
            </label>
            <textarea
              id="objektif"
              name="objektif"
              rows={3}
              required
              maxLength={5000}
              className="textarea"
            />
          </div>
          <div>
            <label className="label" htmlFor="ringkasan">
              Ringkasan Program (secara ringkas) *
            </label>
            <textarea
              id="ringkasan"
              name="ringkasan"
              rows={4}
              required
              maxLength={8000}
              className="textarea"
            />
          </div>
          <div>
            <label className="label" htmlFor="impak">
              Impak Aktiviti kepada Kemenjadian Murid (secara ringkas) *
            </label>
            <textarea
              id="impak"
              name="impak"
              rows={3}
              required
              maxLength={5000}
              className="textarea"
            />
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="text-base font-semibold text-ink sm:text-lg">
          5. Gambar Program (Landskap) *
        </h2>
        <p className="mt-1 text-xs text-graphite">
          Disimpan secara automatik ke Google Drive dan dimasukkan ke dalam laporan OPR PDF.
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
          Laporan OPR PDF boleh dimuat turun serta-merta selepas hantaran.
        </p>
        <button
          type="submit"
          className="btn-primary w-full sm:w-auto"
          disabled={pending || !schoolCode || !hasReporter}
        >
          {pending ? "Menghantar laporan…" : "Hantar Laporan PSS"}
        </button>
      </div>
    </form>
  );
}
