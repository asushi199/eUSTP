import "server-only";

import { listSchoolOptions } from "@/lib/direktori/queries";
import { kenalJenisSekolah, labelJenisSekolah, type JenisSekolah } from "@/lib/sekolah/jenis-sekolah";
import { csvJawapanMb } from "./csv";
import {
  listItem,
  listJawapanBorang,
  type ItemRow,
  type JawapanItemRow,
  type JawapanRow,
} from "./queries";

export type SekolahKeputusan = {
  code: string;
  name: string;
  zone: string;
  jenis: JenisSekolah | null;
};

/** Data paparan keputusan (boleh disiri ke komponen klien — tarikh sebagai ISO). */
export type DataKeputusan = {
  items: (Pick<ItemRow, "id" | "bil" | "perkara" | "tindakan" | "panduan" | "sasaran" | "sekolahKhusus" | "sort" | "aktif">)[];
  sekolah: SekolahKeputusan[];
  jawapan: (Pick<JawapanRow, "id" | "schoolCode" | "namaPengisi" | "jawatanPengisi"> & { tarikhHantar: string })[];
  jawapanItem: Pick<JawapanItemRow, "id" | "jawapanId" | "itemId" | "status" | "catatan" | "pautanBukti" | "fotoBukti" | "dipilih">[];
};

/**
 * Semua data keputusan satu borang. Berurutan (kolam serverless ~3 sambungan).
 * `denganTeks: false` = status sahaja (kemajuan / matriks).
 */
export async function muatDataKeputusan(
  borangId: string,
  opts: { denganTeks?: boolean } = {},
): Promise<DataKeputusan> {
  const items = await listItem(borangId);
  const sekolahRows = await listSchoolOptions();
  const { jawapan, items: jawapanItem } = await listJawapanBorang(borangId, opts);
  return {
    items: items.map((p) => ({
      id: p.id,
      bil: p.bil,
      perkara: p.perkara,
      tindakan: p.tindakan,
      panduan: p.panduan,
      sasaran: p.sasaran,
      sekolahKhusus: p.sekolahKhusus,
      sort: p.sort,
      aktif: p.aktif,
    })),
    sekolah: sekolahRows.map((s) => ({ ...s, jenis: kenalJenisSekolah(s.name, s.code) })),
    jawapan: jawapan.map((j) => ({
      id: j.id,
      schoolCode: j.schoolCode,
      namaPengisi: j.namaPengisi,
      jawatanPengisi: j.jawatanPengisi,
      tarikhHantar: j.tarikhHantar.toISOString(),
    })),
    jawapanItem: jawapanItem.map((it) => ({
      id: it.id,
      jawapanId: it.jawapanId,
      itemId: it.itemId,
      status: it.status,
      catatan: it.catatan,
      pautanBukti: it.pautanBukti,
      fotoBukti: it.fotoBukti,
      dipilih: it.dipilih,
    })),
  };
}

/** CSV semua jawapan (UTF-8 BOM) — satu baris setiap sekolah × perkara. */
export async function binaCsvBorang(borangId: string): Promise<string> {
  const data = await muatDataKeputusan(borangId);
  const itemMengikutId = new Map(data.items.map((p) => [p.id, p]));
  const sekolahMengikutKod = new Map(data.sekolah.map((s) => [s.code, s]));
  const baris: Parameters<typeof csvJawapanMb>[0][number][] = [];
  for (const j of [...data.jawapan].sort((a, b) => a.schoolCode.localeCompare(b.schoolCode))) {
    const sekolah = sekolahMengikutKod.get(j.schoolCode);
    const diisih = data.jawapanItem
      .filter((it) => it.jawapanId === j.id)
      .sort((a, b) => (itemMengikutId.get(a.itemId)?.sort ?? 0) - (itemMengikutId.get(b.itemId)?.sort ?? 0));
    for (const it of diisih) {
      const p = itemMengikutId.get(it.itemId);
      if (!p) continue;
      baris.push({
        kodSekolah: j.schoolCode,
        namaSekolah: sekolah?.name ?? "",
        jenis: labelJenisSekolah(sekolah?.jenis ?? null),
        zon: sekolah?.zone ?? "",
        bil: p.bil,
        perkara: p.perkara,
        status: it.status,
        catatan: it.catatan,
        pautanBukti: it.pautanBukti,
        fotoBukti: it.fotoBukti,
        namaPengisi: j.namaPengisi,
        jawatanPengisi: j.jawatanPengisi,
        tarikhHantar: j.tarikhHantar,
      });
    }
  }
  return csvJawapanMb(baris);
}

/** Nama fail CSV selamat daripada tajuk borang. */
export function namaFailCsv(tajuk: string, kodAwam: string): string {
  const asas = tajuk
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `Maklum-Balas-${asas || "Borang"}-${kodAwam}.csv`;
}
