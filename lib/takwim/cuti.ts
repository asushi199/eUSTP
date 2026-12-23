import { bilHari, hariDalamBulan } from "./takwim";

/**
 * Cuti negeri Perak untuk Takwim USTP — disalin daripada dokumen rasmi, kemas kini setahun sekali.
 *
 * 2027:
 * - Hari kelepasan am: "Jadual Hari Kelepasan Am Persekutuan dan Negeri 2027", BKPP JPM
 *   https://www.kabinet.gov.my/storage/2026/08/HKA_2027.pdf (lajur PERAK)
 * - Bulan puasa: Awal Ramadan 8 Feb (jadual JPM, *tertakluk kepada perubahan) hingga sehari sebelum Hari Raya Puasa
 * - Cuti sekolah: "Kalendar Akademik Tahun 2027", KPM, Lampiran B & C (Perak = Kumpulan B)
 *   https://www.moe.gov.my/storage/files/shares/Takwim/Takwim%20Persekolahan/Kalendar%20Akademik%20Tahun%202027.pdf
 * - Cuti ganti (kelepasan am jatuh Ahad) TIADA dalam jadual JPM. 8 Feb & 16 Ogos selari dengan kiraan hari
 *   persekolahan KPM (Feb 14 hari, Ogos 19 hari). 8 Jun tidak: KPM masih mengiranya hari sekolah (Jun 17 hari).
 */
/** "puasa" = bulan Ramadan: bukan cuti, tetapi kurang sesuai untuk aktiviti. */
export type JenisCuti = "umum" | "sekolah" | "puasa";
export type Cuti = {
  mula: string;
  tamat: string;
  nama: string;
  jenis: JenisCuti;
  /** Tanda * — tertakluk kepada perubahan atau belum disahkan. */
  bintang?: boolean;
};

const umum = (mula: string, nama: string, tamat = mula, bintang = false): Cuti => ({ mula, tamat, nama, jenis: "umum", bintang });
const sekolah = (mula: string, tamat: string, nama: string): Cuti => ({ mula, tamat, nama, jenis: "sekolah" });

const CUTI: Record<number, Cuti[]> = {
  2027: [
    umum("2027-01-01", "Tahun Baharu"),
    umum("2027-01-22", "Hari Thaipusam"),
    sekolah("2027-02-05", "2027-02-05", "Cuti Tambahan KPM (Tahun Baharu Cina)"),
    umum("2027-02-06", "Tahun Baharu Cina", "2027-02-07"),
    umum("2027-02-08", "Cuti ganti Tahun Baharu Cina"),
    { mula: "2027-02-08", tamat: "2027-03-09", nama: "Bulan Ramadan (puasa)", jenis: "puasa", bintang: true },
    sekolah("2027-02-09", "2027-02-12", "Cuti Tambahan KPM (Tahun Baharu Cina)"),
    umum("2027-02-24", "Hari Nuzul Al-Quran"),
    sekolah("2027-03-06", "2027-03-14", "Cuti Penggal 1"),
    umum("2027-03-10", "Hari Raya Puasa", "2027-03-11", true),
    umum("2027-05-01", "Hari Pekerja"),
    umum("2027-05-17", "Hari Raya Qurban", "2027-05-17", true),
    sekolah("2027-05-18", "2027-05-19", "Cuti Tambahan KPM (Hari Raya Korban)"),
    umum("2027-05-20", "Hari Wesak"),
    sekolah("2027-05-21", "2027-05-21", "Cuti Tambahan KPM (Hari Wesak)"),
    sekolah("2027-05-22", "2027-06-06", "Cuti Pertengahan Tahun"),
    umum("2027-06-06", "Awal Muharam (Maal Hijrah)"),
    umum("2027-06-07", "Hari Keputeraan Rasmi Seri Paduka Baginda Yang di-Pertuan Agong"),
    umum("2027-06-08", "Cuti ganti Awal Muharam (belum disahkan)", "2027-06-08", true),
    umum("2027-08-15", "Maulidur Rasul"),
    umum("2027-08-16", "Cuti ganti Maulidur Rasul"),
    sekolah("2027-08-28", "2027-09-05", "Cuti Penggal 2"),
    umum("2027-08-31", "Hari Kebangsaan"),
    umum("2027-09-16", "Hari Malaysia"),
    sekolah("2027-10-27", "2027-10-27", "Cuti Tambahan KPM (Deepavali)"),
    umum("2027-10-28", "Hari Deepavali", "2027-10-28", true),
    sekolah("2027-10-29", "2027-10-29", "Cuti Tambahan KPM (Deepavali)"),
    umum("2027-11-05", "Hari Keputeraan Sultan Perak"),
    sekolah("2027-12-04", "2027-12-31", "Cuti Akhir Persekolahan"),
    umum("2027-12-25", "Hari Krismas"),
  ],
};


/** Cuti yang bertindih dengan julat tarikh (termasuk kedua-dua hujung). */
export function cutiDalamJulat(mula: string, tamat: string): Cuti[] {
  const a = mula.slice(0, 10);
  const b = tamat.slice(0, 10);
  const tahun = [...new Set([Number(a.slice(0, 4)), Number(b.slice(0, 4))])];
  return tahun.flatMap((t) => CUTI[t] ?? []).filter((c) => c.mula <= b && c.tamat >= a);
}

export function cutiBulan(tahun: number, bulan: number): Cuti[] {
  const ym = `${tahun}-${String(bulan).padStart(2, "0")}`;
  return cutiDalamJulat(`${ym}-01`, `${ym}-${hariDalamBulan(tahun, bulan)}`);
}

/** Petak kalendar bulan (Ahad–Sabtu, seperti kalendar dinding); null = di luar bulan. */
export function petakBulan(tahun: number, bulan: number): (string | null)[][] {
  const ym = `${tahun}-${String(bulan).padStart(2, "0")}`;
  const kosong = (bilHari("2023-01-01", `${ym}-01`) - 1) % 7; // 1 Jan 2023 = Ahad
  const petak: (string | null)[] = Array(kosong).fill(null);
  for (let h = 1; h <= hariDalamBulan(tahun, bulan); h++) petak.push(`${ym}-${String(h).padStart(2, "0")}`);
  while (petak.length % 7) petak.push(null);
  return Array.from({ length: petak.length / 7 }, (_, i) => petak.slice(i * 7, i * 7 + 7));
}
