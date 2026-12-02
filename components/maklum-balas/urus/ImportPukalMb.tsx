"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { urusImportItemMb } from "@/lib/actions/maklum-balas-urus";
import { SASARAN_MB_LABEL } from "@/lib/maklum-balas/enums";
import {
  CONTOH_TEMPLAT,
  LAJUR_TEMPLAT,
  pecahTampal,
  tafsirJadualItem,
  type HasilImport,
} from "@/lib/maklum-balas/import-item";

type Props = {
  token: string;
  bilSediaAda: number;
  hadItem: number;
  adaJawapan: boolean;
  kodSekolah: string[];
};

/** Baca .xlsx / .xls / .csv di pelayar → jadual teks (helaian pertama). */
async function bacaFail(fail: File): Promise<string[][]> {
  const XLSX = await import("xlsx");
  const csv = /\.csv$/i.test(fail.name) || fail.type === "text/csv";
  const wb = csv
    ? XLSX.read((await fail.text()).replace(/^﻿/, ""), { type: "string" })
    : XLSX.read(new Uint8Array(await fail.arrayBuffer()), { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0] ?? ""];
  if (!ws) return [];
  return XLSX.utils.sheet_to_json<string[]>(ws, { header: 1, defval: "", raw: false, blankrows: false });
}

async function muatTurunTemplat() {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.aoa_to_sheet([[...LAJUR_TEMPLAT], ...CONTOH_TEMPLAT]);
  ws["!cols"] = [{ wch: 6 }, { wch: 60 }, { wch: 45 }, { wch: 35 }, { wch: 10 }, { wch: 24 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Perkara");
  XLSX.writeFile(wb, "templat-perkara-maklum-balas.xlsx");
}

/** Import pukal perkara: templat Excel, muat naik fail atau tampal dari Excel/Sheets → pratonton → simpan. */
export default function ImportPukalMb({ token, bilSediaAda, hadItem, adaJawapan, kodSekolah }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [buka, setBuka] = useState(false);
  const [tampal, setTampal] = useState("");
  const [jadual, setJadual] = useState<string[][] | null>(null);
  const [namaFail, setNamaFail] = useState("");
  const [mod, setMod] = useState<"tambah" | "ganti">("tambah");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const kodSah = useMemo(() => new Set(kodSekolah), [kodSekolah]);

  const hasil: HasilImport | null = useMemo(() => {
    if (!jadual) return null;
    return tafsirJadualItem(jadual, { bilMula: mod === "ganti" ? 0 : bilSediaAda, kodSah });
  }, [jadual, mod, bilSediaAda, kodSah]);

  const jumlahSelepas = (mod === "ganti" ? 0 : bilSediaAda) + (hasil?.items.length ?? 0);
  const lebihHad = jumlahSelepas > hadItem;

  async function pilihFail(f: File | undefined) {
    setError(null);
    setOk(null);
    if (!f) return;
    try {
      const rows = await bacaFail(f);
      setJadual(rows);
      setNamaFail(f.name);
      setTampal("");
    } catch {
      setError("Fail tidak dapat dibaca. Pastikan fail .xlsx atau .csv.");
    }
  }

  function simpan() {
    if (!hasil || hasil.items.length === 0 || hasil.ralat.length > 0 || lebihHad) return;
    if (mod === "ganti" && !window.confirm("Gantikan SEMUA perkara sedia ada dengan senarai ini?")) return;
    setError(null);
    startTransition(async () => {
      const res = await urusImportItemMb(token, { mod, items: hasil.items.map((b) => b.item) });
      if (!res.ok) {
        setError(res.error ?? "Gagal mengimport.");
        return;
      }
      setOk(`${res.bil ?? hasil.items.length} perkara diimport.`);
      setBuka(false);
      setMod("tambah");
      setJadual(null);
      setTampal("");
      setNamaFail("");
      router.refresh();
    });
  }

  if (!buka) {
    return (
      <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-ink">Import pukal dari Excel</p>
          <p className="mt-1 text-sm text-graphite">
            Muat naik fail .xlsx / .csv, atau salin-tampal terus baris dari Excel / Google Sheets.
          </p>
          {ok ? (
            <p className="mt-1 text-sm font-medium text-ink" role="status">
              {ok}
            </p>
          ) : null}
        </div>
        <button type="button" className="btn-outline-ink shrink-0" onClick={() => setBuka(true)}>
          Import pukal
        </button>
      </div>
    );
  }

  return (
    <section className="card space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Import pukal</h3>
          <p className="mt-1 text-sm text-graphite">
            Lajur: <span className="font-medium text-charcoal">{LAJUR_TEMPLAT.join(" · ")}</span>. Hanya{" "}
            <span className="font-medium text-charcoal">Perkara</span> wajib. Sasaran: SEMUA / SR / SM / SJK (kosong =
            semua). Kod sekolah khusus dipisah koma.
          </p>
        </div>
        <button type="button" className="btn-outline-ink btn-sm" onClick={() => void muatTurunTemplat()}>
          Muat turun templat Excel
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label className="label" htmlFor="mb-import-fail">
            1. Muat naik fail
          </label>
          <input
            id="mb-import-fail"
            type="file"
            accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            className="input"
            onChange={(e) => void pilihFail(e.target.files?.[0])}
          />
          {namaFail ? <p className="mt-1 text-xs text-graphite">Dibaca: {namaFail}</p> : null}
        </div>
        <div>
          <label className="label" htmlFor="mb-import-tampal">
            atau tampal dari Excel / Sheets
          </label>
          <textarea
            id="mb-import-tampal"
            className="textarea font-mono text-xs"
            rows={4}
            placeholder={"Pilih sel dalam Excel → Salin → Tampal di sini\n(baris pengepala pilihan)"}
            value={tampal}
            onChange={(e) => {
              setTampal(e.target.value);
              setNamaFail("");
              setOk(null);
              setJadual(e.target.value.trim() ? pecahTampal(e.target.value) : null);
            }}
          />
        </div>
      </div>

      <fieldset>
        <legend className="label">2. Cara import</legend>
        <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="mb-import-mod"
              className="accent-ink"
              checked={mod === "tambah"}
              onChange={() => setMod("tambah")}
            />
            Tambah selepas {bilSediaAda} perkara sedia ada
          </label>
          <label className={`flex items-center gap-2 text-sm ${adaJawapan ? "text-steel" : ""}`}>
            <input
              type="radio"
              name="mb-import-mod"
              className="accent-ink"
              checked={mod === "ganti"}
              disabled={adaJawapan}
              onChange={() => setMod("ganti")}
            />
            Gantikan semua perkara{adaJawapan ? " (tidak boleh — sudah ada jawapan sekolah)" : ""}
          </label>
        </div>
      </fieldset>

      {hasil ? (
        <div className="space-y-3">
          <p className="label">3. Pratonton</p>
          <p className="text-sm text-charcoal">
            {hasil.items.length} perkara sah
            {hasil.ralat.length > 0 ? `, ${hasil.ralat.length} baris bermasalah` : ""}
            {hasil.adaPengepala ? " · baris pengepala dikesan" : " · tiada pengepala (susunan lajur templat)"}
            {" · "}jumlah selepas import {jumlahSelepas} / {hadItem}
          </p>
          {lebihHad ? (
            <p className="text-sm text-bloom-deep">
              Melebihi had {hadItem} perkara. Kurangkan baris atau hubungi USTP untuk menaikkan had.
            </p>
          ) : null}
          {hasil.ralat.length > 0 ? (
            <ul className="space-y-1 rounded-lg border border-bloom-deep/30 bg-white p-4 text-sm text-bloom-deep">
              {hasil.ralat.map((r) => (
                <li key={r.baris}>
                  Baris {r.baris}: {r.mesej}
                </li>
              ))}
            </ul>
          ) : null}
          {hasil.items.length > 0 ? (
            <div className="max-h-80 overflow-auto rounded-lg border hairline">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b hairline text-xs uppercase tracking-wide text-graphite">
                    <th className="px-3 py-2 font-semibold">Bil</th>
                    <th className="px-3 py-2 font-semibold">Perkara</th>
                    <th className="px-3 py-2 font-semibold">Tindakan</th>
                    <th className="px-3 py-2 font-semibold">Sasaran</th>
                  </tr>
                </thead>
                <tbody>
                  {hasil.items.map(({ baris, item }) => (
                    <tr key={baris} className="border-b hairline align-top last:border-0">
                      <td className="px-3 py-2 font-medium">{item.bil}</td>
                      <td className="px-3 py-2">{item.perkara}</td>
                      <td className="px-3 py-2 text-graphite">{item.tindakan || "—"}</td>
                      <td className="px-3 py-2 text-xs text-graphite">
                        {item.sekolahKhusus.length > 0
                          ? item.sekolahKhusus.join(", ")
                          : SASARAN_MB_LABEL[item.sasaran]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="text-sm text-bloom-deep">{error}</p> : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-ink"
          disabled={pending || !hasil || hasil.items.length === 0 || hasil.ralat.length > 0 || lebihHad}
          onClick={simpan}
        >
          {pending ? "Mengimport…" : `Import ${hasil?.items.length ?? 0} perkara`}
        </button>
        <button
          type="button"
          className="btn-outline-ink"
          onClick={() => {
            setBuka(false);
            setJadual(null);
            setTampal("");
            setError(null);
          }}
        >
          Tutup
        </button>
      </div>
    </section>
  );
}
