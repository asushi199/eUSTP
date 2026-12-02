import { STATUS_MB, type StatusMb } from "./enums";
import { itemUntukSekolah, type ItemSasaran } from "./sasaran";

export type SekolahZon = { code: string; name: string; zone: string };

export type Kemajuan = {
  dijangka: number;
  dihantar: number;
  belum: SekolahZon[];
  belumMengikutZon: { zon: string; sekolah: SekolahZon[] }[];
};

/** Kumpul sekolah mengikut zon (PKG), zon tanpa nama di hujung; isih mengikut nama. */
export function kumpulMengikutZon(
  sekolah: readonly SekolahZon[],
): { zon: string; sekolah: SekolahZon[] }[] {
  const peta = new Map<string, SekolahZon[]>();
  for (const s of sekolah) {
    const zon = s.zone.trim() || "Tiada zon";
    const senarai = peta.get(zon) ?? [];
    senarai.push(s);
    peta.set(zon, senarai);
  }
  return [...peta.entries()]
    .sort(([a], [b]) => {
      if (a === "Tiada zon") return 1;
      if (b === "Tiada zon") return -1;
      return a.localeCompare(b, "ms");
    })
    .map(([zon, senarai]) => ({
      zon,
      sekolah: [...senarai].sort((x, y) => x.name.localeCompare(y.name, "ms")),
    }));
}

/**
 * Kemajuan penghantaran: sekolah dijangka = sekolah yang mempunyai sekurang-kurangnya satu
 * perkara terpakai; sekolah belum hantar dikumpul mengikut zon.
 */
export function hitungKemajuan(
  sekolah: readonly SekolahZon[],
  items: readonly ItemSasaran[],
  kodSudahHantar: ReadonlySet<string>,
): Kemajuan {
  const dijangka = sekolah.filter((s) => itemUntukSekolah(items, s).length > 0);
  const belum = dijangka.filter((s) => !kodSudahHantar.has(s.code));
  return {
    dijangka: dijangka.length,
    dihantar: dijangka.length - belum.length,
    belum,
    belumMengikutZon: kumpulMengikutZon(belum),
  };
}

export type BilanganStatus = Record<StatusMb, number> & { jumlah: number };

/** Bilangan jawapan mengikut status. */
export function kiraStatus(items: readonly { status: string }[]): BilanganStatus {
  const out = { jumlah: 0 } as BilanganStatus;
  for (const s of STATUS_MB) out[s] = 0;
  for (const it of items) {
    if ((STATUS_MB as readonly string[]).includes(it.status)) {
      out[it.status as StatusMb] += 1;
      out.jumlah += 1;
    }
  }
  return out;
}

export type ItemAnalisisInput = ItemSasaran & { id: string; bil: string; perkara: string; sort: number };

export type BarisAnalisis = {
  itemId: string;
  bil: string;
  perkaraRingkas: string;
  bilangan: BilanganStatus;
  dihantar: number;
  dijangka: number;
};

export type Analisis = { baris: BarisAnalisis[]; sekolahDihantar: number; sekolahJumlah: number };

function ringkasTeks(t: string, maks: number): string {
  const s = t.replace(/\s+/g, " ").trim();
  return s.length > maks ? `${s.slice(0, maks - 1).trimEnd()}…` : s;
}

/**
 * Jadual analisis: satu baris setiap perkara aktif — bilangan status dalam kalangan sekolah yang
 * perkara itu terpakai (jawapan sekolah lain diabaikan) + kiraan dihantar/dijangka.
 */
export function binaAnalisis(input: {
  items: readonly ItemAnalisisInput[];
  sekolah: readonly SekolahZon[];
  jawapan: readonly { id: string; schoolCode: string }[];
  jawapanItem: readonly { jawapanId: string; itemId: string; status: string }[];
}): Analisis {
  const kodMengikutJawapan = new Map(input.jawapan.map((m) => [m.id, m.schoolCode]));
  const aktif = [...input.items].filter((p) => p.aktif !== false).sort((a, b) => a.sort - b.sort);
  const baris = aktif.map((p) => {
    const kodTerpakai = new Set(
      input.sekolah.filter((s) => itemUntukSekolah([p], s).length > 0).map((s) => s.code),
    );
    const terpakai = input.jawapanItem.filter((it) => {
      const kod = kodMengikutJawapan.get(it.jawapanId);
      return it.itemId === p.id && kod !== undefined && kodTerpakai.has(kod);
    });
    return {
      itemId: p.id,
      bil: p.bil,
      perkaraRingkas: ringkasTeks(p.perkara, 110),
      bilangan: kiraStatus(terpakai),
      dihantar: terpakai.length,
      dijangka: kodTerpakai.size,
    };
  });
  const kemajuan = hitungKemajuan(input.sekolah, aktif, new Set(input.jawapan.map((m) => m.schoolCode)));
  return { baris, sekolahDihantar: kemajuan.dihantar, sekolahJumlah: kemajuan.dijangka };
}
