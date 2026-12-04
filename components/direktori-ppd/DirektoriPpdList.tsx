"use client";

import { useMemo, useState } from "react";
import { normalizeMalaysianMobile } from "@/lib/direktori/config";
import type { DirektoriPpdItem } from "@/lib/direktori-ppd/queries";

const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Butang hubungi. Telefon: dua butang sama lebar, tinggi 44px (sasaran sentuh); md+: butang kecil sebaris.
 */
function ButangHubungi({ telefon }: { telefon: string }) {
  const mobile = normalizeMalaysianMobile(telefon);
  const digits = telefon.replace(/\D/g, "");
  const kelas = "btn-outline-ink min-w-0 flex-1 px-3 md:h-9 md:flex-none md:px-4 md:text-xs";
  return (
    <div className="mt-3 flex gap-2 md:mt-0 md:w-52 md:shrink-0 md:justify-end">
      <a href={`tel:${mobile ? `+${mobile}` : digits}`} className={kelas}>Telefon</a>
      {mobile && (
        <a href={`https://wa.me/${mobile}`} target="_blank" rel="noopener noreferrer" className={kelas}>
          WhatsApp
        </a>
      )}
    </div>
  );
}

export default function DirektoriPpdList({ rows }: { rows: DirektoriPpdItem[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = norm(query);
    if (!q) return rows;
    const digits = query.replace(/\D/g, "");
    return rows.filter((r) => {
      if (norm(`${r.nama} ${r.gred} ${r.jawatan}`).includes(q)) return true;
      return digits.length >= 3 && r.telefon.replace(/\D/g, "").includes(digits);
    });
  }, [rows, query]);

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="carian-direktori-ppd" className="label">Cari pegawai</label>
        <input
          id="carian-direktori-ppd"
          className="input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nama, jawatan, gred atau no. telefon"
          autoComplete="off"
        />
      </div>
      <p className="text-sm text-graphite" aria-live="polite">
        {filtered.length} daripada {rows.length} pegawai
      </p>
      {filtered.length === 0 ? (
        <div className="card p-6 text-sm text-graphite">Tiada pegawai sepadan.</div>
      ) : (
        <ul className="card divide-y divide-fog">
          {filtered.map((r) => (
            <li key={r.id} className="px-4 py-4 md:flex md:items-center md:gap-6">
              <div className="min-w-0 md:flex-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 break-words font-semibold text-ink">{r.nama}</p>
                  {r.gred && <span className="status-badge mt-0.5 shrink-0 whitespace-nowrap">{r.gred}</span>}
                </div>
                <p className="mt-0.5 break-words text-sm text-graphite">{r.jawatan || "—"}</p>
                <p className="mt-1 break-words text-sm tabular-nums text-graphite">{r.telefon || "Tiada no. telefon"}</p>
              </div>
              {r.telefon ? <ButangHubungi telefon={r.telefon} /> : <div className="hidden md:block md:w-52 md:shrink-0" aria-hidden />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
