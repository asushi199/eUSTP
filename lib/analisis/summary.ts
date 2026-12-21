import "server-only";

import {
  getAnalisisData,
  metricNum,
  metricText,
  delimaTrendPoints,
} from "./queries";
import { delimaTaburan } from "./delima-live";
import { getAinsTahun, listAinsTahun } from "./ains-queries";
import {
  AINS_BULAN,
  bulanTerkini,
  jumlahAins,
  lulusIkutJenis,
  type AinsBackup,
} from "./ains-types";
import { getDcsTerkiniIkutTahun } from "./dcs-queries";
import type { DcsBackup, DcsSnapshot } from "./dcs-types";
import { getEsnTerkiniIkutTahun } from "./esn-queries";
import { jumlahMuridEsn, jumlahSekolahEsn, type EsnSnapshot } from "./esn-types";
import { optikTambahanGroups } from "./optik-groups";
import { pensijilanView } from "./pensijilan";
import { getOptikHomeView, optikKpiGroupStats, optikKpiReferenceLines } from "./optik-queries";

/** Bentuk data boleh-serialize untuk kad + modal analisis di halaman utama. */
export type HomeBarChart = {
  title: string;
  seriesName: string;
  data: { label: string; jumlah: number }[];
};

export type HomeLineChart = {
  title: string;
  seriesName: string;
  data: { bulan: string; jumlah: number }[];
  referenceY?: number | null;
  referenceLabel?: string;
  referenceLines?: { y: number; label: string }[];
  percent?: boolean;
};

export type HomeDelimaTrend = {
  points: {
    bulan: string;
    guru: number | null;
    murid: number | null;
  }[];
  kpiGuru: number | null;
  kpiMurid: number | null;
};

export type HomeKpiGroup = {
  wide?: boolean;
  title: string;
  stats: { label: string; value: string }[];
  align?: "left" | "center";
};

export type AnalisisHomeModule = {
  id:
    | "delima"
    | "dcs"
    | "esn"
    | "ains"
    | "pensijilan"
    | "optik"
    | "bengkel"
    | "tebus-buku"
    | "penyertaan"
    | "khidmat-bantu"
    | "pinjaman-aset"
    | "tempahan-pkg"
    | "laporan-dpd"
    | "laporan-pss";
  label: string;
  /** Nilai utama pada kad kecil halaman utama ("" jika belum ada data). */
  headlineValue: string;
  headlineLabel: string;
  /** Tahun data pada kad kecil, cth. "Data 2025". */
  yearLabel?: string;
  /** Nota kecil menonjol pada kad, cth. tahun semasa masih berlangsung. */
  callout?: string;
  tiles: { label: string; value: string }[];
  /** Kumpulan KPI ikut kategori (guru/murid, status/sasaran) — dipaparkan gantian `tiles` bila ada. */
  tileGroups?: HomeKpiGroup[];
  delimaTrend?: HomeDelimaTrend;
  /** DELIMa: data langsung tersedia → boleh terokai senarai sekolah dalam kad. */
  delimaLive?: boolean;
  /** Ains: terokai tahun/bulan/sekolah/murid dalam modal (data dimuat malas daripada pelayan). */
  ainsExplore?: { years: number[]; backup: AinsBackup };
  /** DCS: pilih tahun (2025 sandaran / snapshot dcs.moe.edu.my) + senarai sekolah dalam modal. */
  dcsExplore?: { snapshots: DcsSnapshot[]; backup: DcsBackup };
  /** ESN: snapshot esn.moe.edu.my ikut tahun + senarai sekolah dalam modal. */
  esnExplore?: { snapshots: EsnSnapshot[] };
  /** Laporan DPD / PSS: analisis penuh dimuat malas dalam modal mengikut tahun. */
  laporanExplore?: { year: number; years: number[] };
  bars: HomeBarChart[];
  line?: HomeLineChart;
  note?: string;
  /** Senarai bengkel paparan statik — butiran hanya dalam modal. */
  bengkel?: HomeBengkelProgram[];
  /** Baris angka dalam modal: nilai utama (cth. 404/705) dan anotasi (cth. 57.3%). */
  statRows?: HomeStatRow[];
};

export type HomeStatRow = {
  title: string;
  detail?: string;
  value: string;
  unit: string;
};

export type HomeBengkelProgram = {
  title: string;
  /** Nama rasmi program. Kekalkan ejaan CoE, jangan uppercase melalui CSS. */
  program: string;
  value: string;
  unit: string;
  /** Jumlah peruntukan, cth. "RM2,500.00". */
  peruntukan?: string;
};

/** Kumpulan "Capaian Sekolah": sekolah capai sasaran guru / murid (xx / jumlah). */
export function capaianStats(
  c: { guru: number | null; murid: number | null; jumlah: number | null } | null | undefined,
  bilSekolah: number | null,
): { label: string; value: string }[] {
  const jumlah = c?.jumlah ?? bilSekolah;
  const par = (n: number | null | undefined) =>
    n == null || jumlah == null ? "" : `${bil(n)} / ${bil(jumlah)}`;
  const stats = [
    { label: "Capaian Guru", value: par(c?.guru) },
    { label: "Capaian Murid", value: par(c?.murid) },
  ].filter((s) => s.value !== "");
  return stats.length > 0 ? stats : [{ label: "Bil. Sekolah", value: bil(bilSekolah) }];
}

function pct(n: number | null): string {
  return n == null ? "" : `${n.toLocaleString("ms-MY")}%`;
}
function bil(n: number | null): string {
  return n == null ? "" : n.toLocaleString("ms-MY");
}

/**
 * Ringkasan kelima-lima modul Analisis USTP untuk jalur "Analisis Semasa"
 * halaman utama. Pengiraan diselaraskan dengan /analisis — jika metrik
 * berubah di sana, kemas kini di sini juga.
 */
export async function getAnalisisHomeSummary(): Promise<AnalisisHomeModule[]> {
  const delima = await getAnalisisData("delima");
  const dcs = await getAnalisisData("dcs");
  const ains = await getAnalisisData("ains");
  const pensijilan = await getAnalisisData("pensijilan");
  const optik = await getAnalisisData("optik");
  const optikView = await getOptikHomeView(optik.metrics);

  /* ---------- DELIMa ---------- */
  const kpiGuru = metricNum(delima.metrics, "kpi_guru");
  const live = delima.live;
  const avgGuru = live ? live.guru.peratus : metricNum(delima.metrics, "avg_dis_guru");
  const avgMurid = live ? live.murid.peratus : metricNum(delima.metrics, "avg_dis_murid");
  const avgLabel = live ? "Guru Aktif" : "Purata Guru Aktif (Dis)";
  const delimaModule: AnalisisHomeModule = {
    id: "delima",
    label: "DELIMa",
    headlineValue: pct(avgGuru),
    headlineLabel: avgLabel,
    tiles: [
      { label: "Bil. Sekolah", value: bil(metricNum(delima.metrics, "bil_sekolah", "schools")) },
      { label: avgLabel, value: pct(avgGuru) },
      { label: live ? "Murid Aktif" : "Purata Murid Aktif (Dis)", value: pct(avgMurid) },
      { label: "Sasaran KPI Guru", value: pct(kpiGuru) },
      { label: "Sasaran KPI Murid", value: pct(metricNum(delima.metrics, "kpi_murid")) },
    ],
    tileGroups: [
      {
        title: "Capaian Sekolah",
        wide: true,
        stats: capaianStats(delima.capaiSekolah, metricNum(delima.metrics, "bil_sekolah", "schools")),
      },
      {
        title: "Guru",
        stats: [
          { label: live ? "Aktif" : "Purata Aktif (Dis)", value: pct(avgGuru) },
          { label: "Sasaran KPI", value: pct(kpiGuru) },
        ],
      },
      {
        title: "Murid",
        stats: [
          { label: live ? "Aktif" : "Purata Aktif (Dis)", value: pct(avgMurid) },
          { label: "Sasaran KPI", value: pct(metricNum(delima.metrics, "kpi_murid")) },
        ],
      },
    ],
    delimaTrend: {
      points: delimaTrendPoints(delima),
      kpiGuru,
      kpiMurid: metricNum(delima.metrics, "kpi_murid"),
    },
    delimaLive: live != null,
    bars: delimaTaburan(delima.liveSchools),
    note: live ? `Data DELIMa 3.0 KPM, d3.delima.edu.my (${live.tempoh}).` : undefined,
  };

  /* ---------- DCS ---------- */
  const dcsCapai = metricNum(dcs.metrics, "capai");
  const dcsSnapshots = await getDcsTerkiniIkutTahun().catch(() => [] as DcsSnapshot[]);
  const dcsSnap = dcsSnapshots[0] ?? null;
  const dcs2025: AnalisisHomeModule = {
    id: "dcs",
    label: "DCS",
    headlineValue: pct(dcsCapai),
    headlineLabel: "Pencapaian DCS",
    yearLabel: "Data 2025",
    callout: "2026 masih berlangsung",
    tiles: [],
    bars: [
      {
        title: "TOV · KPI · Pencapaian 2025 (%)",
        seriesName: "%",
        data: [
          { label: "TOV", jumlah: metricNum(dcs.metrics, "tov") ?? 0 },
          { label: "KPI", jumlah: metricNum(dcs.metrics, "kpi") ?? 0 },
          { label: "Capai", jumlah: dcsCapai ?? 0 },
        ].filter((b) => b.jumlah > 0),
      },
    ],
    note: metricText(dcs.metrics, "updated_text", "kemaskini"),
  };
  let dcsModule = dcs2025;
  if (dcsSnap) {
    const siap = dcsSnap.pkg.reduce((a, p) => a + p.muridSiap, 0);
    const jumlah = dcsSnap.pkg.reduce((a, p) => a + p.muridJumlah, 0);
    const sekSiap = dcsSnap.pkg.reduce((a, p) => a + p.sekolahSiap, 0);
    const sekJumlah = dcsSnap.pkg.reduce((a, p) => a + p.sekolahJumlah, 0);
    const pkgUrut = [...dcsSnap.pkg].sort((a, b) => a.rankPerak - b.rankPerak);
    dcsModule = {
      id: "dcs",
      label: "DCS",
      headlineValue: pct(jumlah > 0 ? Math.round((siap / jumlah) * 1000) / 10 : null),
      headlineLabel: "Murid selesai DCS",
      yearLabel: `Data ${dcsSnap.tahun}`,
      tiles: [
        { label: "Murid selesai", value: `${siap.toLocaleString("ms-MY")} / ${jumlah.toLocaleString("ms-MY")}` },
        { label: "Sekolah siap", value: `${sekSiap} / ${sekJumlah}` },
        {
          label: `Kedudukan terbaik (${dcsSnap.jumlahPkgPerak} PKG Perak)`,
          value: pkgUrut[0] ? `#${pkgUrut[0].rankPerak} ${pkgUrut[0].pkg}` : "",
        },
      ],
      bars: [
        {
          title: "Murid selesai ikut PKG (%)",
          seriesName: "%",
          data: pkgUrut.map((p) => ({ label: p.pkg, jumlah: p.pct })),
        },
      ],
      note: `Data dcs.moe.edu.my (dibaca ${dcsSnap.capturedOn.split("-").reverse().join("/")}).`,
      dcsExplore: {
        snapshots: dcsSnapshots,
        backup: {
          tahun: 2025,
          bars: dcs2025.bars[0]?.data ?? [],
          updatedText: metricText(dcs.metrics, "updated_text", "kemaskini"),
          footer: metricText(dcs.metrics, "footer", "footer_text").replace(/\\n/g, "\n"),
          sourceUrl: metricText(dcs.metrics, "source_url"),
          sourceLabel: metricText(dcs.metrics, "source_label") || "Buka sumber DCS",
        },
      },
    };
  }

  /* ---------- ESN ---------- */
  const esnSnapshots = await getEsnTerkiniIkutTahun().catch(() => [] as EsnSnapshot[]);
  const esnSnap = esnSnapshots[0] ?? null;
  let esnModule: AnalisisHomeModule | null = null;
  if (esnSnap) {
    const m = jumlahMuridEsn(esnSnap);
    const s = jumlahSekolahEsn(esnSnap);
    esnModule = {
      id: "esn",
      label: "ESN",
      headlineValue: pct(m.jumlah > 0 ? Math.round((m.siap / m.jumlah) * 1000) / 10 : null),
      headlineLabel: "Murid selesai ESN",
      yearLabel: `Data ${esnSnap.tahun}`,
      tiles: [
        { label: "Murid selesai", value: `${bil(m.siap)} / ${bil(m.jumlah)}` },
        { label: "Sekolah selesai", value: `${bil(s.selesai)} / ${bil(s.jumlah)}` },
        { label: "Sekolah dalam proses", value: bil(s.proses) },
      ],
      bars: [],
      note: `Data esn.moe.edu.my (dibaca ${esnSnap.capturedOn.split("-").reverse().join("/")}).`,
      esnExplore: { snapshots: esnSnapshots },
    };
  }

  /* ---------- AINS ---------- */
  // Data bulanan terkini (PPD Manjung) jika ada; jika tidak, jatuh balik ke metrik lama (sandaran 2025).
  const ainsYears = await listAinsTahun().catch(() => [] as number[]);
  const ainsTahun = ainsYears[0] != null ? await getAinsTahun(ainsYears[0]).catch(() => null) : null;
  const ainsBackup: AinsBackup = {
    tahun: 2025,
    tiles: [
      { label: "Buku Diluluskan", value: bil(metricNum(ains.metrics, "approved")) },
      { label: "Ditolak", value: bil(metricNum(ains.metrics, "rejected")) },
    ],
    bars: [
      { label: "SK", jumlah: metricNum(ains.metrics, "sk_approved", "sk") ?? 0 },
      { label: "SJKC", jumlah: metricNum(ains.metrics, "sjkc_approved", "sjkc") ?? 0 },
      { label: "SJKT", jumlah: metricNum(ains.metrics, "sjkt_approved", "sjkt") ?? 0 },
    ].filter((b) => b.jumlah > 0),
    sourceUrl: metricText(ains.metrics, "source_url"),
    sourceLabel: metricText(ains.metrics, "source_label") || "Buka sumber Ains",
  };
  const ainsExplore = { years: ainsYears, backup: ainsBackup };
  let ainsModule: AnalisisHomeModule;
  if (ainsTahun) {
    const bulan = bulanTerkini(ainsTahun);
    const baris = ainsTahun.sekolah.filter((r) => r.bulan === bulan);
    const j = jumlahAins(baris);
    ainsModule = {
      id: "ains",
      label: "Program Ains",
      headlineValue: bil(j.lulus),
      headlineLabel: "Buku Diluluskan",
      yearLabel: `Data ${AINS_BULAN[bulan - 1]} ${ainsTahun.tahun}`,
      tiles: [
        { label: "Buku Diluluskan", value: bil(j.lulus) },
        { label: "Ditolak", value: bil(j.ditolak) },
        {
          label: `Murid membaca (daripada ${bil(j.murid)})`,
          value: bil(j.muridMembaca),
        },
      ],
      bars: [
        {
          title: "Buku Diluluskan Ikut Jenis Sekolah",
          seriesName: "Buku",
          data: lulusIkutJenis(baris),
        },
      ],
      ainsExplore,
    };
  } else {
    const ainsApproved = metricNum(ains.metrics, "approved");
    ainsModule = {
      id: "ains",
      label: "Program Ains",
      headlineValue: bil(ainsApproved),
      headlineLabel: "Buku Diluluskan",
      yearLabel: "Data 2025",
      tiles: [
        { label: "Buku Diluluskan", value: bil(ainsApproved) },
        { label: "Ditolak", value: bil(metricNum(ains.metrics, "rejected")) },
      ],
      bars: [
        {
          title: "Buku Diluluskan Ikut Jenis Sekolah",
          seriesName: "Buku",
          data: [
            { label: "SK", jumlah: metricNum(ains.metrics, "sk_approved", "sk") ?? 0 },
            { label: "SJKC", jumlah: metricNum(ains.metrics, "sjkc_approved", "sjkc") ?? 0 },
            { label: "SJKT", jumlah: metricNum(ains.metrics, "sjkt_approved", "sjkt") ?? 0 },
          ].filter((b) => b.jumlah > 0),
        },
      ],
      ainsExplore,
    };
  }

  /* ---------- Pensijilan ---------- */
  const pv = pensijilanView(pensijilan.breakdown);
  const totalSijil = pv.jumlah;
  const pensijilanModule: AnalisisHomeModule = {
    id: "pensijilan",
    label: "Pensijilan Digital",
    headlineValue: totalSijil > 0 ? bil(totalSijil) : "",
    headlineLabel: "Jumlah Sijil",
    tiles: [{ label: "Jumlah Sijil", value: totalSijil > 0 ? bil(totalSijil) : "" }],
    tileGroups: pv.groups.length > 0 ? pv.groups : undefined,
    bars: [
      { title: "Ikut Jenis Sekolah", seriesName: "Sijil", data: pv.sekolah },
      { title: "Ikut Lokasi", seriesName: "Sijil", data: pv.lokasi },
    ],
    note: metricText(pensijilan.metrics, "intro"),
  };

  /* ---------- OPTIK ---------- */
  const optikSelesai = optikView.current?.selesaiPct ?? metricNum(optik.metrics, "selesai_pct");
  const optikSelesaiBil = optikView.current?.selesaiBil ?? metricNum(optik.metrics, "selesai_bil");
  const optikBelumPct = optikView.current?.belumPct ?? metricNum(optik.metrics, "belum_pct");
  const optikBelumBil = optikView.current?.belumBil ?? null;
  const optikKpiStats = optikKpiGroupStats(optik.metrics);
  const optikKpiLines = optikKpiReferenceLines(optik.metrics);
  const optikModule: AnalisisHomeModule = {
    id: "optik",
    label: "AI Tools (OPTIK)",
    headlineValue: pct(optikSelesai),
    headlineLabel: "Selesai",
    tiles: [
      { label: "Selesai", value: pct(optikSelesai) },
      { label: "Bil. Selesai", value: bil(optikSelesaiBil) },
      { label: "Belum Selesai", value: pct(optikBelumPct) },
      ...optikKpiStats.map((row) => ({ label: `KPI ${row.label}`, value: row.value })),
    ],
    tileGroups: [
      {
        title: "KPI Kebangsaan",
        align: "center" as const,
        stats: optikKpiStats.length > 0 ? optikKpiStats : [{ label: "Sasaran", value: "" }],
      },
      {
        title: "Selesai",
        stats: [
          { label: "Peratus", value: pct(optikSelesai) },
          { label: "Bil. Selesai", value: bil(optikSelesaiBil) },
        ],
      },
      {
        title: "Belum Selesai",
        stats: [
          { label: "Peratus", value: pct(optikBelumPct) },
          { label: "Bil. Belum Selesai", value: bil(optikBelumBil) },
        ],
      },
      ...optikTambahanGroups(optikView.current),
    ],
    bars: [],
    line: {
      title: "Perkembangan Penggunaan AI Tools (%)",
      seriesName: "%",
      data: optikView.trend,
      percent: true,
      referenceY: optikKpiLines[optikKpiLines.length - 1]?.y ?? null,
      referenceLabel: optikKpiLines[optikKpiLines.length - 1]?.label,
      referenceLines: optikKpiLines,
    },
  };

  return [
    delimaModule,
    dcsModule,
    ainsModule,
    pensijilanModule,
    optikModule,
    ...(esnModule ? [esnModule] : []),
  ];
}
