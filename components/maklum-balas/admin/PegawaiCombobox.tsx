"use client";

import { useId, useMemo, useRef, useState } from "react";
import { susunCadanganPegawai, type PegawaiPilihan } from "@/lib/direktori-ppd/sektor";

/**
 * Combobox pegawai: cadangan daripada Direktori PPD (pegawai sektor dipilih didahulukan),
 * tetapi teks bebas dibenarkan — pegawai baharu yang belum ada dalam direktori boleh ditaip terus.
 */
export default function PegawaiCombobox({
  id,
  name,
  senarai,
  sektor,
  nilaiAwal,
  onPilih,
}: {
  id: string;
  name: string;
  senarai: PegawaiPilihan[];
  sektor: string;
  nilaiAwal: string;
  /** Dipanggil apabila pegawai dipilih daripada senarai (bukan semasa menaip). */
  onPilih?: (p: PegawaiPilihan) => void;
}) {
  const [nilai, setNilai] = useState(nilaiAwal);
  const [buka, setBuka] = useState(false);
  const [aktif, setAktif] = useState(-1);
  const listId = useId();
  const tutupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { sektorIni, lain } = useMemo(
    () => susunCadanganPegawai(senarai, sektor, nilai),
    [senarai, sektor, nilai],
  );
  const pilihan = [...sektorIni, ...lain];
  const tepat = senarai.some((p) => p.nama.toLowerCase() === nilai.trim().toLowerCase());

  function pilih(p: PegawaiPilihan) {
    setNilai(p.nama);
    setBuka(false);
    setAktif(-1);
    onPilih?.(p);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setBuka(true);
      setAktif((i) => Math.min(i + 1, pilihan.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAktif((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && buka && aktif >= 0 && pilihan[aktif]) {
      e.preventDefault();
      pilih(pilihan[aktif]);
    } else if (e.key === "Escape") {
      setBuka(false);
    }
  }

  const pilihanLi = (p: PegawaiPilihan, i: number, kunci: string) => (
    <li
      key={kunci}
      id={`${listId}-${i}`}
      role="option"
      aria-selected={i === aktif}
      className={`cursor-pointer px-4 py-2 text-sm ${i === aktif ? "bg-cloud" : "hover:bg-cloud/60"}`}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => pilih(p)}
    >
      <span className="block font-medium text-ink">{p.nama}</span>
      <span className="block text-xs text-graphite">{p.jawatan || "—"}</span>
    </li>
  );

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        className="input"
        required
        maxLength={120}
        autoComplete="off"
        role="combobox"
        aria-expanded={buka && pilihan.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={buka && aktif >= 0 ? `${listId}-${aktif}` : undefined}
        placeholder="Pilih atau taip nama pegawai"
        value={nilai}
        onChange={(e) => {
          setNilai(e.target.value);
          setBuka(true);
          setAktif(-1);
        }}
        onFocus={() => {
          if (tutupTimer.current) clearTimeout(tutupTimer.current);
          setBuka(true);
        }}
        onBlur={() => {
          tutupTimer.current = setTimeout(() => setBuka(false), 120);
        }}
        onKeyDown={onKeyDown}
      />
      {buka && pilihan.length > 0 ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border hairline bg-white py-1 shadow-modal"
        >
          {sektorIni.length > 0 ? (
            <li role="presentation" className="px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-graphite">
              {sektor}
            </li>
          ) : null}
          {sektorIni.map((p, i) => pilihanLi(p, i, `s-${p.nama}-${i}`))}
          {lain.length > 0 && sektorIni.length > 0 ? (
            <li role="presentation" className="border-t hairline px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-graphite">
              Pegawai lain
            </li>
          ) : null}
          {lain.map((p, j) => pilihanLi(p, sektorIni.length + j, `l-${p.nama}-${j}`))}
        </ul>
      ) : null}
      <p className="mt-1 text-xs text-graphite">
        {nilai.trim() && !tepat
          ? "Nama tiada dalam Direktori PPD — akan disimpan seperti ditaip (pegawai baharu)."
          : "Pilih daripada Direktori PPD, atau taip nama jika pegawai baharu."}
      </p>
    </div>
  );
}
