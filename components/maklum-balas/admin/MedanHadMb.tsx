import { HAD_ITEM_MAKS } from "@/lib/maklum-balas/enums";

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
  sektorCadangan,
  hariIni,
  tarikhMaksMuktamad,
}: {
  awal: NilaiHad;
  sektorCadangan: string[];
  hariIni: string;
  tarikhMaksMuktamad: string;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="mb-sektor">
          Sektor / unit *
        </label>
        <input
          id="mb-sektor"
          name="sektor"
          className="input"
          required
          maxLength={120}
          list="mb-sektor-cadangan"
          defaultValue={awal.sektor}
          placeholder="Contoh: Sektor Pembelajaran"
        />
        <datalist id="mb-sektor-cadangan">
          {sektorCadangan.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>
      <div>
        <label className="label" htmlFor="mb-pegawai">
          Pegawai bertanggungjawab *
        </label>
        <input
          id="mb-pegawai"
          name="pegawai"
          className="input"
          required
          maxLength={120}
          defaultValue={awal.pegawai}
          placeholder="Nama pegawai yang memohon"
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
