"use server";

import {
  getDpdAnalisis,
  getDpdAvailableYears,
  type DpdAnalisisData,
} from "@/lib/stats/dpd";
import {
  getPssAnalisis,
  getPssAvailableYears,
  type PssAnalisisData,
} from "@/lib/stats/pss";

/**
 * Muat analisis penuh DPD untuk modal CoE Analytics di halaman utama.
 * Tahun disahkan terhadap senarai tahun tersedia supaya permintaan tidak sah
 * tidak menjana kunci cache atau query pangkalan data tanpa had.
 */
export async function loadDpdAnalisis(year: number): Promise<DpdAnalisisData | null> {
  const years = await getDpdAvailableYears();
  if (!Number.isInteger(year) || !years.includes(year)) return null;
  return getDpdAnalisis(year);
}

/**
 * Muat analisis penuh PSS untuk modal CoE Analytics di halaman utama.
 */
export async function loadPssAnalisis(year: number): Promise<PssAnalisisData | null> {
  const years = await getPssAvailableYears();
  if (!Number.isInteger(year) || !years.includes(year)) return null;
  return getPssAnalisis(year);
}
