"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import PhoneInput from "@/components/PhoneInput";
import PhotoInput, { type PickedPhoto } from "@/components/laporan/PhotoInput";
import {
  hantarKunjungBantuPss,
  muatSekolahKunjungBantuPss,
  padamDrafKunjungBantuPss,
  simpanDrafKunjungBantuPss,
} from "@/lib/actions/kunjung-bantu-pss";
import { DOKUMEN_TVPSS } from "@/lib/kunjung-bantu-pss/dokumen-tvpss";
import {
  ITEM_PENGURUSAN,
  JAWAPAN_KOSONG,
  LABEL_TAHAP,
  MEDIA_TVPSS,
  TAHAP,
  bersihJawapanPss,
  formatNisbah,
  kiraNisbah,
  labelSesi,
  semakLengkapPss,
  type JawapanPss,
  type Semakan,
  type Tahap,
} from "@/lib/kunjung-bantu-pss/instrumen";
import { pautanPanduanItem } from "@/lib/resources/panduan-pss";
import { kenalJenisSekolah, peringkat } from "@/lib/sekolah/jenis-sekolah";

type SchoolOption = { code: string; name: string; zone: string };

type Props = {
  schools: SchoolOption[];
  /** Sesi yang dibuka oleh admin (atau sesi rekod dalam mod kemaskini). */
  sesi: string;
  /** Tarikh akhir sesi untuk paparan (peringatan sahaja), "" jika tiada. */
  tarikhAkhir: string;
  /** Mod kemaskini (nombor tiket sudah disahkan oleh halaman). */
  existing?: {
    schoolCode: string;
    sesi: string;
    receiptToken: string;
    namaGpm: string;
    gpmAdaTelefon: boolean;
    jawapan: JawapanPss;
    gambarUrl: string;
    semakan: Semakan;
  } | null;
};

function kunciDraf(kod: string, sesi: string, kemaskini: boolean) {
  return `kbpss-draf:${sesi}:${kemaskini ? "kemaskini:" : ""}${kod}`;
}

type DrafTempatan = { jawapan: JawapanPss; disimpan: string };

function bacaDraf(kunci: string): DrafTempatan | null {
  try {
    const raw = window.localStorage.getItem(kunci);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<DrafTempatan> | null;
    if (!d || typeof d !== "object" || !d.jawapan) return null;
    return { jawapan: bersihJawapanPss(d.jawapan), disimpan: String(d.disimpan ?? "") };
  } catch {
    return null;
  }
}

function tulisDraf(kunci: string, d: DrafTempatan) {
  try {
    window.localStorage.setItem(kunci, JSON.stringify(d));
  } catch {
    /* localStorage tidak tersedia */
  }
}

function masa(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleTimeString("ms-MY", { hour: "2-digit", minute: "2-digit" });
}

function buangDraf(kunci: string) {
  try {
    window.localStorage.removeItem(kunci);
  } catch {
    /* abai */
  }
}

function padanSekolah(s: SchoolOption, q: string) {
  const tokens = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hay = `${s.code} ${s.name} ${s.zone}`.toLowerCase();
  return tokens.every((t) => hay.includes(t));
}

function Seksyen({
  no,
  tajuk,
  hurai,
  children,
}: {
  no: string;
  tajuk: string;
  hurai?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-ink">
        <span className="mr-2 text-graphite">{no}.</span>
        {tajuk}
      </h2>
      {hurai ? <p className="mt-1 text-sm text-graphite">{hurai}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function PilihanButang<T extends string>({
  nilai,
  pilihan,
  onPilih,
  baiki,
}: {
  nilai: T | "";
  pilihan: readonly { v: T; label: string }[];
  onPilih: (v: T) => void;
  baiki?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {pilihan.map((p) => {
        const aktif = nilai === p.v;
        return (
          <button
            key={p.v}
            type="button"
            aria-pressed={aktif}
            onClick={() => onPilih(p.v)}
            className={`h-11 rounded border px-3.5 text-sm font-semibold transition ${
              aktif
                ? "border-ink bg-ink text-white"
                : `${baiki ? "border-bloom-deep" : "border-steel"} bg-white text-charcoal hover:border-ink`
            }`}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

const PILIHAN_TAHAP: { v: Tahap; label: string }[] = TAHAP.map((t) => ({ v: t, label: LABEL_TAHAP[t] }));
const PILIHAN_ADA: { v: "ADA" | "TIADA"; label: string }[] = [
  { v: "ADA", label: "Ada" },
  { v: "TIADA", label: "Tiada" },
];
const PILIHAN_YA: { v: "YA" | "TIDAK"; label: string }[] = [
  { v: "YA", label: "Ya" },
  { v: "TIDAK", label: "Tidak" },
];

const PILIHAN_PENYELARAS: { v: "GPM" | "LAIN"; label: string }[] = [
  { v: "GPM", label: "GPM" },
  { v: "LAIN", label: "Guru lain" },
];
const PILIHAN_KELAB: { v: "YA" | "TIDAK"; label: string }[] = [
  { v: "YA", label: "Ada" },
  { v: "TIDAK", label: "Tiada" },
];

export default function BorangKunjungBantuPss({ schools, sesi, tarikhAkhir, existing }: Props) {
  const router = useRouter();
  const kemaskini = Boolean(existing);
  const [query, setQuery] = useState("");
  const [schoolCode, setSchoolCode] = useState(existing?.schoolCode ?? "");
  const [namaGpm, setNamaGpm] = useState(existing?.namaGpm ?? "");
  const [gpmAdaTelefon, setGpmAdaTelefon] = useState(existing?.gpmAdaTelefon ?? false);
  const [sudahHantar, setSudahHantar] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [jawapan, setJawapan] = useState<JawapanPss>(existing?.jawapan ?? JAWAPAN_KOSONG);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [ralat, setRalat] = useState<string | null>(null);
  const [statusSimpan, setStatusSimpan] = useState<string | null>(null);
  const [drafDipulih, setDrafDipulih] = useState<string | null>(null);
  const [menghantar, startHantar] = useTransition();
  const ubah = useRef(false);
  const semakan = existing?.semakan ?? {};

  const senarai = useMemo(
    () => (query.trim() ? schools.filter((s) => padanSekolah(s, query)) : schools),
    [schools, query],
  );
  const dipilih = schools.find((s) => s.code === schoolCode) ?? null;
  const jenis = dipilih ? kenalJenisSekolah(dipilih.name, dipilih.code) : null;
  const nisbah = kiraNisbah(jawapan, jenis ? peringkat(jenis) : null);
  const sedia = Boolean(schoolCode && (kemaskini || (!memuat && !sudahHantar)));

  // Mod kemaskini: pulihkan suntingan belum dihantar daripada peranti ini.
  useEffect(() => {
    if (!existing) return;
    const d = bacaDraf(kunciDraf(existing.schoolCode, existing.sesi, true));
    if (d) {
      setJawapan(d.jawapan);
      setDrafDipulih(d.disimpan);
    }
  }, [existing]);

  // Auto-simpan 1.2 s selepas suntingan terakhir: peranti ini + pelayan (borang baharu sahaja;
  // mod kemaskini disimpan dalam peranti kerana rekod sudah dihantar).
  useEffect(() => {
    if (!sedia || !schoolCode || !ubah.current) return;
    const t = setTimeout(async () => {
      const now = new Date().toISOString();
      tulisDraf(kunciDraf(schoolCode, sesi, kemaskini), { jawapan, disimpan: now });
      if (kemaskini) {
        setStatusSimpan(`Draf disimpan dalam peranti ini ${masa(now)}`);
        return;
      }
      setStatusSimpan("Menyimpan…");
      const r = await simpanDrafKunjungBantuPss({ schoolCode, sesi, jawapan });
      setStatusSimpan(
        r.ok && r.disimpan
          ? `Draf disimpan ${masa(r.disimpan)}`
          : "Draf disimpan dalam peranti ini sahaja (pelayan tidak dapat dihubungi)",
      );
    }, 1200);
    return () => clearTimeout(t);
  }, [jawapan, schoolCode, sesi, sedia, kemaskini]);

  async function muat(kod: string, s: string) {
    setRalat(null);
    setSudahHantar(false);
    setNamaGpm("");
    setStatusSimpan(null);
    setDrafDipulih(null);
    ubah.current = false;
    if (!kod) return;
    setMemuat(true);
    const r = await muatSekolahKunjungBantuPss(kod, s);
    setMemuat(false);
    if (!r.ok) {
      setRalat("Gagal memuatkan maklumat sekolah. Sila cuba semula.");
      return;
    }
    setNamaGpm(r.namaGpm);
    setGpmAdaTelefon(r.gpmAdaTelefon);
    if (r.sudahHantar) {
      setSudahHantar(true);
      return;
    }
    // Pilih draf paling baharu: peranti ini atau pelayan (boleh diisi dari peranti lain).
    const tempatan = bacaDraf(kunciDraf(kod, s, false));
    const pelayan = r.draf;
    const pilih =
      tempatan && (!pelayan || tempatan.disimpan > pelayan.disimpan) ? tempatan : pelayan;
    const dipulih = pilih?.jawapan ?? JAWAPAN_KOSONG;
    // Draf pelayan tidak menyimpan nombor telefon — ambil daripada draf peranti ini jika ada.
    setJawapan({
      ...dipulih,
      telGuruTvpss:
        dipulih.telGuruTvpss ||
        (tempatan && tempatan.jawapan.penyelarasTvpss === dipulih.penyelarasTvpss
          ? tempatan.jawapan.telGuruTvpss
          : ""),
    });
    setDrafDipulih(pilih?.disimpan ?? null);
  }

  async function buangDrafIni() {
    if (!schoolCode || !window.confirm("Buang draf dan mula semula?")) return;
    buangDraf(kunciDraf(schoolCode, sesi, kemaskini));
    setStatusSimpan(null);
    setDrafDipulih(null);
    ubah.current = false;
    if (existing) {
      setJawapan(existing.jawapan);
      return;
    }
    await padamDrafKunjungBantuPss(schoolCode, sesi);
    setJawapan(JAWAPAN_KOSONG);
  }

  function pilihSekolah(kod: string) {
    setSchoolCode(kod);
    void muat(kod, sesi);
  }

  async function muatSemulaGpm() {
    if (!schoolCode) return;
    setMemuat(true);
    const r = await muatSekolahKunjungBantuPss(schoolCode, sesi);
    setMemuat(false);
    if (r.ok) {
      setNamaGpm(r.namaGpm);
      setGpmAdaTelefon(r.gpmAdaTelefon);
    }
  }

  function ubahJawapan(patch: Partial<JawapanPss>) {
    ubah.current = true;
    setRalat(null);
    setJawapan((j) => ({ ...j, ...patch }));
  }

  function hantar() {
    setRalat(null);
    if (!namaGpm) {
      setRalat("Nama GPM bagi sekolah ini belum direkodkan. Kemas kini Direktori Sekolah, kemudian tekan Muat semula.");
      return;
    }
    const salah = semakLengkapPss(
      jawapan,
      photos.length > 0 || Boolean(existing?.gambarUrl),
      gpmAdaTelefon,
    );
    if (salah) {
      setRalat(salah);
      return;
    }
    const fd = new FormData();
    fd.set("schoolCode", schoolCode);
    fd.set("sesi", sesi);
    if (existing) fd.set("receiptToken", existing.receiptToken);
    fd.set("data", JSON.stringify(jawapan));
    if (photos[0]) fd.set("gambar", photos[0].file);
    startHantar(async () => {
      const r = await hantarKunjungBantuPss(fd);
      if (!r.ok || !r.receiptToken) {
        setRalat(r.error ?? "Gagal menghantar. Sila cuba semula.");
        return;
      }
      buangDraf(kunciDraf(schoolCode, sesi, false));
      buangDraf(kunciDraf(schoolCode, sesi, true));
      router.push(
        `/laporan-kunjung-bantu-pss/berjaya?kod=${encodeURIComponent(r.schoolCode ?? schoolCode)}&sesi=${encodeURIComponent(r.sesi ?? sesi)}&resit=${encodeURIComponent(r.receiptToken)}${kemaskini ? "&kemaskini=1" : ""}`,
      );
    });
  }

  const baiki = (id: string) => semakan[id]?.status === "BAIKI";
  const catatanBaiki = (id: string) =>
    baiki(id) ? (
      <p className="mt-1 text-xs font-semibold text-bloom-deep">
        Perlu dibaiki{semakan[id]?.catatan ? `: ${semakan[id]?.catatan}` : ""}
      </p>
    ) : null;

  return (
    <div className="space-y-5">
      <Seksyen no="A" tajuk="Sekolah, sesi & pelapor">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="label">Sesi penilaian</p>
            <p className="input flex items-center bg-cloud/60">
              {labelSesi(sesi)}
            </p>
            {tarikhAkhir ? (
              <p className="mt-1 text-xs text-graphite">Tarikh akhir: {tarikhAkhir}</p>
            ) : null}
          </div>
          <div>
            <label className="label" htmlFor="pss-sekolah">
              Sekolah *
            </label>
            {kemaskini ? (
              <p className="input flex items-center bg-cloud/60">
                {dipilih ? `${dipilih.code} — ${dipilih.name}` : schoolCode}
              </p>
            ) : (
              <>
                <input
                  className="input mb-2"
                  placeholder="Cari kod atau nama sekolah…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Cari sekolah"
                />
                <select
                  id="pss-sekolah"
                  className="input"
                  value={schoolCode}
                  onChange={(e) => pilihSekolah(e.target.value)}
                >
                  <option value="">— Pilih sekolah ({senarai.length}) —</option>
                  {senarai.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>

        {schoolCode ? (
          <div
            className={`mt-4 rounded-xl border p-4 ${namaGpm ? "border-fog bg-cloud/50" : "border-amber-300 bg-amber-50/70"}`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-graphite">
              Pelapor (GPM)
            </p>
            <p className={`mt-1 text-sm font-semibold ${namaGpm ? "text-ink" : "text-amber-900"}`}>
              {memuat ? "Memuatkan…" : namaGpm || "Belum direkodkan dalam Direktori"}
            </p>
            <div className="mt-3 flex flex-col gap-2 border-t border-fog/80 pt-3 text-xs text-graphite sm:flex-row sm:items-center sm:justify-between">
              <p className="leading-relaxed">
                {namaGpm
                  ? "Nama GPM sudah bertukar atau tidak tepat? Kemas kini di Direktori Sekolah."
                  : "Sila rekodkan nama GPM sekolah ini di Direktori Sekolah dahulu sebelum menghantar."}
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
                  onClick={muatSemulaGpm}
                  disabled={memuat}
                  className="inline-flex h-8 items-center rounded px-2 text-xs font-medium text-ink underline-offset-2 hover:underline"
                >
                  {memuat ? "Menyemak…" : "Muat semula"}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {sudahHantar ? (
          <div className="mt-4 rounded-lg border-2 border-ink px-4 py-3 text-sm text-charcoal" role="status">
            <p className="font-semibold text-ink">Sekolah ini sudah menghantar bagi {labelSesi(sesi)}.</p>
            <p className="mt-1">
              Guna halaman{" "}
              <Link href="/laporan-kunjung-bantu-pss/semak" className="link-blue">
                Semak / Kemaskini
              </Link>{" "}
              dengan nombor tiket untuk mengemaskini atau mencetak.
            </p>
          </div>
        ) : null}
      </Seksyen>

      {sedia ? (
        <>
          <Seksyen
            no="1"
            tajuk="Pengurusan"
            hurai="Pilih Tiada, Tidak Lengkap atau Lengkap bagi setiap item. Bukti disemak semasa lawatan PPD."
          >
            <ul className="divide-y divide-fog">
              {ITEM_PENGURUSAN.map((it) => (
                <li
                  key={it.id}
                  className={`flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between ${baiki(it.id) ? "-mx-2 rounded bg-bloom-rose/30 px-2" : ""}`}
                >
                  <div className="min-w-0 text-[15px] text-ink">
                    <span className="mr-2 font-semibold text-graphite">{it.no}</span>
                    {it.item}
                    {pautanPanduanItem(it.id) ? (
                      <a
                        href={pautanPanduanItem(it.id)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Contoh & panduan item ${it.no}`}
                        className="mt-0.5 block w-fit text-xs text-graphite underline underline-offset-2 hover:text-ink"
                      >
                        Contoh & panduan {"↗\uFE0E"}
                      </a>
                    ) : null}
                    {catatanBaiki(it.id)}
                  </div>
                  <PilihanButang
                    nilai={jawapan.pengurusan[it.id] ?? ""}
                    pilihan={PILIHAN_TAHAP}
                    baiki={baiki(it.id)}
                    onPilih={(v) => ubahJawapan({ pengurusan: { ...jawapan.pengurusan, [it.id]: v } })}
                  />
                </li>
              ))}
            </ul>
          </Seksyen>

          <Seksyen no="2" tajuk="Sistem Automasi PSS">
            {catatanBaiki("2")}
            <PilihanButang
              nilai={jawapan.sistemAutomasi}
              pilihan={PILIHAN_ADA}
              baiki={baiki("2")}
              onPilih={(v) => ubahJawapan({ sistemAutomasi: v })}
            />
            {jawapan.sistemAutomasi === "ADA" ? (
              <div className="mt-3">
                <label className="label" htmlFor="pss-sistem">
                  Nama sistem automasi *
                </label>
                <input
                  id="pss-sistem"
                  className="input"
                  maxLength={200}
                  value={jawapan.namaSistem}
                  onChange={(e) => ubahJawapan({ namaSistem: e.target.value })}
                  placeholder="cth. SLiMS"
                />
              </div>
            ) : null}
          </Seksyen>

          <Seksyen no="3" tajuk="Maklumat bahan bacaan">
            {catatanBaiki("3")}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="pss-buku">
                  Bilangan buku PSS *
                </label>
                <input
                  id="pss-buku"
                  className="input"
                  inputMode="numeric"
                  maxLength={12}
                  value={jawapan.bilBuku}
                  onChange={(e) => ubahJawapan({ bilBuku: e.target.value })}
                  placeholder="cth. 5000"
                />
              </div>
              <div>
                <label className="label" htmlFor="pss-enrolmen">
                  Enrolmen murid semasa *
                </label>
                <input
                  id="pss-enrolmen"
                  className="input"
                  inputMode="numeric"
                  maxLength={12}
                  value={jawapan.enrolmen}
                  onChange={(e) => ubahJawapan({ enrolmen: e.target.value })}
                  placeholder="cth. 350"
                />
              </div>
            </div>
            <p className="mt-3 text-sm text-charcoal">
              Nisbah koleksi buku (murid : buku):{" "}
              {nisbah ? (
                <b className={nisbah.patuh ? "text-ink" : "text-bloom-deep"}>
                  {formatNisbah(nisbah)} · {nisbah.patuh ? "Mematuhi" : "Belum mematuhi"} sasaran 1 :{" "}
                  {nisbah.sasaran}
                </b>
              ) : (
                <span className="text-graphite">dikira automatik selepas bilangan buku dan enrolmen diisi.</span>
              )}
            </p>
            <div className="mt-4">
              <p className="label">Status penerimaan bahan bacaan tambahan *</p>
              <PilihanButang
                nilai={jawapan.bahanTambahan}
                pilihan={PILIHAN_YA}
                onPilih={(v) => ubahJawapan({ bahanTambahan: v })}
              />
              {jawapan.bahanTambahan === "YA" ? (
                <div className="mt-3 max-w-[12rem]">
                  <label className="label" htmlFor="pss-tahun-bahan">
                    Tahun penerimaan *
                  </label>
                  <input
                    id="pss-tahun-bahan"
                    className="input"
                    inputMode="numeric"
                    maxLength={4}
                    value={jawapan.tahunBahanTambahan}
                    onChange={(e) => ubahJawapan({ tahunBahanTambahan: e.target.value })}
                    placeholder="cth. 2026"
                  />
                </div>
              ) : null}
            </div>
          </Seksyen>

          <Seksyen no="4" tajuk="TVPSS">
            {catatanBaiki("4")}
            <p className="label">Penyelaras TVPSS *</p>
            <PilihanButang
              nilai={jawapan.penyelarasTvpss}
              pilihan={PILIHAN_PENYELARAS}
              baiki={baiki("4")}
              onPilih={(v) => {
                if (v === jawapan.penyelarasTvpss) return;
                // Rekod lama ("" → Guru lain) mengekalkan nama yang sudah diisi; pertukaran lain dikosongkan.
                const kekal = jawapan.penyelarasTvpss === "" && v === "LAIN";
                ubahJawapan({
                  penyelarasTvpss: v,
                  ...(kekal ? {} : { guruTvpss: "", telGuruTvpss: "" }),
                });
              }}
            />
            {jawapan.penyelarasTvpss === "GPM" ? (
              <p className="mt-3 text-sm text-charcoal">
                <b className="text-ink">{namaGpm}</b>
                {gpmAdaTelefon
                  ? " · nombor telefon diambil daripada Direktori Sekolah."
                  : " · nombor telefon GPM belum ada dalam Direktori, sila isi di bawah."}
              </p>
            ) : null}
            {jawapan.penyelarasTvpss === "LAIN" ||
            (jawapan.penyelarasTvpss === "GPM" && !gpmAdaTelefon) ? (
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {jawapan.penyelarasTvpss === "LAIN" ? (
                  <div>
                    <label className="label" htmlFor="pss-guru-tvpss">
                      Nama penyelaras *
                    </label>
                    <input
                      id="pss-guru-tvpss"
                      className="input"
                      maxLength={200}
                      value={jawapan.guruTvpss}
                      onChange={(e) => ubahJawapan({ guruTvpss: e.target.value })}
                      placeholder="Nama penuh guru"
                    />
                  </div>
                ) : null}
                <div>
                  <label className="label" htmlFor="pss-tel-tvpss">
                    No. telefon mudah alih *
                  </label>
                  <PhoneInput
                    id="pss-tel-tvpss"
                    maxLength={15}
                    value={jawapan.telGuruTvpss}
                    onChange={(e) => ubahJawapan({ telGuruTvpss: e.target.value })}
                    placeholder="cth. 0123456789"
                  />
                </div>
              </div>
            ) : null}

            <p className="label mt-5">Kelab TVPSS *</p>
            <PilihanButang
              nilai={jawapan.adaKelabTvpss}
              pilihan={PILIHAN_KELAB}
              baiki={baiki("4")}
              onPilih={(v) => ubahJawapan({ adaKelabTvpss: v })}
            />
            {jawapan.adaKelabTvpss === "YA" ? (
              <div className="mt-3 max-w-md">
                <label className="label" htmlFor="pss-pasukan-tvpss">
                  Nama TVPSS *
                </label>
                <input
                  id="pss-pasukan-tvpss"
                  className="input"
                  maxLength={200}
                  value={jawapan.pasukanTvpss}
                  onChange={(e) => ubahJawapan({ pasukanTvpss: e.target.value })}
                  placeholder="cth. TVPSS SKABC"
                />
              </div>
            ) : null}

            <p className="mt-5 text-sm font-semibold text-ink">Pautan media sosial TVPSS (jika ada)</p>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">
              {MEDIA_TVPSS.map((m) => (
                <div key={m.medan}>
                  <label className="label" htmlFor={`pss-${m.medan}`}>
                    {m.label}
                  </label>
                  <input
                    id={`pss-${m.medan}`}
                    className="input"
                    inputMode="url"
                    maxLength={500}
                    value={jawapan[m.medan]}
                    onChange={(e) => ubahJawapan({ [m.medan]: e.target.value })}
                    placeholder={m.contoh}
                  />
                </div>
              ))}
            </div>
            {jawapan.linkTvpss ? (
              <p className="mt-3 text-sm text-graphite">
                Pautan daripada hantaran terdahulu: <span className="break-all">{jawapan.linkTvpss}</span>{" "}
                <button
                  type="button"
                  className="font-medium text-ink underline underline-offset-2"
                  onClick={() => ubahJawapan({ linkTvpss: "" })}
                >
                  Buang
                </button>
              </p>
            ) : null}

            <p className="mt-4 text-xs leading-relaxed text-graphite">
              Selepas dihantar, nama TVPSS, nama penyelaras dan pautan dipaparkan dalam Senarai TVPSS (CoE Media),
              dan penyelaras direkodkan sebagai GP TVPSS dalam Direktori Sekolah. Nombor telefon hanya dapat
              dilihat selepas log masuk.
            </p>

            <div className="mt-5 border-t border-fog pt-4">
              <p className="text-sm font-semibold text-ink">Muat turun dokumen berkaitan TVPSS</p>
              <ul className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {DOKUMEN_TVPSS.map((d) => (
                  <li key={d.url}>
                    <a
                      href={d.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center rounded border border-steel px-3.5 py-2 text-sm font-medium text-ink hover:border-ink"
                    >
                      {d.tajuk} {"↗\uFE0E"}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Seksyen>

          <Seksyen no="5" tajuk="Catatan & gambar">
            {catatanBaiki("5")}
            <label className="label" htmlFor="pss-catatan">
              Catatan
            </label>
            <textarea
              id="pss-catatan"
              className="textarea"
              rows={3}
              maxLength={2000}
              value={jawapan.catatan}
              onChange={(e) => ubahJawapan({ catatan: e.target.value })}
            />
            <p className="label mt-4">1 keping gambar keseluruhan PSS *</p>
            {existing?.gambarUrl && photos.length === 0 ? (
              <p className="mb-2 text-sm text-graphite">
                Gambar sedia ada dikekalkan.{" "}
                <a href={existing.gambarUrl} target="_blank" rel="noopener noreferrer" className="link-blue">
                  Lihat gambar
                </a>
                . Pilih gambar baharu untuk menggantikannya.
              </p>
            ) : null}
            <PhotoInput photos={photos} onChange={setPhotos} disabled={menghantar} max={1} min={1} />
          </Seksyen>

          {ralat ? (
            <p className="card border-2 border-bloom-deep/50 p-4 text-sm font-semibold text-bloom-deep" role="alert">
              {ralat}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-graphite">
              <p>
                {statusSimpan ??
                  (drafDipulih
                    ? `Draf dipulihkan (disimpan ${masa(drafDipulih)}).`
                    : "Jawapan disimpan automatik sehingga dihantar.")}
              </p>
              {statusSimpan || drafDipulih ? (
                <button type="button" onClick={buangDrafIni} className="mt-1 text-xs underline-offset-2 hover:underline">
                  Buang draf
                </button>
              ) : null}
            </div>
            <button
              type="button"
              className="btn-primary h-12 px-8"
              disabled={menghantar || !namaGpm}
              onClick={hantar}
            >
              {menghantar ? "Menghantar…" : kemaskini ? "Kemaskini" : "Hantar"}
            </button>
          </div>
        </>
      ) : ralat ? (
        <p className="card p-4 text-sm text-bloom-deep" role="alert">
          {ralat}
        </p>
      ) : null}
    </div>
  );
}
