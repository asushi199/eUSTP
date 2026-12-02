"use client";

import { createContext, useContext } from "react";
import type { StatusMb } from "@/lib/maklum-balas/enums";
import type { BorangPembentangan } from "@/lib/maklum-balas/pembentangan";

/** Konteks bersama slaid (navigasi, Spotlight). */
export type KonteksSlaid = {
  /** Maklumat borang (slaid Pembukaan). */
  borang: BorangPembentangan;
  keKunci: (kunci: string) => void;
  /** Slaid sebelum / seterusnya. */
  gerak: (d: number) => void;
  bukaSpot: (perkaraId: string, kod: string) => void;
  /** Semua jawapan satu sekolah (slaid Semua soalan). */
  bukaSekolah: (kod: string) => void;
  /** Perkara & sekolah bagi satu status (kotak status Papan Pemuka). */
  bukaStatus: (status: StatusMb) => void;
  /** URL gambar bukti (lalai: thumbnail Drive). */
  urlFoto: (path: string, sz: number) => string;
};

export const KonteksPentas = createContext<KonteksSlaid | null>(null);

export function usePentas(): KonteksSlaid {
  const k = useContext(KonteksPentas);
  if (!k) throw new Error("usePentas di luar <Pentas>");
  return k;
}
