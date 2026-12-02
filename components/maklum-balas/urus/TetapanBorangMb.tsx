"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { urusSimpanTetapanMb } from "@/lib/actions/maklum-balas-urus";
import { CATATAN_MIN_MAKS, MOD_BUKTI, MOD_BUKTI_LABEL, formatTarikhMs, type ModBukti } from "@/lib/maklum-balas/enums";

export type NilaiTetapan = {
  tajuk: string;
  penerangan: string;
  pautanRujukan: string;
  tarikhTutup: string | null;
  catatanMin: number;
  gaya5w1h: boolean;
  modBukti: ModBukti;
};

/** Tetapan borang oleh sektor: tajuk, penerangan, rujukan, tarikh tutup, peraturan jawapan. */
export default function TetapanBorangMb({
  token,
  awal,
  hariIni,
  tarikhTutupMaks,
  bolehGambar,
  bolehUbah,
}: {
  token: string;
  awal: NilaiTetapan;
  hariIni: string;
  tarikhTutupMaks: string;
  bolehGambar: boolean;
  bolehUbah: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mesej, setMesej] = useState<{ ok: boolean; teks: string } | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMesej(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await urusSimpanTetapanMb(token, fd);
      if (!res.ok) {
        setMesej({ ok: false, teks: res.error ?? "Gagal menyimpan." });
        return;
      }
      setMesej({ ok: true, teks: "Tetapan disimpan." });
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-6">
      <fieldset disabled={!bolehUbah || pending} className="space-y-5">
        <div>
          <label className="label" htmlFor="mb-tajuk">
            Tajuk borang *
          </label>
          <input
            id="mb-tajuk"
            name="tajuk"
            className="input"
            required
            minLength={3}
            maxLength={200}
            defaultValue={awal.tajuk}
            placeholder="Contoh: Maklum Balas Pelaksanaan Program Literasi Digital 2027"
          />
        </div>
        <div>
          <label className="label" htmlFor="mb-penerangan">
            Penerangan kepada sekolah
          </label>
          <textarea
            id="mb-penerangan"
            name="penerangan"
            className="textarea"
            rows={4}
            maxLength={3000}
            defaultValue={awal.penerangan}
            placeholder="Latar belakang, arahan pengisian dan pegawai untuk dihubungi."
          />
        </div>
        <div>
          <label className="label" htmlFor="mb-rujukan">
            Pautan dokumen rujukan (pilihan)
          </label>
          <input
            id="mb-rujukan"
            name="pautanRujukan"
            type="url"
            inputMode="url"
            className="input"
            maxLength={500}
            defaultValue={awal.pautanRujukan}
            placeholder="https://… (minit, surat siaran, Google Drive)"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="mb-tutup">
              Tarikh tutup
            </label>
            <input
              id="mb-tutup"
              name="tarikhTutup"
              type="date"
              className="input"
              min={hariIni}
              max={tarikhTutupMaks}
              defaultValue={awal.tarikhTutup ?? ""}
            />
            <p className="mt-1 text-xs text-graphite">
              Hari terakhir sekolah boleh menghantar (hingga 11:59 malam). Had USTP: {formatTarikhMs(tarikhTutupMaks)}.
            </p>
          </div>
          <div>
            <label className="label" htmlFor="mb-bukti">
              Bukti
            </label>
            <select id="mb-bukti" name="modBukti" className="input" defaultValue={awal.modBukti}>
              {MOD_BUKTI.map((m) => (
                <option key={m} value={m}>
                  {MOD_BUKTI_LABEL[m]}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-graphite">
              Pautan{bolehGambar ? " dan/atau gambar (maks 3)" : " sahaja (gambar tidak dibenarkan oleh USTP)"}.
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="mb-catatan-min">
              Aksara minimum catatan
            </label>
            <input
              id="mb-catatan-min"
              name="catatanMin"
              type="number"
              className="input"
              min={0}
              max={CATATAN_MIN_MAKS}
              defaultValue={awal.catatanMin}
            />
            <p className="mt-1 text-xs text-graphite">0 = catatan pilihan. Status &quot;Tidak Berkaitan&quot; sentiasa pilihan.</p>
          </div>
          <label className="flex items-start gap-3 self-center">
            <input
              type="checkbox"
              name="gaya5w1h"
              value="yes"
              defaultChecked={awal.gaya5w1h}
              className="mt-1 h-4 w-4 accent-ink"
            />
            <span className="text-sm text-charcoal">
              Papar panduan 5W1H (Apa, Siapa, Bila, Di mana, Mengapa, Bagaimana) dan contoh pada ruang catatan.
            </span>
          </label>
        </div>
      </fieldset>
      {mesej ? (
        <p className={`text-sm ${mesej.ok ? "text-charcoal" : "text-bloom-deep"}`} role="status">
          {mesej.teks}
        </p>
      ) : null}
      {bolehUbah ? (
        <button type="submit" className="btn-ink" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan tetapan"}
        </button>
      ) : null}
    </form>
  );
}
