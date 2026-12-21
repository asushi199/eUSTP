"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  bukaSesiPss,
  kemaskiniTarikhSesiPss,
  padamSesiPss,
  tambahSesiPss,
  tutupSesiPss,
} from "@/lib/actions/kunjung-bantu-pss";
import {
  LABEL_PUSINGAN,
  LABEL_STATUS_SESI,
  PUSINGAN,
  kodSesi,
  labelSesi,
  labelTarikh,
  type Pusingan,
  type SesiPss,
} from "@/lib/kunjung-bantu-pss/instrumen";

type Baris = SesiPss & { rekod: number; draf: number };

type Props = { sesi: Baris[]; hariIni: string };

/** Cadangan sesi seterusnya selepas sesi terkini (atau tahun depan jika tiada). */
function cadanganSeterusnya(sesi: Baris[], hariIni: string): { tahun: number; pusingan: Pusingan } {
  const t = sesi[0];
  if (!t) {
    const tahun = Number(hariIni.slice(0, 4));
    return Number(hariIni.slice(5, 7)) >= 10
      ? { tahun: tahun + 1, pusingan: "AWAL" }
      : { tahun, pusingan: Number(hariIni.slice(5, 7)) <= 6 ? "AWAL" : "AKHIR" };
  }
  return t.pusingan === "AWAL" ? { tahun: t.tahun, pusingan: "AKHIR" } : { tahun: t.tahun + 1, pusingan: "AWAL" };
}

export default function TetapanSesiPss({ sesi, hariIni }: Props) {
  const router = useRouter();
  const cadangan = cadanganSeterusnya(sesi, hariIni);
  const [tahun, setTahun] = useState(String(cadangan.tahun));
  const [pusingan, setPusingan] = useState<Pusingan>(cadangan.pusingan);
  const [tarikhMula, setTarikhMula] = useState("");
  const [tarikhAkhir, setTarikhAkhir] = useState("");
  const [bukaTerus, setBukaTerus] = useState(true);
  const [ralat, setRalat] = useState<string | null>(null);
  const [mesej, setMesej] = useState<string | null>(null);
  const [sunting, setSunting] = useState<string | null>(null);
  const [tarikhSunting, setTarikhSunting] = useState({ mula: "", akhir: "" });
  const [sibuk, mula] = useTransition();
  const dibuka = sesi.find((s) => s.status === "DIBUKA") ?? null;

  function jalan(fn: () => Promise<{ ok: boolean; error?: string }>, berjaya: string) {
    setRalat(null);
    setMesej(null);
    mula(async () => {
      const r = await fn();
      if (!r.ok) {
        setRalat(r.error ?? "Gagal. Sila cuba semula.");
        return;
      }
      setMesej(berjaya);
      setSunting(null);
      router.refresh();
    });
  }

  function tambah() {
    const kod = kodSesi(Number(tahun), pusingan);
    jalan(
      () => tambahSesiPss({ tahun, pusingan, tarikhMula, tarikhAkhir, buka: bukaTerus }),
      bukaTerus ? `${labelSesi(kod)} ditambah dan dibuka.` : `${labelSesi(kod)} ditambah (ditutup).`,
    );
  }

  function buka(s: Baris) {
    const nota = dibuka && dibuka.kod !== s.kod ? ` ${labelSesi(dibuka.kod)} akan ditutup.` : "";
    if (!window.confirm(`Buka ${labelSesi(s.kod)} untuk GPM?${nota}`)) return;
    jalan(() => bukaSesiPss(s.kod), `${labelSesi(s.kod)} dibuka.`);
  }

  function tutup(s: Baris) {
    if (!window.confirm(`Tutup ${labelSesi(s.kod)}? GPM tidak lagi boleh menghantar rekod baharu.`)) return;
    jalan(() => tutupSesiPss(s.kod), `${labelSesi(s.kod)} ditutup.`);
  }

  function padam(s: Baris) {
    if (!window.confirm(`Padam ${labelSesi(s.kod)} daripada senarai?`)) return;
    jalan(() => padamSesiPss(s.kod), `${labelSesi(s.kod)} dipadam.`);
  }

  return (
    <div className="mt-6 space-y-6">
      {ralat ? (
        <p className="card border-2 border-bloom-deep p-4 text-sm text-bloom-deep" role="alert">
          {ralat}
        </p>
      ) : null}
      {mesej ? (
        <p className="card p-4 text-sm text-ink" role="status">
          {mesej}
        </p>
      ) : null}

      <div className="card p-5">
        <p className="text-sm text-graphite">Sesi yang dibuka sekarang</p>
        {dibuka ? (
          <p className="mt-1 text-lg font-semibold text-ink">
            {labelSesi(dibuka.kod)}
            {dibuka.tarikhAkhir ? (
              <span className="ml-2 text-sm font-normal text-graphite">
                · tarikh akhir {labelTarikh(dibuka.tarikhAkhir)}
                {dibuka.tarikhAkhir < hariIni ? " (sudah lepas — tutup jika semua sudah menghantar)" : ""}
              </span>
            ) : null}
          </p>
        ) : (
          <p className="mt-1 text-lg font-semibold text-ink">Tiada — GPM belum boleh mengisi borang</p>
        )}
      </div>

      <section className="card p-5">
        <h2 className="text-lg font-semibold text-ink">Tambah sesi</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div>
            <label className="label" htmlFor="sesi-tahun">
              Tahun
            </label>
            <input
              id="sesi-tahun"
              className="input"
              inputMode="numeric"
              value={tahun}
              onChange={(e) => setTahun(e.target.value.replace(/\D/g, "").slice(0, 4))}
            />
          </div>
          <div>
            <label className="label" htmlFor="sesi-pusingan">
              Pusingan
            </label>
            <select
              id="sesi-pusingan"
              className="input"
              value={pusingan}
              onChange={(e) => setPusingan(e.target.value as Pusingan)}
            >
              {PUSINGAN.map((p) => (
                <option key={p} value={p}>
                  {LABEL_PUSINGAN[p]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="sesi-mula">
              Tarikh mula (pilihan)
            </label>
            <input
              id="sesi-mula"
              type="date"
              className="input"
              value={tarikhMula}
              onChange={(e) => setTarikhMula(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="sesi-akhir">
              Tarikh akhir (pilihan)
            </label>
            <input
              id="sesi-akhir"
              type="date"
              className="input"
              value={tarikhAkhir}
              onChange={(e) => setTarikhAkhir(e.target.value)}
            />
          </div>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={bukaTerus} onChange={(e) => setBukaTerus(e.target.checked)} />
          Terus buka sesi ini untuk GPM{dibuka ? ` (${labelSesi(dibuka.kod)} akan ditutup)` : ""}
        </label>
        <button type="button" className="btn-primary mt-4" disabled={sibuk || tahun.length !== 4} onClick={tambah}>
          {sibuk ? "Menyimpan…" : "Tambah sesi"}
        </button>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-ink">Semua sesi</h2>
        <ul className="card mt-3 divide-y divide-fog overflow-hidden">
          {sesi.length === 0 ? (
            <li className="p-5 text-sm text-graphite">Belum ada sesi. Tambah sesi di atas.</li>
          ) : (
            sesi.map((s) => (
              <li key={s.kod} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">
                    {labelSesi(s.kod)}
                    <span className="status-badge ml-2 align-middle">
                      <span
                        className={`status-dot ${s.status === "DIBUKA" ? "bg-primary" : "bg-steel"}`}
                        aria-hidden
                      />
                      {LABEL_STATUS_SESI[s.status]}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-graphite">
                    {s.tarikhMula || s.tarikhAkhir
                      ? `${labelTarikh(s.tarikhMula) || "—"} hingga ${labelTarikh(s.tarikhAkhir) || "—"} · `
                      : ""}
                    {s.rekod} sudah menghantar · {s.draf} draf ·{" "}
                    <Link
                      href={`/admin/kunjung-bantu-pss?sesi=${encodeURIComponent(s.kod)}`}
                      className="underline hover:text-ink"
                    >
                      Lihat laporan
                    </Link>
                  </p>
                  {sunting === s.kod ? (
                    <div className="mt-3 flex flex-wrap items-end gap-3">
                      <div>
                        <label className="label" htmlFor={`mula-${s.kod}`}>
                          Tarikh mula
                        </label>
                        <input
                          id={`mula-${s.kod}`}
                          type="date"
                          className="input"
                          value={tarikhSunting.mula}
                          onChange={(e) => setTarikhSunting((t) => ({ ...t, mula: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="label" htmlFor={`akhir-${s.kod}`}>
                          Tarikh akhir
                        </label>
                        <input
                          id={`akhir-${s.kod}`}
                          type="date"
                          className="input"
                          value={tarikhSunting.akhir}
                          onChange={(e) => setTarikhSunting((t) => ({ ...t, akhir: e.target.value }))}
                        />
                      </div>
                      <button
                        type="button"
                        className="btn-ink"
                        disabled={sibuk}
                        onClick={() =>
                          jalan(
                            () =>
                              kemaskiniTarikhSesiPss({
                                kod: s.kod,
                                tarikhMula: tarikhSunting.mula,
                                tarikhAkhir: tarikhSunting.akhir,
                              }),
                            `Tarikh ${labelSesi(s.kod)} dikemas kini.`,
                          )
                        }
                      >
                        Simpan
                      </button>
                      <button type="button" className="btn-outline-ink" onClick={() => setSunting(null)}>
                        Batal
                      </button>
                    </div>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {s.status === "DIBUKA" ? (
                    <button type="button" className="btn-outline-ink" disabled={sibuk} onClick={() => tutup(s)}>
                      Tutup
                    </button>
                  ) : (
                    <button type="button" className="btn-ink" disabled={sibuk} onClick={() => buka(s)}>
                      Buka
                    </button>
                  )}
                  {sunting !== s.kod ? (
                    <button
                      type="button"
                      className="btn-outline-ink"
                      disabled={sibuk}
                      onClick={() => {
                        setSunting(s.kod);
                        setTarikhSunting({ mula: s.tarikhMula ?? "", akhir: s.tarikhAkhir ?? "" });
                      }}
                    >
                      Tarikh
                    </button>
                  ) : null}
                  {s.status === "DITUTUP" && s.rekod + s.draf === 0 ? (
                    <button type="button" className="btn-outline-ink" disabled={sibuk} onClick={() => padam(s)}>
                      Padam
                    </button>
                  ) : null}
                </div>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
