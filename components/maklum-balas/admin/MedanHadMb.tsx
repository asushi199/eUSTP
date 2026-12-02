"use client";

import { useState } from "react";
import { SEKTOR_PPD, isSektorPpd, type PegawaiPilihan } from "@/lib/direktori-ppd/sektor";
import { HAD_ITEM_MAKS } from "@/lib/maklum-balas/enums";
import PegawaiCombobox from "./PegawaiCombobox";

export type NilaiHad = {
  sektor: string;
  pegawai: string;
  tujuan: string;
  hadItem: number;
  tarikhTutupMaks: string;
  bolehGambar: boolean;
};

/** Medan had borang (cipta & kemas kini oleh USTP). */
export default function MedanHadMb({
  awal,
  pegawaiPilihan,
  hariIni,
  tarikhMaksMuktamad,
}: {
  awal: NilaiHad;
  /** Pegawai Direktori PPD (nama + jawatan + sektor dipadankan). */
  pegawaiPilihan: PegawaiPilihan[];
  hariIni: string;
  tarikhMaksMuktamad: string;
}) {
  const [sektor, setSektor] = useState(awal.sektor);
  // Borang lama dengan nama sektor di luar senarai tetap — kekalkan sebagai pilihan.
  const sektorLama = awal.sektor && !isSektorPpd(awal.sektor) ? awal.sektor : null;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="mb-sektor">
          Sektor *
        </label>
        <select
          id="mb-sektor"
          name="sektor"
          className="input"
          required
          value={sektor}
          onChange={(e) => setSektor(e.target.value)}
        >
          <option value="" disabled>
            Pilih sektor…
          </option>
          {SEKTOR_PPD.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
          {sektorLama ? <option value={sektorLama}>{sektorLama} (lama)</option> : null}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="mb-pegawai">
          Pegawai bertanggungjawab *
        </label>
        <PegawaiCombobox
          id="mb-pegawai"
          name="pegawai"
          senarai={pegawaiPilihan}
          sektor={sektor}
          nilaiAwal={awal.pegawai}
          onPilih={(p) => {
            // Sektor belum dipilih → isi daripada jawatan pegawai yang dipilih.
            if (!sektor && p.sektor) setSektor(p.sektor);
          }}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="mb-tujuan">
          Tujuan / catatan USTP
        </label>
        <input
          id="mb-tujuan"
          name="tujuan"
          className="input"
          maxLength={500}
          defaultValue={awal.tujuan}
          placeholder="Contoh: Maklum balas pelaksanaan program X (dipohon melalui WhatsApp 2 Dis)"
        />
        <p className="mt-1 text-xs text-graphite">Untuk rekod USTP sahaja — tidak dipaparkan kepada sekolah.</p>
      </div>
      <div>
        <label className="label" htmlFor="mb-had-item">
          Had perkara *
        </label>
        <input
          id="mb-had-item"
          name="hadItem"
          type="number"
          className="input"
          min={1}
          max={HAD_ITEM_MAKS}
          required
          defaultValue={awal.hadItem}
        />
        <p className="mt-1 text-xs text-graphite">Maksimum {HAD_ITEM_MAKS}.</p>
      </div>
      <div>
        <label className="label" htmlFor="mb-tutup-maks">
          Tarikh tutup maksimum *
        </label>
        <input
          id="mb-tutup-maks"
          name="tarikhTutupMaks"
          type="date"
          className="input"
          required
          min={hariIni}
          max={tarikhMaksMuktamad}
          defaultValue={awal.tarikhTutupMaks}
        />
        <p className="mt-1 text-xs text-graphite">Sektor tidak boleh membuka borang melepasi tarikh ini.</p>
      </div>
      <label className="flex items-start gap-3 sm:col-span-2">
        <input
          type="checkbox"
          name="bolehGambar"
          value="yes"
          defaultChecked={awal.bolehGambar}
          className="mt-1 h-4 w-4 accent-ink"
        />
        <span className="text-sm text-charcoal">
          Benarkan sekolah memuat naik gambar bukti (maks 3 setiap perkara, disimpan di Google Drive USTP).
        </span>
      </label>
    </div>
  );
}
