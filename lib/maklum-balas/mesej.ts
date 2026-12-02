/** Mesej sedia-salin (WhatsApp/e-mel) alat Maklum Balas Sekolah. Tulen. */
import { formatTarikhMs } from "./enums";

/** USTP → sektor: serahan pautan urus. */
export function mesejPautanUrus(o: {
  sektor: string;
  pegawai: string;
  urlUrus: string;
  hadItem: number;
  tarikhTutupMaks: string;
}): string {
  return [
    `Salam sejahtera ${o.pegawai},`,
    "",
    `Berikut pautan urus alat Maklum Balas Sekolah (NEXa Manjung) untuk ${o.sektor}:`,
    o.urlUrus,
    "",
    "Melalui pautan ini tuan/puan boleh mengisi tajuk, memasukkan perkara (satu demi satu atau pukal dari Excel), membuka borang kepada sekolah dan melihat/memuat turun maklum balas.",
    `Had: ${o.hadItem} perkara; borang mesti ditutup selewat-lewatnya ${formatTarikhMs(o.tarikhTutupMaks)}.`,
    "",
    "PENTING: pautan ini rahsia — sesiapa yang memilikinya boleh mengurus borang. JANGAN kongsi kepada sekolah. Pautan untuk sekolah tersedia dalam tab \"Buka & kongsi\".",
    "",
    "— USTP PPD Manjung",
  ].join("\n");
}

/** Sektor → sekolah: hebahan pautan borang. */
export function mesejPautanSekolah(o: {
  tajuk: string;
  sektor: string;
  urlIsi: string;
  tarikhTutup: string | null;
}): string {
  return [
    "Salam sejahtera Tuan/Puan Pengetua / Guru Besar,",
    "",
    `Mohon kerjasama pihak sekolah mengisi maklum balas "${o.tajuk}" (${o.sektor}) melalui pautan berikut:`,
    o.urlIsi,
    "",
    o.tarikhTutup ? `Tarikh tutup: ${formatTarikhMs(o.tarikhTutup)}, jam 11:59 malam.` : "",
    "Simpan nombor tiket selepas menghantar — ia diperlukan untuk kemaskini.",
    "",
    "Sekian, terima kasih.",
  ]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n");
}
