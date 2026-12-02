"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  adminGantungBorangMb,
  adminJanaSemulaPautanMb,
  adminKemaskiniBorangMb,
  adminPadamBorangMb,
} from "@/lib/actions/maklum-balas-admin";
import type { PegawaiPilihan } from "@/lib/direktori-ppd/sektor";
import MedanHadMb, { type NilaiHad } from "./MedanHadMb";
import PautanBaharuMb from "./PautanBaharuMb";

/** Kawalan USTP bagi satu borang: had, gantung, jana semula pautan, padam. */
export default function AdminKawalanBorangMb({
  id,
  kodAwam,
  digantung,
  baseUrl,
  nilai,
  pegawaiPilihan,
  hariIni,
  tarikhMaksMuktamad,
}: {
  id: string;
  kodAwam: string;
  digantung: boolean;
  baseUrl: string;
  nilai: NilaiHad;
  pegawaiPilihan: PegawaiPilihan[];
  hariIni: string;
  tarikhMaksMuktamad: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mesej, setMesej] = useState<{ jenis: "ok" | "ralat"; teks: string } | null>(null);
  const [tokenBaharu, setTokenBaharu] = useState<string | null>(null);
  const [sahKod, setSahKod] = useState("");

  function jalan(
    fn: () => Promise<{ ok: boolean; error?: string }>,
    ok: string,
    selepas?: () => void,
  ) {
    setMesej(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setMesej({ jenis: "ralat", teks: res.error ?? "Gagal." });
        return;
      }
      setMesej({ jenis: "ok", teks: ok });
      selepas?.();
      router.refresh();
    });
  }

  function janaSemula() {
    if (!window.confirm("Jana pautan baharu? Pautan urus lama akan berhenti berfungsi.")) return;
    setTokenBaharu(null);
    setMesej(null);
    startTransition(async () => {
      const res = await adminJanaSemulaPautanMb(id);
      if (!res.ok || !res.token) {
        setMesej({ jenis: "ralat", teks: res.error ?? "Gagal." });
        return;
      }
      setTokenBaharu(res.token);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {mesej ? (
        <p
          className={`text-sm ${mesej.jenis === "ok" ? "text-charcoal" : "text-bloom-deep"}`}
          role="status"
        >
          {mesej.teks}
        </p>
      ) : null}

      {tokenBaharu ? <PautanBaharuMb baseUrl={baseUrl} token={tokenBaharu} {...nilai} /> : null}

      <form
        className="card space-y-5 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          jalan(() => adminKemaskiniBorangMb(id, fd), "Had borang disimpan.");
        }}
      >
        <h2 className="text-lg font-semibold">Maklumat & had</h2>
        <MedanHadMb
          awal={nilai}
          pegawaiPilihan={pegawaiPilihan}
          hariIni={hariIni}
          tarikhMaksMuktamad={tarikhMaksMuktamad}
        />
        <button type="submit" className="btn-ink" disabled={pending}>
          Simpan had
        </button>
      </form>

      <section className="card space-y-4 p-6">
        <h2 className="text-lg font-semibold">Kawalan pautan</h2>
        <div className="flex flex-col gap-3 border-b hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-charcoal">
            <span className="font-semibold text-ink">Jana semula pautan urus</span> — pautan lama
            serta-merta tidak sah. Guna jika pautan hilang atau tersebar.
          </p>
          <button type="button" className="btn-outline-ink shrink-0" disabled={pending} onClick={janaSemula}>
            Jana semula pautan
          </button>
        </div>
        <div className="flex flex-col gap-3 border-b hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-charcoal">
            <span className="font-semibold text-ink">{digantung ? "Aktifkan semula" : "Gantung"}</span>{" "}
            —{" "}
            {digantung
              ? "sektor boleh mengurus semula dan membuka borang."
              : "borang ditutup kepada sekolah serta-merta; sektor hanya boleh melihat dan memuat turun keputusan."}
          </p>
          <button
            type="button"
            className="btn-outline-ink shrink-0"
            disabled={pending}
            onClick={() =>
              jalan(
                () => adminGantungBorangMb(id, !digantung),
                digantung ? "Borang diaktifkan semula." : "Borang digantung.",
              )
            }
          >
            {digantung ? "Aktifkan semula" : "Gantung borang"}
          </button>
        </div>
        <div className="space-y-2">
          <p className="text-sm text-charcoal">
            <span className="font-semibold text-bloom-deep">Padam borang</span> — semua perkara, jawapan
            dan draf dipadam kekal. Gambar bukti di Google Drive (folder{" "}
            <span className="font-mono">MaklumBalas/…/{kodAwam}</span>) tidak dipadam. Muat turun CSV
            dahulu jika perlu.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className="input font-mono uppercase sm:max-w-[14rem]"
              placeholder={`Taip ${kodAwam}`}
              aria-label="Taip kod borang untuk mengesahkan pemadaman"
              value={sahKod}
              onChange={(e) => setSahKod(e.target.value.toUpperCase())}
            />
            <button
              type="button"
              className="btn-outline-ink shrink-0 text-bloom-deep"
              disabled={pending || sahKod !== kodAwam}
              onClick={() =>
                jalan(
                  () => adminPadamBorangMb(id, sahKod),
                  "Borang dipadam.",
                  () => router.push("/admin/maklum-balas"),
                )
              }
            >
              Padam kekal
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
