import CopSah from "@/components/kunjung-bantu/CopSah";
import { STATUS_LABEL } from "@/lib/kunjung-bantu/instrumen";
import {
  ITEM_PENGURUSAN,
  LABEL_TAHAP,
  TAHAP,
  TAJUK_RASMI_PSS,
  formatNisbah,
  labelSesi,
  senaraiPautanTvpss,
  type NisbahBuku,
} from "@/lib/kunjung-bantu-pss/instrumen";
import type { RekodKunjungBantuPss } from "@/lib/kunjung-bantu-pss/queries";

function tarikhPanjang(d: Date | string | null): string {
  if (!d) return "";
  const x = typeof d === "string" ? new Date(`${d}T00:00:00`) : d;
  return x.toLocaleDateString("ms-MY", { day: "numeric", month: "long", year: "numeric" });
}

function tarikhCop(d: Date | string | null): string {
  if (!d) return "";
  const x = typeof d === "string" ? new Date(`${d}T00:00:00`) : d;
  return x.toLocaleDateString("ms-MY", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
}

const th = "border border-ink px-1.5 py-1 text-left font-semibold";
const td = "border border-ink px-1.5 py-1 align-top";

function semakTeks(s: RekodKunjungBantuPss["semakan"][string] | undefined) {
  return (
    <>
      {s?.status === "SAH" ? "Disahkan" : s?.status === "BAIKI" ? "Perlu dibaiki" : ""}
      {s?.catatan ? <span className="block text-charcoal">{s.catatan}</span> : null}
    </>
  );
}

/** Dokumen A4 instrumen Kunjung Bantu PSS (cetak / simpan PDF). */
export default function CetakInstrumenPss({
  sekolah,
  rekod,
  nisbah,
}: {
  sekolah: { code: string; name: string };
  rekod: RekodKunjungBantuPss;
  nisbah: NisbahBuku | null;
}) {
  const sah = rekod.status === "DISAHKAN";
  const j = rekod.jawapan;
  const maklumat: [string, string][] = [
    ["Kod / Nama Sekolah", `${sekolah.code} — ${sekolah.name}`],
    ["Sesi penilaian", labelSesi(rekod.sesi)],
    ["Guru Perpustakaan dan Media (GPM)", rekod.namaPelapor],
    ["Daerah", "Manjung"],
    ["Tarikh Penilaian", tarikhPanjang(rekod.tarikhPenilaian)],
  ];
  const lain: [string, string, string][] = [
    [
      "2",
      "Sistem Automasi PSS",
      j.sistemAutomasi === "ADA" ? `Ada — ${j.namaSistem}` : j.sistemAutomasi === "TIADA" ? "Tiada" : "",
    ],
    [
      "3",
      "Bahan Bacaan",
      `Bilangan buku: ${j.bilBuku || "-"} · Enrolmen murid semasa: ${j.enrolmen || "-"}` +
        (nisbah
          ? ` · Nisbah murid:buku ${formatNisbah(nisbah)} (${nisbah.patuh ? "mematuhi" : "belum mematuhi"} sasaran 1 : ${nisbah.sasaran})`
          : "") +
        (j.bahanTambahan === "YA"
          ? ` · Bahan bacaan tambahan: Ya (${j.tahunBahanTambahan})`
          : j.bahanTambahan === "TIDAK"
            ? " · Bahan bacaan tambahan: Tidak"
            : ""),
    ],
    [
      "4",
      "TVPSS",
      [
        `Penyelaras: ${j.guruTvpss || "-"}${j.penyelarasTvpss === "GPM" ? " (GPM)" : ""}`,
        `Kelab TVPSS: ${j.adaKelabTvpss === "YA" ? "Ada" : j.adaKelabTvpss === "TIDAK" ? "Tiada" : "-"}`,
        ...(j.pasukanTvpss ? [`Nama TVPSS: ${j.pasukanTvpss}`] : []),
        ...senaraiPautanTvpss(j).map((p) => `${p.label}: ${p.url}`),
      ].join(" · "),
    ],
    ["5", "Gambar keseluruhan PSS", rekod.gambarUrl ? "Dimuat naik" : "Tiada"],
  ];

  return (
    <article className="mx-auto max-w-[190mm] bg-white text-[10.5px] leading-snug text-ink">
      <header className="text-center">
        <p className="text-[10px] font-semibold tracking-wide text-charcoal">
          UNIT SUMBER DAN TEKNOLOGI PENDIDIKAN · PEJABAT PENDIDIKAN DAERAH MANJUNG
        </p>
        <h1 className="mt-2 text-[14px] font-bold">INSTRUMEN KUNJUNG BANTU PSS</h1>
        <p className="text-[13px] font-bold">{TAJUK_RASMI_PSS.toUpperCase()}</p>
        <p className="mt-1 text-[10px] text-charcoal">{labelSesi(rekod.sesi)}</p>
      </header>

      <table className="mt-4 w-full border-collapse">
        <tbody>
          {maklumat.map(([k, v]) => (
            <tr key={k}>
              <td className="w-[58mm] py-0.5 pr-2 align-top">{k}</td>
              <td className="w-3 py-0.5 align-top">:</td>
              <td className="border-b border-dotted border-steel py-0.5 align-top font-semibold">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-3 font-semibold">1. Pengurusan</p>
      <table className="mt-1 w-full border-collapse">
        <thead className="bg-fog">
          <tr>
            <th className={`${th} w-9 text-center`}>No.</th>
            <th className={th}>Item</th>
            {TAHAP.map((t) => (
              <th key={t} className={`${th} w-[15mm] text-center`}>
                {LABEL_TAHAP[t]}
              </th>
            ))}
            <th className={`${th} w-[28mm]`}>Semakan PPD</th>
          </tr>
        </thead>
        <tbody>
          {ITEM_PENGURUSAN.map((it) => (
            <tr key={it.id} className="break-inside-avoid">
              <td className={`${td} text-center`}>{it.no}</td>
              <td className={td}>{it.item}</td>
              {TAHAP.map((t) => (
                <td key={t} className={`${td} text-center font-bold`}>
                  {j.pengurusan[it.id] === t ? "/" : ""}
                </td>
              ))}
              <td className={td}>{semakTeks(rekod.semakan[it.id])}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <table className="mt-3 w-full border-collapse break-inside-avoid">
        <thead className="bg-fog">
          <tr>
            <th className={`${th} w-9 text-center`}>No.</th>
            <th className={`${th} w-[40mm]`}>Perkara</th>
            <th className={th}>Maklumat sekolah</th>
            <th className={`${th} w-[28mm]`}>Semakan PPD</th>
          </tr>
        </thead>
        <tbody>
          {lain.map(([no, perkara, nilai]) => (
            <tr key={no}>
              <td className={`${td} text-center`}>{no}</td>
              <td className={td}>{perkara}</td>
              <td className={`${td} [overflow-wrap:anywhere]`}>{nilai}</td>
              <td className={td}>{semakTeks(rekod.semakan[no])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {j.catatan ? (
        <p className="mt-2">
          <b>Catatan sekolah:</b> {j.catatan}
        </p>
      ) : null}

      <section className="mt-4 break-inside-avoid">
        <p className="font-semibold">Isu-isu</p>
        <p className="mt-1 min-h-[12mm] whitespace-pre-wrap border-b border-dotted border-steel">{rekod.isu}</p>
        <p className="mt-3 font-semibold">Ulasan dan Cadangan Pegawai</p>
        <p className="mt-1 min-h-[12mm] whitespace-pre-wrap border-b border-dotted border-steel">
          {rekod.ulasanPegawai}
        </p>
        <div className="mt-4 flex items-end justify-between gap-6">
          <div className="min-w-[70mm]">
            <p className="font-semibold">Tanda tangan pegawai</p>
            <div className="mt-10 border-b border-ink" />
            <p className="mt-1 font-semibold">{rekod.namaPegawai || "Nama:"}</p>
            <p className="text-charcoal">{rekod.jawatanPegawai || "Jawatan:"}</p>
            <p className="text-charcoal">Tarikh: {tarikhPanjang(rekod.tarikhPenilaian)}</p>
          </div>
          {sah ? (
            <CopSah tarikh={tarikhCop(rekod.disahkanPada)} pegawai={rekod.namaPegawai} label="KUNJUNG BANTU PSS" />
          ) : (
            <p className="rounded border border-ink px-3 py-2 text-[11px] font-semibold">
              Status: {STATUS_LABEL[rekod.status]} — belum disahkan
            </p>
          )}
        </div>
      </section>

      <footer className="mt-6 border-t border-fog pt-1 text-[8.5px] text-graphite">
        Dijana oleh NEXa Manjung · Rujukan KBPSS-{rekod.id.slice(0, 8).toUpperCase()} · Dihantar sekolah{" "}
        {tarikhPanjang(rekod.tarikhHantar)}
        {sah ? ` · Disahkan ${tarikhPanjang(rekod.disahkanPada)}` : ""}
      </footer>
    </article>
  );
}
