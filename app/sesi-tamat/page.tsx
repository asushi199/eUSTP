import type { Metadata } from "next";
import KeLogMasuk from "./KeLogMasuk";

export const metadata: Metadata = { title: "Sesi tamat — NEXa Manjung", robots: { index: false } };

/**
 * Destinasi requireUser() apabila tiada sesi sah. Mesti halaman (bukan route handler): redirect
 * daripada server action ke route handler memaparkan skrin kosong.
 */
export default function SesiTamatPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cloud px-4">
      <div className="card max-w-sm p-8 text-center">
        <h1 className="text-xl font-semibold">Sesi telah tamat</h1>
        <p className="mt-2 text-sm text-graphite">Anda akan dibawa ke halaman log masuk.</p>
        <KeLogMasuk />
      </div>
    </main>
  );
}
