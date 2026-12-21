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
import { DpdTerasIcon } from "./LaporanIcons";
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
  const [pelapor, setPelapor] = useState<PelaporPilihan>({
    kategori: "GPICT",
    namaLain: "",
    jawatanLain: "",
  });
  const [tarikh, setTarikh] = useState("");
  const [namaProgram, setNamaProgram] = useState("");
  const [jenisProgram, setJenisProgram] = useState("");
  const [lokasiKategori, setLokasiKategori] = useState<string>("");
  const [lokasiLain, setLokasiLain] = useState("");
  const [terasKod, setTerasKod] = useState<string>("");
  const [strategiKod, setStrategiKod] = useState<string>("");
  const [inisiatifKod, setInisiatifKod] = useState<string>("");

  const activeTeras = useMemo(() => getDpdTerasByKod(terasKod), [terasKod]);
  const strategiOptions = useMemo(() => activeTeras?.strategi ?? [], [activeTeras]);
  const inisiatifOptions = useMemo(
    () => strategiOptions.find((s) => s.kod === strategiKod)?.inisiatif ?? [],
    [strategiOptions, strategiKod],
  );

  const hasReporter = isPelaporLengkap(pelapor, reporters, schoolCode);
  const step1Done = Boolean(schoolCode && zon && hasReporter);
  const step2Done = Boolean(
    tarikh &&
      namaProgram.trim().length >= 3 &&
      jenisProgram &&
      lokasiKategori &&
      (lokasiKategori !== "LAIN-LAIN" || lokasiLain.trim().length > 0),
  );
  const step3Done = Boolean(terasKod && strategiKod && inisiatifKod);
  const step5Done = photos.length >= LAPORAN_MIN_PHOTOS;
  const requiredDoneCount = [step1Done, step2Done, step3Done, step5Done].filter(Boolean).length;

  function onTerasChange(nextKod: string) {
    setTerasKod(nextKod);
    const teras = getDpdTerasByKod(nextKod);
    if (teras && teras.strategi.length === 1) {
      const onlyStrategi = teras.strategi[0]!;
      setStrategiKod(onlyStrategi.kod);
      if (onlyStrategi.inisiatif.length === 1) {
        setInisiatifKod(onlyStrategi.inisiatif[0]!.kod);
      } else {
        setInisiatifKod("");
      }
    } else {
      setStrategiKod("");
      setInisiatifKod("");
    }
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
    const ralatPelapor = pelaporRalat(pelapor, reporters, schoolCode);
    if (ralatPelapor) {
      setError(ralatPelapor);
      return;
    }
    if (!terasKod) {
      setError("Sila pilih Teras Dasar Pendidikan Digital.");
      return;
    }
    if (!strategiKod || !inisiatifKod) {
      setError("Sila lengkapkan pilihan Strategi dan Inisiatif.");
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
    {
      name: "bilMurid",
      prefix: "Bil.",
      tail: "Murid",
      hint: "Peserta murid terlibat",
      kind: "murid",
    },
    {
      name: "bilGuru",
      prefix: "Bil.",
      tail: "Guru",
      hint: "Guru & pendidik terlibat",
      kind: "guru",
    },
    {
      name: "bilPentadbir",
      prefix: "Bil.",
      tail: "Pentadbir",
      hint: "Pengetua / GB / PK",
      kind: "pentadbir",
    },
    {
      name: "bilSwasta",
      prefix: "Bil. Warga Sektor",
      tail: "Swasta",
      hint: "Agensi luar / industri",
      kind: "swasta",
    },
  ] as const;

  const submitHint = !schoolCode
    ? "Pilih sekolah di bahagian 1 untuk mengaktifkan penghantaran."
    : !hasReporter
      ? pelapor.kategori === "LAIN"
        ? "Isi nama penuh dan jawatan anda di bahagian 1."
        : "Kemas kini Direktori Sekolah dahulu, atau pilih identiti lain."
      : "Laporan terus direkodkan dan dikira dalam statistik tanpa menunggu kelulusan.";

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
        utama="GPICT"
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
        description="Isi nama, tarikh, jenis dan lokasi pelaksanaan program."
        complete={step2Done}
      >
        <div className="space-y-5">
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
              placeholder="cth. Bengkel Kecerdasan Buatan (AI) untuk Murid"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="tarikh">
                Tarikh Program <span className="whitespace-nowrap">*</span>
              </label>
              <input
                id="tarikh"
                name="tarikh"
                type="date"
                className="input"
                required
                value={tarikh}
                onChange={(e) => setTarikh(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label" htmlFor="jenisProgram">
                Jenis Program <span className="whitespace-nowrap">*</span>
              </label>
              <select
                id="jenisProgram"
                name="jenisProgram"
                className="input"
                required
                value={jenisProgram}
                onChange={(e) => setJenisProgram(e.target.value)}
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

          <fieldset>
            <legend className="label">
              Tempat / Lokasi Program <span className="whitespace-nowrap">*</span>
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {DPD_LOKASI_OPTIONS.map((opt) => {
                const active = lokasiKategori === opt;
                return (
                  <label
                    key={opt}
                    className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-xs font-medium transition sm:text-[13px] ${
                      active
                        ? "border-ink bg-cloud/70 text-ink ring-1 ring-ink"
                        : "border-fog bg-white text-ink hover:border-ink/40 hover:bg-cloud/30"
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
                    <ChoiceIndicator active={active} variant="radio" />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>

            {lokasiKategori === "LAIN-LAIN" && (
              <div className="mt-3 rounded-xl border border-fog/80 bg-cloud/45 p-3.5 sm:max-w-md">
                <label className="label" htmlFor="lokasiLain">
                  Nyatakan Lokasi <span className="whitespace-nowrap">*</span>
                </label>
                <input
                  id="lokasiLain"
                  name="lokasiLain"
                  className="input bg-white"
                  required
                  maxLength={250}
                  value={lokasiLain}
                  onChange={(e) => setLokasiLain(e.target.value)}
                  placeholder="cth. Dewan Perbandaran Manjung"
                />
              </div>
            )}
          </fieldset>
        </div>
      </FormSectionCard>

      <FormSectionCard
        step={3}
        title="Teras Dasar Pendidikan Digital"
        description="Pilih Teras terlebih dahulu; senarai Strategi dan Inisiatif akan ditapis secara automatik."
        complete={step3Done}
      >
        <div className="space-y-4">
          {/* Telefon: senarai radio padat & mudah dibaca. Desktop: grid kad 2/3 lajur yang tenang. */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5 lg:grid-cols-3">
            {DPD_TERAS_TREE.map((t) => {
              const active = terasKod === t.kod;
              return (
                <button
                  key={t.kod}
                  type="button"
                  onClick={() => onTerasChange(t.kod)}
                  aria-pressed={active}
                  className={`flex min-h-[52px] items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition sm:min-h-[96px] sm:flex-col sm:items-stretch sm:justify-between sm:gap-2 sm:p-4 ${
                    active
                      ? "border-ink bg-cloud/65 ring-1 ring-ink"
                      : "border-fog bg-white hover:border-ink/40 hover:bg-cloud/25"
                  }`}
                >
                  <div className="flex w-full items-center gap-3 sm:items-start sm:justify-between">
                    <span className="shrink-0 sm:hidden">
                      <ChoiceIndicator active={active} variant="check" />
                    </span>
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                        active
                          ? "border-ink/20 bg-white text-ink"
                          : "border-fog bg-cloud/70 text-charcoal"
                      }`}
                    >
                      <DpdTerasIcon kod={t.kod} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1 sm:hidden">
                      <span className="block text-xs font-bold tracking-wide text-ink">
                        {t.shortLabel}
                      </span>
                      <span className="mt-0.5 block text-sm font-medium leading-snug text-ink">
                        {t.tajuk}
                      </span>
                    </div>
                    <span className="hidden shrink-0 sm:inline-flex">
                      <ChoiceIndicator active={active} variant="check" />
                    </span>
                  </div>
                  <div className="hidden sm:block">
                    <span
                      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold tracking-wide ${
                        active ? "bg-ink text-white" : "bg-cloud text-ink"
                      }`}
                    >
                      {t.shortLabel}
                    </span>
                    <span className="mt-1.5 block text-sm font-semibold leading-snug text-ink">
                      {t.tajuk}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          <input type="hidden" name="terasKod" value={terasKod} />

          <div className="rounded-xl border border-fog/80 bg-cloud/45 p-4 sm:p-5">
            <p className="text-xs font-medium text-graphite">
              {activeTeras ? (
                <>
                  Pilihan aktif:{" "}
                  <span className="font-semibold text-ink">{activeTeras.shortLabel}</span>
                  {" — "}lengkapkan Strategi dan Inisiatif di bawah.
                </>
              ) : (
                "Pilih salah satu Teras di atas untuk membuka senarai Strategi dan Inisiatif."
              )}
            </p>
            <div className="mt-3.5 grid gap-4">
              <div>
                <label className="label" htmlFor="strategiKod">
                  Strategi <span className="whitespace-nowrap">*</span>
                </label>
                <select
                  id="strategiKod"
                  name="strategiKod"
                  className="input bg-white disabled:bg-cloud/70 disabled:text-graphite"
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
                  Inisiatif <span className="whitespace-nowrap">*</span>
                </label>
                <select
                  id="inisiatifKod"
                  name="inisiatifKod"
                  className="input bg-white disabled:bg-cloud/70 disabled:text-graphite"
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
        </div>
      </FormSectionCard>

      <FormSectionCard
        step={4}
        title="Bilangan Penglibatan"
        description={
          activeTeras
            ? activeTeras.kpiKind === "inisiatif"
              ? `${activeTeras.shortLabel} dikira sebagai 1 inisiatif; rekod bilangan peserta yang hadir jika ada.`
              : `Untuk ${activeTeras.shortLabel}, KPI utama ialah ${activeTeras.kpiLabel}. Isi 0 jika kategori lain tidak terlibat.`
            : "Isi 0 jika kategori berkenaan tidak terlibat."
        }
      >
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {countFields.map(({ name, prefix, tail, hint, kind }) => {
            const highlighted = activeTeras?.kpiKind === kind;
            return (
              <div
                key={name}
                className={`flex h-full flex-col justify-between rounded-xl border p-3.5 transition sm:p-4 ${
                  highlighted
                    ? "border-ink/70 bg-cloud/50"
                    : "border-fog bg-white"
                }`}
              >
                <div className="mb-3">
                  <div className="flex items-start justify-between gap-2">
                    <label
                      className="text-sm font-medium leading-snug text-charcoal"
                      htmlFor={name}
                    >
                      {prefix}{" "}
                      <span className="whitespace-nowrap">{tail} *</span>
                    </label>
                    {highlighted && (
                      <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-primary">
                        KPI
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-graphite">{hint}</p>
                </div>
                <input
                  id={name}
                  name={name}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={9999999}
                  step={1}
                  required
                  defaultValue={0}
                  onFocus={(e) => e.currentTarget.select()}
                  className={`input mt-auto h-11 bg-white text-base font-medium tabular-nums ${
                    highlighted ? "border-ink" : ""
                  }`}
                />
              </div>
            );
          })}
        </div>
      </FormSectionCard>

      <FormSectionCard
        step={5}
        title="Gambar Program (Landskap)"
        description="Disimpan secara automatik ke Google Drive dan dimasukkan ke dalam laporan PDF."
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
          {pending ? "Menghantar laporan…" : "Hantar Laporan DPD"}
        </button>
      </div>
    </form>
  );
}
