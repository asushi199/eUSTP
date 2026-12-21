"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import DpdAnalisisView from "@/components/laporan/DpdAnalisisView";
import { loadDpdAnalisis } from "@/lib/actions/laporan-stats";
import type { DpdAnalisisData } from "@/lib/stats/dpd";

/**
 * Kandungan modal "Laporan DPD" dalam CoE Analytics halaman utama.
 * Dimuat malas melalui `next/dynamic` supaya carta recharts tidak dimasukkan
 * ke dalam bundle awal halaman utama.
 */
export default function DpdExplore({
  initialYear,
  years,
}: {
  initialYear: number;
  years: number[];
}) {
  const [selectedYear, setSelectedYear] = useState(initialYear);
  const [cache, setCache] = useState<Record<number, DpdAnalisisData>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchYear(year: number) {
    if (cache[year]) {
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await loadDpdAnalisis(year);
      if (!result) {
        setError("Data DPD bagi tahun ini tidak tersedia.");
        return;
      }
      setCache((prev) => ({ ...prev, [year]: result }));
    } catch {
      setError("Analisis DPD tidak dapat dimuatkan buat masa ini. Sila cuba semula.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchYear(initialYear);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialYear]);

  function handleYearChange(nextYear: number) {
    setSelectedYear(nextYear);
    void fetchYear(nextYear);
  }

  const activeData = cache[selectedYear] ?? Object.values(cache)[0] ?? null;

  if (!activeData) {
    if (error) {
      return (
        <div className="mt-4 rounded-lg border border-fog bg-cloud/50 p-5 text-sm text-graphite">
          <p>{error}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void fetchYear(selectedYear)}
              className="btn-outline-ink btn-sm"
            >
              Cuba semula
            </button>
            <Link href={`/laporan-dpd?tahun=${selectedYear}`} className="btn-outline-ink btn-sm">
              Buka Laporan DPD
            </Link>
          </div>
        </div>
      );
    }
    return <p className="mt-4 text-sm text-graphite">Memuatkan analisis DPD…</p>;
  }

  return (
    <div className="mt-4">
      {error ? (
        <p className="mb-3 rounded-md border border-fog bg-cloud/60 px-3 py-2 text-xs text-graphite">
          {error}
        </p>
      ) : null}
      <DpdAnalisisView
        key={activeData.tahun}
        data={activeData}
        years={years}
        selectedYear={selectedYear}
        onYearChange={handleYearChange}
        loading={loading}
        action={
          <Link
            href={`/laporan-dpd?tahun=${selectedYear}`}
            className="btn-outline-ink btn-sm shrink-0"
          >
            Buka Laporan DPD
          </Link>
        }
      />
    </div>
  );
}
