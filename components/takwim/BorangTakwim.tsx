"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { simpanTakwim, type HasilTakwim } from "@/lib/actions/takwim";
import {
  FOKUS,
  LABEL_PERINGKAT,
  PERINGKAT,
  type AktivitiTakwim,
  type KodFokus,
  type Peringkat,
} from "@/lib/takwim/takwim";

const LOKASI = ["Atas Talian", "Dewan Bestari", "Bilik Budiman"];
const LAIN = "Lain-lain (taip sendiri)";

type BarisSesi = {
  kunci: number;
  id?: number;
  jenis: "TARIKH" | "TEMPOH";
  tarikhMula: string;
  masaMula: string;
  tarikhTamat: string;
  masaTamat: string;
  catatan: string;
};

export default function BorangTakwim({
  tahun,
  bulan,
  asal,
  isAdmin,
  onBatal,
  onSiap,
}: {
  tahun: number;
  bulan?: number;
  asal?: AktivitiTakwim;
  isAdmin: boolean;
  onBatal: () => void;
  onSiap: (r: Extract<HasilTakwim, { ok: true }>["segerak"]) => void;
}) {
  const kunci = useRef(0);
  const sesiKosong = (): BarisSesi => {
    const t = bulan ? `${tahun}-${String(bulan).padStart(2, "0")}-01` : "";
    return {
      kunci: kunci.current++,
      jenis: "TARIKH",
      tarikhMula: t,
      masaMula: "08:00",
      tarikhTamat: t,
      masaTamat: "17:00",
      catatan: "",
    };
  };
  const [sesi, setSesi] = useState<BarisSesi[]>(() =>
    asal
      ? asal.sesi.map((s) => ({
          kunci: kunci.current++,
          id: s.id,
          jenis: s.jenis,
          tarikhMula: s.mula.slice(0, 10),
          masaMula: s.mula.slice(11),
          tarikhTamat: s.tamat.slice(0, 10),
          masaTamat: s.tamat.slice(11),
          catatan: s.catatan,
        }))
      : [sesiKosong()],
  );
  const [lokasiSel, setLokasiSel] = useState(asal ? (LOKASI.includes(asal.lokasi) ? asal.lokasi : LAIN) : LAIN);
  const [lokasiLain, setLokasiLain] = useState(asal && !LOKASI.includes(asal.lokasi) ? asal.lokasi : "");
  const [ralat, setRalat] = useState<string | null>(null);
  const [menyimpan, mula] = useTransition();
  const tempahBilik = lokasiSel === "Dewan Bestari" || lokasiSel === "Bilik Budiman";

  const ubah = (k: number, patch: Partial<BarisSesi>) =>
    setSesi((v) => v.map((s) => (s.kunci === k ? { ...s, ...patch } : s)));

  function hantar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setRalat(null);
    const f = new FormData(e.currentTarget);
    const teks = (n: string) => String(f.get(n) ?? "");
    const badan = {
      ...(asal ? { id: asal.id } : {}),
      tahun,
      fokus: teks("fokus") as KodFokus,
      peringkat: teks("peringkat") as Peringkat,
      aktiviti: teks("aktiviti"),
      sasaran: teks("sasaran"),
      lokasi: lokasiSel === LAIN ? lokasiLain : lokasiSel,
      pelaksana: teks("pelaksana"),
      perluPpd: f.get("perluPpd") === "on",
      skop: isAdmin ? (f.get("skopPpd") === "on" ? "ppd" : "sektor") : (asal?.skop ?? "sektor"),
      sesi: sesi.map((s) => ({
        ...(s.id ? { id: s.id } : {}),
        jenis: s.jenis,
        mula: `${s.tarikhMula}T${s.jenis === "TEMPOH" ? "00:00" : s.masaMula}`,
        tamat: `${s.tarikhTamat}T${s.jenis === "TEMPOH" ? "23:59" : s.masaTamat}`,
        catatan: s.catatan,
      })),
    };
    mula(async () => {
      const r = await simpanTakwim(badan);
      if (r.ok) onSiap(r.segerak);
      else setRalat(r.error);
    });
  }

  const had = { min: `${tahun}-01-01`, max: `${tahun}-12-31` };

  return (
    <form onSubmit={hantar} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="tk-aktiviti">Aktiviti</label>
        <input id="tk-aktiviti" name="aktiviti" className="input" required maxLength={300} defaultValue={asal?.aktiviti} />
      </div>
      <div>
        <label className="label" htmlFor="tk-fokus">Fokus</label>
        <select id="tk-fokus" name="fokus" className="input" defaultValue={asal?.fokus ?? FOKUS[0].kod}>
          {FOKUS.map((f) => (
            <option key={f.kod} value={f.kod}>{f.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="tk-peringkat">Peringkat</label>
        <select id="tk-peringkat" name="peringkat" className="input" defaultValue={asal?.peringkat ?? "DAERAH"}>
          {PERINGKAT.map((p) => (
            <option key={p} value={p}>{LABEL_PERINGKAT[p]}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="tk-sasaran">Sasaran</label>
        <input id="tk-sasaran" name="sasaran" className="input" maxLength={300} defaultValue={asal?.sasaran} />
      </div>
      <div>
        <label className="label" htmlFor="tk-pelaksana">Penceramah / J&amp;J</label>
        <input id="tk-pelaksana" name="pelaksana" className="input" maxLength={200} defaultValue={asal?.pelaksana ?? "USTP"} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="tk-lokasi">Lokasi</label>
        <div className="grid gap-2 sm:grid-cols-2">
          <select id="tk-lokasi" className="input" value={lokasiSel} onChange={(e) => setLokasiSel(e.target.value)}>
            {[...LOKASI, LAIN].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          {lokasiSel === LAIN ? (
            <input
              className="input"
              value={lokasiLain}
              onChange={(e) => setLokasiLain(e.target.value)}
              maxLength={200}
              placeholder="Taip lokasi"
              aria-label="Lokasi lain"
            />
          ) : null}
        </div>
        {tempahBilik ? (
          <p className="mt-1 text-xs text-graphite">{lokasiSel} akan ditempah secara automatik di Sentra.</p>
        ) : null}
      </div>

      <fieldset className="space-y-3 sm:col-span-2">
        <legend className="label">Tarikh</legend>
        {sesi.map((s, i) => (
          <div key={s.kunci} className="space-y-3 rounded-lg border border-fog p-3">
            <div className="flex items-center justify-between gap-2">
              <select
                className="input h-10 w-auto"
                value={s.jenis}
                onChange={(e) => ubah(s.kunci, { jenis: e.target.value as BarisSesi["jenis"] })}
                aria-label={`Jenis tarikh ${i + 1}`}
              >
                <option value="TARIKH">Tarikh tertentu</option>
                <option value="TEMPOH">Tempoh berterusan</option>
              </select>
              {sesi.length > 1 ? (
                <button
                  type="button"
                  className="h-10 px-2 text-sm font-medium text-bloom-deep hover:underline"
                  onClick={() => setSesi((v) => v.filter((x) => x.kunci !== s.kunci))}
                >
                  Buang
                </button>
              ) : null}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["Mula", "tarikhMula", "masaMula"],
                  ["Tamat", "tarikhTamat", "masaTamat"],
                ] as const
              ).map(([label, kt, km]) => (
                <div key={kt} className="flex gap-2">
                  <label className="min-w-0 flex-1">
                    <span className="label">{label}</span>
                    <input
                      type="date"
                      className="input px-2"
                      required
                      {...had}
                      min={kt === "tarikhTamat" ? s.tarikhMula || had.min : had.min}
                      value={s[kt]}
                      onChange={(e) =>
                        // "Tamat" ikut "Mula" apabila mula ditukar, seperti di Sentra.
                        ubah(s.kunci, kt === "tarikhMula" && s.jenis === "TARIKH"
                          ? { tarikhMula: e.target.value, tarikhTamat: e.target.value }
                          : { [kt]: e.target.value })
                      }
                    />
                  </label>
                  {s.jenis === "TARIKH" ? (
                    <label className="w-32 shrink-0">
                      <span className="label">Masa</span>
                      <input
                        type="time"
                        className="input px-2"
                        required
                        value={s[km]}
                        onChange={(e) => ubah(s.kunci, { [km]: e.target.value })}
                      />
                    </label>
                  ) : null}
                </div>
              ))}
            </div>
            <input
              className="input"
              value={s.catatan}
              onChange={(e) => ubah(s.kunci, { catatan: e.target.value })}
              maxLength={120}
              placeholder="Catatan tarikh ini (pilihan) — cth. Bil. 1/2027, CoE Sitiawan"
              aria-label={`Catatan tarikh ${i + 1}`}
            />
            {s.jenis === "TEMPOH" ? (
              <p className="text-xs text-graphite">Hanya dipapar di NEXa; tidak dihantar ke Sentra.</p>
            ) : null}
          </div>
        ))}
        <button
          type="button"
          className="btn-outline-ink btn-sm"
          disabled={sesi.length >= 24}
          onClick={() => setSesi((v) => [...v, sesiKosong()])}
        >
          Tambah tarikh
        </button>
      </fieldset>

      <div className="space-y-3 text-sm sm:col-span-2">
        <label className="flex items-start gap-2">
          <input type="checkbox" name="perluPpd" className="mt-0.5 h-4 w-4" defaultChecked={asal?.perluPpd} />
          <span>
            <span className="font-medium">Perlu kehadiran Tuan PPD</span>
            <span className="block text-graphite">Masuk ke takwim Tuan PPD di Sentra secara automatik.</span>
          </span>
        </label>
        {isAdmin ? (
          <label className="flex items-start gap-2">
            <input type="checkbox" name="skopPpd" className="mt-0.5 h-4 w-4" defaultChecked={asal?.skop === "ppd"} />
            <span>
              <span className="font-medium">Aktiviti seluruh PPD</span>
              <span className="block text-graphite">Dipapar dalam takwim semua sektor di Sentra.</span>
            </span>
          </label>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-fog pt-4 sm:col-span-2">
        <button type="submit" className="btn-ink" disabled={menyimpan}>
          {menyimpan ? "Menyimpan…" : "Simpan"}
        </button>
        <button type="button" className="btn-outline-ink" onClick={onBatal} disabled={menyimpan}>
          Batal
        </button>
        {ralat ? (
          <p className="text-sm font-medium text-bloom-deep" role="alert">{ralat}</p>
        ) : null}
      </div>
    </form>
  );
}
