"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createLaporanPss } from "@/lib/actions/laporan";
import type { SchoolOption } from "@/lib/direktori/queries";
import { LAPORAN_MIN_PHOTOS } from "@/lib/laporan/photos";
import { PSS_DIMENSI_OPTIONS, computePssTempoh } from "@/lib/laporan/pss-options";
import {
  isPelaporLengkap,
  pelaporRalat,
  type PelaporPilihan,
  type SchoolReporterMap,
} from "@/lib/laporan/pelapor";
import {
  ChoiceIndicator,
  FormProgressBar,
  FormSectionCard,
} from "./FormSectionCard";
import { PssDimensiIcon } from "./LaporanIcons";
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
  const [pelapor, setPelapor] = useState<PelaporPilihan>({
    kategori: "GPM",
    namaLain: "",
    jawatanLain: "",
  });
  const [dimensi, setDimensi] = useState<string>("");
  const [namaProgram, setNamaProgram] = useState("");
  const [tarikhMula, setTarikhMula] = useState("");
  const [tarikhTamat, setTarikhTamat] = useState("");
  const [tempoh, setTempoh] = useState("");
  const [tempohManual, setTempohManual] = useState(false);
  const [objektif, setObjektif] = useState("");
  const [ringkasan, setRingkasan] = useState("");
  const [impak, setImpak] = useState("");

  const hasReporter = isPelaporLengkap(pelapor, reporters, schoolCode);
  const step1Done = Boolean(schoolCode && zon && hasReporter);
  const step2Done = Boolean(
    dimensi &&
      namaProgram.trim().length >= 3 &&
      tarikhMula &&
      tarikhTamat &&
      tempoh.trim(),
  );
  const step4Done = Boolean(objektif.trim() && ringkasan.trim() && impak.trim());
  const step5Done = photos.length >= LAPORAN_MIN_PHOTOS;
  const requiredDoneCount = [step1Done, step2Done, step4Done, step5Done].filter(Boolean).length;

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
    const ralatPelapor = pelaporRalat(pelapor, reporters, schoolCode);
    if (ralatPelapor) {
      setError(ralatPelapor);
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

  const submitHint = !schoolCode
    ? "Pilih sekolah di bahagian 1 untuk mengaktifkan penghantaran."
    : !hasReporter
      ? pelapor.kategori === "LAIN"
        ? "Isi nama penuh dan jawatan anda di bahagian 1."
        : "Kemas kini Direktori Sekolah dahulu, atau pilih identiti lain."
      : "Laporan OPR PDF boleh dimuat turun serta-merta selepas hantaran.";

  return (
    <form onSubmit={onSubmit} className="space-y-5 sm:space-y-6">
      <FormProgressBar
        completed={requiredDoneCount}
        total={4}
        label="bahagian wajib lengkap"
      />

      <SchoolReporterCard
        step={1}
        schools={schools}
        reporters={reporters}
        utama="GPM"
        pelapor={pelapor}
        onPelaporChange={setPelapor}
        schoolCode={schoolCode}
        onSchoolChange={setSchoolCode}
        zon={zon}
        onZonChange={setZon}
        sectionTitle="Sekolah & Pelapor"
      />

      <FormSectionCard
        step={2}
        title="Maklumat Program"
        description="Pilih dimensi PSS serta lengkapkan nama, tarikh dan tempoh program."
        complete={step2Done}
      >
        <div className="space-y-5">
          <fieldset>
            <legend className="label">
              Dimensi PSS <span className="whitespace-nowrap">*</span>
            </legend>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5">
              {PSS_DIMENSI_OPTIONS.map((opt) => {
                const active = dimensi === opt.kod;
                return (
                  <button
                    key={opt.kod}
                    type="button"
                    onClick={() => setDimensi(opt.kod)}
                    aria-pressed={active}
                    className={`flex min-h-[50px] items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition ${
                      active
                        ? "border-ink bg-cloud/65 text-ink ring-1 ring-ink"
                        : "border-fog bg-white text-ink hover:border-ink/40 hover:bg-cloud/25"
                    }`}
                  >
                    <ChoiceIndicator active={active} variant="check" />
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                        active
                          ? "border-ink/20 bg-white text-ink"
                          : "border-fog bg-cloud/70 text-charcoal"
                      }`}
                    >
                      <PssDimensiIcon kod={opt.kod} className="h-5 w-5" />
                    </span>
                    <span className="font-semibold leading-snug">{opt.label}</span>
                  </button>
                );
              })}
            </div>
            <input type="hidden" name="dimensi" value={dimensi} />
          </fieldset>

          <div>
            <label className="label" htmlFor="namaProgram">
              Nama Program <span className="whitespace-nowrap">*</span>
            </label>
            <input
              id="namaProgram"
              name="namaProgram"
              className="input"
              required
              maxLength={300}
              value={namaProgram}
              onChange={(e) => setNamaProgram(e.target.value)}
              placeholder="cth. Program Jom Baca Bersama 10 Minit"
            />
          </div>

          <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3 sm:gap-4">
            <div>
              <label className="label" htmlFor="tarikhMula">
                Tarikh <span className="whitespace-nowrap">Mula *</span>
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
                Tarikh <span className="whitespace-nowrap">Tamat *</span>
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

            <div className="col-span-2 sm:col-span-1">
              <label className="label" htmlFor="tempoh">
                Tempoh <span className="whitespace-nowrap">*</span>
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
          <p className="-mt-3 text-[11px] text-graphite">
            Tempoh dikira automatik daripada tarikh, dan boleh diubah jika perlu.
          </p>
        </div>
      </FormSectionCard>

      <FormSectionCard
        step={3}
        title="Penyertaan"
        description="Isi 0 jika kategori berkenaan tidak terlibat."
      >
        <div className="grid grid-cols-2 gap-3 sm:max-w-lg sm:gap-4">
          <div className="flex h-full flex-col justify-between rounded-xl border border-fog bg-white p-3.5 sm:p-4">
            <div className="mb-3">
              <label
                className="text-sm font-medium leading-snug text-charcoal"
                htmlFor="bilGuru"
              >
                Bil. Pegawai / <span className="whitespace-nowrap">Guru *</span>
              </label>
              <p className="mt-0.5 text-[11px] leading-snug text-graphite">
                Guru &amp; staf terlibat
              </p>
            </div>
            <input
              id="bilGuru"
              name="bilGuru"
              type="number"
              inputMode="numeric"
              min={0}
              max={9999999}
              step={1}
              required
              defaultValue={0}
              onFocus={(e) => e.currentTarget.select()}
              className="input mt-auto h-11 bg-white text-base font-medium tabular-nums"
            />
          </div>

          <div className="flex h-full flex-col justify-between rounded-xl border border-fog bg-white p-3.5 sm:p-4">
            <div className="mb-3">
              <label
                className="text-sm font-medium leading-snug text-charcoal"
                htmlFor="bilMurid"
              >
                Bil. <span className="whitespace-nowrap">Murid *</span>
              </label>
              <p className="mt-0.5 text-[11px] leading-snug text-graphite">
                Peserta murid terlibat
              </p>
            </div>
            <input
              id="bilMurid"
              name="bilMurid"
              type="number"
              inputMode="numeric"
              min={0}
              max={9999999}
              step={1}
              required
              defaultValue={0}
              onFocus={(e) => e.currentTarget.select()}
              className="input mt-auto h-11 bg-white text-base font-medium tabular-nums"
            />
          </div>
        </div>
      </FormSectionCard>

      <FormSectionCard
        step={4}
        title="Butiran Laporan OPR"
        description="Tulis secara ringkas, padat dan jelas untuk cetakan laporan OPR PDF."
        complete={step4Done}
      >
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="objektif">
              Objektif Program <span className="whitespace-nowrap">*</span>
            </label>
            <textarea
              id="objektif"
              name="objektif"
              rows={3}
              required
              maxLength={5000}
              value={objektif}
              onChange={(e) => setObjektif(e.target.value)}
              placeholder="Nyatakan matlamat utama yang ingin dicapai…"
              className="textarea"
            />
          </div>
          <div>
            <label className="label" htmlFor="ringkasan">
              Ringkasan Program <span className="whitespace-nowrap">*</span>
            </label>
            <textarea
              id="ringkasan"
              name="ringkasan"
              rows={4}
              required
              maxLength={8000}
              value={ringkasan}
              onChange={(e) => setRingkasan(e.target.value)}
              placeholder="Ceritakan perjalanan aktiviti secara ringkas…"
              className="textarea"
            />
          </div>
          <div>
            <label className="label" htmlFor="impak">
              Impak kepada Kemenjadian Murid <span className="whitespace-nowrap">*</span>
            </label>
            <textarea
              id="impak"
              name="impak"
              rows={3}
              required
              maxLength={5000}
              value={impak}
              onChange={(e) => setImpak(e.target.value)}
              placeholder="Nyatakan kesan atau pencapaian terhadap murid…"
              className="textarea"
            />
          </div>
        </div>
      </FormSectionCard>

      <FormSectionCard
        step={5}
        title="Gambar Program (Landskap)"
        description="Disimpan secara automatik ke Google Drive dan dimasukkan ke dalam laporan OPR PDF."
        complete={step5Done}
      >
        <PhotoInput photos={photos} onChange={setPhotos} disabled={pending} />
      </FormSectionCard>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-bloom-rose bg-bloom-rose/30 px-4 py-3 text-sm text-bloom-deep"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-fog bg-cloud/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <p className="text-xs leading-relaxed text-graphite">{submitHint}</p>
        <button
          type="submit"
          className="btn-primary w-full shrink-0 sm:w-auto"
          disabled={pending || !schoolCode || !hasReporter}
        >
          {pending ? "Menghantar laporan…" : "Hantar Laporan PSS"}
        </button>
      </div>
    </form>
  );
}
