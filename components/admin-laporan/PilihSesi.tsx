"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/**
 * Pilihan sesi (pusingan) — terus di bawah tajuk, kerana seluruh halaman bergantung padanya.
 * Bertukar serta-merta (tiada butang Tapis).
 */
export default function PilihSesi({
  nilai,
  pilihan,
  asas,
}: {
  nilai: string;
  pilihan: { kod: string; label: string }[];
  /** Laluan halaman, cth. `/admin/kunjung-bantu-pss`. */
  asas: string;
}) {
  const router = useRouter();
  const [sibuk, mulakan] = useTransition();
  return (
    <label className="block">
      <span className="sr-only">Sesi</span>
      <select
        value={nilai}
        disabled={sibuk}
        onChange={(e) => {
          const kod = e.target.value;
          mulakan(() => router.push(`${asas}?sesi=${encodeURIComponent(kod)}`, { scroll: false }));
        }}
        className="input font-semibold sm:max-w-xs disabled:opacity-60"
      >
        {pilihan.map((p) => (
          <option key={p.kod} value={p.kod}>
            {p.label}
          </option>
        ))}
      </select>
    </label>
  );
}
