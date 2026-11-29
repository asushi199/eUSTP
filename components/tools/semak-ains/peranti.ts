"use client";

import { useEffect, useState } from "react";
import { kesanPeranti, type Peranti } from "@/lib/tools/semak-ains/peranti";

/** Peranti semasa; `null` sebelum dipasang (elak hidrasi tidak sepadan — pelayan tiada UA pelayar). */
export function usePeranti(): Peranti | null {
  const [peranti, setPeranti] = useState<Peranti | null>(null);
  useEffect(() => {
    setPeranti(kesanPeranti(navigator.userAgent, navigator.maxTouchPoints || 0));
  }, []);
  return peranti;
}

export function telefon(p: Peranti | null): boolean {
  return !!p && p.jenis !== "komputer";
}

/**
 * Kekalkan skrin hidup semasa `aktif` (membaca / melulus / menolak). Telefon menggantung JavaScript
 * apabila skrin dikunci, jadi tanpa ini proses panjang terhenti di tengah jalan. Kunci dilepaskan
 * oleh pelayar apabila tab tersorok, jadi diminta semula apabila tab kembali kelihatan.
 * Dalam mod tetingkap halaman ini berada dalam iframe: perlukan `allow="screen-wake-lock"`
 * (penanda v11+). Penanda lama / pelayar tanpa sokongan → gagal senyap (tiada kesan lain).
 */
export function useKunciSkrin(aktif: boolean) {
  useEffect(() => {
    if (!aktif || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let kunci: WakeLockSentinel | null = null;
    let tamat = false;
    const minta = async () => {
      if (tamat || document.visibilityState !== "visible" || (kunci && !kunci.released)) return;
      try {
        const k = await navigator.wakeLock.request("screen");
        if (tamat) void k.release().catch(() => {});
        else kunci = k;
      } catch {
        /* Tidak dibenarkan (polisi kebenaran / bateri lemah) — teruskan tanpa kunci. */
      }
    };
    void minta();
    document.addEventListener("visibilitychange", minta);
    return () => {
      tamat = true;
      document.removeEventListener("visibilitychange", minta);
      if (kunci && !kunci.released) void kunci.release().catch(() => {});
    };
  }, [aktif]);
}
