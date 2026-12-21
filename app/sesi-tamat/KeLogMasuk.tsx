"use client";

import { useEffect } from "react";

const KELUAR = "/sesi-tamat/keluar";

/** Muatan penuh (bukan router) supaya kuki lama dibuang dan cache halaman admin dikosongkan. */
export default function KeLogMasuk() {
  useEffect(() => window.location.replace(KELUAR), []);
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href={KELUAR} className="btn-ink mt-5 w-full">
      Log masuk semula
    </a>
  );
}
