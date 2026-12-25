"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useState, useTransition } from "react";
import {
  adminSemakKunjungBantuPss,
  type TindakanSemakanPss,
} from "@/lib/actions/kunjung-bantu-pss";
import {
  ITEM_LAIN,
  ITEM_PENGURUSAN,
  ITEM_SEMAK,
  LABEL_TAHAP,
  formatNisbah,
  senaraiPautanTvpss,
  type JawapanPss,
  type NisbahBuku,
  type Semakan,
  type StatusRekod,
  type StatusSemakItem,
} from "@/lib/kunjung-bantu-pss/instrumen";

type Props = {
  schoolCode: string;
  sesi: string;
  status: StatusRekod;
  jawapan: JawapanPss;
  nisbah: NisbahBuku | null;
  gambarUrl: string;
  semakan: Semakan;
  isu: string;
  ulasanPegawai: string;
  namaPegawai: string;
  jawatanPegawai: string;
  tarikhPenilaian: string;
  /** Pegawai USTP aktif (jadual `pegawai`) — nama + jawatan rasmi untuk tandatangan/cop. */
  pegawaiPilihan: { nama: string; jawatan: string }[];
};

const SAHKAN_MESEJ =
  "Sahkan instrumen sekolah ini sebagai BERJAYA? Rekod akan dikunci dan cop pengesahan dipaparkan pada cetakan.";

/** Ringkasan jawapan sekolah bagi item bukan Pengurusan (2–5). */
function jawapanLain(id: string, j: JawapanPss, nisbah: NisbahBuku | null, gambarUrl: string) {
  if (id === "2") {
    return j.sistemAutomasi === "ADA"
      ? `Ada — ${j.namaSistem || "—"}`
      : j.sistemAutomasi === "TIADA"
        ? "Tiada"
        : "—";
  }
  if (id === "3") {
    const n = nisbah
      ? ` · nisbah ${formatNisbah(nisbah)} (${nisbah.patuh ? "mematuhi" : "belum mematuhi"} 1 : ${nisbah.sasaran})`
      : "";
    const bt =
      j.bahanTambahan === "YA"
        ? ` · bahan tambahan: Ya (${j.tahunBahanTambahan})`
        : j.bahanTambahan === "TIDAK"
          ? " · bahan tambahan: Tidak"
          : "";
    return `${j.bilBuku || "—"} buku · enrolmen ${j.enrolmen || "—"}${n}${bt}`;
  }
  if (id === "4") {
    const telefon = j.telGuruTvpss || (j.penyelarasTvpss === "GPM" ? "telefon dalam Direktori" : "");
    const kelab =
      j.adaKelabTvpss === "TIDAK"
        ? "Tiada"
        : j.pasukanTvpss || (j.adaKelabTvpss === "YA" ? "Ada" : "—");
    return (
      <>
        {`Penyelaras: ${j.guruTvpss || "—"}${j.penyelarasTvpss === "GPM" ? " · GPM" : ""}${telefon ? ` (${telefon})` : ""} · Kelab TVPSS: ${kelab}`}
        {senaraiPautanTvpss(j).map((p) => (
          <Fragment key={p.url}>
            {" · "}
            <a href={p.url} target="_blank" rel="noopener noreferrer" className="link-blue">
              {p.label}
            </a>
          </Fragment>
        ))}
      </>
    );
  }
  if (id === "5") {
    return gambarUrl ? (
      <a href={gambarUrl} target="_blank" rel="noopener noreferrer" className="link-blue">
        Lihat gambar PSS
      </a>
    ) : (
      "—"
    );
  }
  return "—";
}

export default function SemakanPegawaiPssForm(props: Props) {
  const router = useRouter();
  const dikunci = props.status === "DISAHKAN";
  const [semakan, setSemakan] = useState<Semakan>(props.semakan);
  const [isu, setIsu] = useState(props.isu);
  const [ulasan, setUlasan] = useState(props.ulasanPegawai);
  const [namaPegawai, setNamaPegawai] = useState(props.namaPegawai);
  const [jawatanPegawai, setJawatanPegawai] = useState(props.jawatanPegawai);
  const [tarikh, setTarikh] = useState(props.tarikhPenilaian);
  const [mesej, setMesej] = useState<{ ok: boolean; teks: string } | null>(null);
  const [sibuk, start] = useTransition();
  const pilihan =
    props.namaPegawai && !props.pegawaiPilihan.some((p) => p.nama === props.namaPegawai)
      ? [...props.pegawaiPilihan, { nama: props.namaPegawai, jawatan: props.jawatanPegawai }]
      : props.pegawaiPilihan;

  function pilihPegawai(nama: string) {
    setNamaPegawai(nama);
    setJawatanPegawai(pilihan.find((p) => p.nama === nama)?.jawatan ?? "");
  }

  function setItem(id: string, patch: Partial<{ status: StatusSemakItem | null; catatan: string }>) {
    setSemakan((prev) => {
      const lama = prev[id] ?? { status: null, catatan: "" };
      return { ...prev, [id]: { ...lama, ...patch } };
    });
  }

  function semuaSah() {
    setSemakan((prev) => {
      const out: Semakan = { ...prev };
      for (const it of ITEM_SEMAK) {
        if (!out[it.id]?.status) out[it.id] = { status: "SAH", catatan: out[it.id]?.catatan ?? "" };
      }
      return out;
    });
  }

  function jalankan(tindakan: TindakanSemakanPss) {
    if (tindakan === "SAH" && !window.confirm(SAHKAN_MESEJ)) return;
    if (tindakan === "BUKA" && !window.confirm("Buka semula rekod ini? Cop pengesahan akan ditarik balik.")) {
      return;
    }
    setMesej(null);
    start(async () => {
      const r = await adminSemakKunjungBantuPss({
        schoolCode: props.schoolCode,
        sesi: props.sesi,
        tindakan,
        semakan,
        isu,
        ulasanPegawai: ulasan,
        namaPegawai,
        jawatanPegawai,
        tarikhPenilaian: tarikh,
      });
      if (!r.ok) {
        setMesej({ ok: false, teks: r.error ?? "Gagal menyimpan." });
        return;
      }
      if (tindakan === "SAH") semuaSah();
      setMesej({
        ok: true,
        teks:
          tindakan === "SAH"
            ? "Disahkan. Sekolah kini boleh mencetak instrumen bercop."
            : tindakan === "BAIKI"
              ? "Dihantar semula kepada sekolah untuk pembetulan."
              : tindakan === "BUKA"
                ? "Rekod dibuka semula."
                : "Semakan disimpan.",
      });
      router.refresh();
    });
  }

  const bilBaiki = ITEM_SEMAK.filter((it) => semakan[it.id]?.status === "BAIKI").length;
  const bilSah = ITEM_SEMAK.filter((it) => semakan[it.id]?.status === "SAH").length;

  function barisItem(it: { id: string; no: string; item: string }, jawapanSekolah: React.ReactNode) {
    const s = semakan[it.id] ?? { status: null, catatan: "" };
    return (
      <li key={it.id} className={`px-5 py-3 ${s.status === "BAIKI" ? "bg-bloom-rose/30" : ""}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 text-sm">
            <p className="text-[15px] text-ink">
              <span className="mr-2 font-semibold text-graphite">{it.no}</span>
              {it.item}
            </p>
            <p className="mt-1">
              Sekolah: <span className="font-semibold text-ink">{jawapanSekolah}</span>
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            {(
              [
                ["SAH", "Disahkan"],
                ["BAIKI", "Perlu dibaiki"],
              ] as const
            ).map(([nilai, label]) => {
              const aktif = s.status === nilai;
              return (
                <button
                  key={nilai}
                  type="button"
                  disabled={dikunci}
                  aria-pressed={aktif}
                  onClick={() => setItem(it.id, { status: aktif ? null : nilai })}
                  className={`h-11 rounded border px-3 text-sm font-semibold transition disabled:opacity-70 ${
                    aktif
                      ? nilai === "SAH"
                        ? "border-ink bg-ink text-white"
                        : "border-bloom-deep bg-bloom-deep text-white"
                      : "border-steel bg-white text-charcoal hover:border-ink"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        {s.status === "BAIKI" || s.catatan ? (
          <input
            className="input mt-2"
            value={s.catatan}
            disabled={dikunci}
            maxLength={1000}
            placeholder="Catatan pegawai (apa yang perlu dibaiki)"
            onChange={(e) => setItem(it.id, { catatan: e.target.value })}
          />
        ) : null}
      </li>
    );
  }

  return (
    <div className="space-y-6">
      <section className="card grid gap-4 p-6 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="kbp-pegawai">
            Pegawai penilai
          </label>
          <select
            id="kbp-pegawai"
            className="input"
            value={namaPegawai}
            disabled={dikunci}
            onChange={(e) => pilihPegawai(e.target.value)}
          >
            <option value="">Pilih pegawai…</option>
            {pilihan.map((p) => (
              <option key={p.nama} value={p.nama}>
                {p.nama}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="kbp-jawatan">
            Jawatan rasmi
          </label>
          <input
            id="kbp-jawatan"
            className="input"
            value={jawatanPegawai}
            disabled={dikunci}
            maxLength={200}
            placeholder="Dicetak di bawah tandatangan"
            onChange={(e) => setJawatanPegawai(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="kbp-tarikh">
            Tarikh penilaian (lawatan)
          </label>
          <input
            id="kbp-tarikh"
            type="date"
            className="input"
            value={tarikh}
            disabled={dikunci}
            onChange={(e) => setTarikh(e.target.value)}
          />
        </div>
        <p className="text-sm text-graphite sm:col-span-3">
          Semak setiap item berdasarkan bukti di PSS: <b>Disahkan</b> atau <b>Perlu dibaiki</b>{" "}
          (dengan catatan). {bilSah} disahkan · {bilBaiki} perlu dibaiki ·{" "}
          {ITEM_SEMAK.length - bilSah - bilBaiki} belum ditanda.
        </p>
      </section>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline bg-cloud px-5 py-3">
          <p className="font-semibold text-ink">1. Pengurusan</p>
          {!dikunci ? (
            <button type="button" className="btn-outline-ink btn-sm" onClick={semuaSah}>
              Sahkan baki semua item
            </button>
          ) : null}
        </div>
        <ul className="divide-y divide-fog">
          {ITEM_PENGURUSAN.map((it) => {
            const t = props.jawapan.pengurusan[it.id];
            return barisItem(it, t ? LABEL_TAHAP[t] : "—");
          })}
        </ul>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b hairline bg-cloud px-5 py-3">
          <p className="font-semibold text-ink">2–5. Maklumat lain</p>
        </div>
        <ul className="divide-y divide-fog">
          {ITEM_LAIN.map((it) => barisItem(it, jawapanLain(it.id, props.jawapan, props.nisbah, props.gambarUrl)))}
        </ul>
        {props.jawapan.catatan ? (
          <p className="border-t hairline px-5 py-3 text-sm text-charcoal">
            Catatan sekolah: {props.jawapan.catatan}
          </p>
        ) : null}
      </div>

      <section className="card grid gap-4 p-6">
        <div>
          <label className="label" htmlFor="kbp-isu">
            Isu-isu
          </label>
          <textarea
            id="kbp-isu"
            className="textarea"
            rows={3}
            value={isu}
            disabled={dikunci}
            maxLength={4000}
            onChange={(e) => setIsu(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="kbp-ulasan">
            Ulasan dan cadangan pegawai
          </label>
          <textarea
            id="kbp-ulasan"
            className="textarea"
            rows={3}
            value={ulasan}
            disabled={dikunci}
            maxLength={4000}
            onChange={(e) => setUlasan(e.target.value)}
          />
        </div>
      </section>

      <div className="card sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 space-y-2 p-3 shadow-modal sm:flex sm:items-center sm:justify-between sm:gap-3 sm:space-y-0 sm:p-4 lg:bottom-4">
        <div className="min-w-0 text-sm">
          {mesej ? (
            <p className={`font-semibold ${mesej.ok ? "text-ink" : "text-bloom-deep"}`}>{mesej.teks}</p>
          ) : (
            <p className={`text-graphite ${dikunci ? "" : "hidden sm:block"}`}>
              {dikunci
                ? "Rekod disahkan dan dikunci."
                : "Simpan semakan bila-bila masa; keputusan boleh dibuat kemudian."}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Link
            href={`/cetak/kunjung-bantu-pss?kod=${encodeURIComponent(props.schoolCode)}&sesi=${encodeURIComponent(props.sesi)}`}
            target="_blank"
            className="btn-outline-ink"
          >
            Cetak
          </Link>
          {dikunci ? (
            <button type="button" className="btn-outline-ink" disabled={sibuk} onClick={() => jalankan("BUKA")}>
              Buka semula
            </button>
          ) : (
            <>
              <button type="button" className="btn-outline-ink" disabled={sibuk} onClick={() => jalankan("SIMPAN")}>
                Simpan
              </button>
              <button type="button" className="btn-outline-ink" disabled={sibuk} onClick={() => jalankan("BAIKI")}>
                Minta pembetulan
              </button>
              <button type="button" className="btn-primary" disabled={sibuk} onClick={() => jalankan("SAH")}>
                Sahkan berjaya
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
