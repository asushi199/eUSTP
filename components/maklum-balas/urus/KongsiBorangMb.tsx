"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import SalinTeks from "@/components/maklum-balas/SalinTeks";
import { urusBukaTutupMb } from "@/lib/actions/maklum-balas-urus";
import { mesejPautanSekolah } from "@/lib/maklum-balas/mesej";

type Syarat = { label: string; ok: boolean };

/** Buka/tutup borang + pautan sekolah, QR dan mesej hebahan. */
export default function KongsiBorangMb({
  token,
  terbuka,
  digantung,
  urlIsi,
  qr,
  tajuk,
  sektor,
  tarikhTutup,
  syarat,
}: {
  token: string;
  terbuka: boolean;
  digantung: boolean;
  urlIsi: string;
  qr: string;
  tajuk: string;
  sektor: string;
  tarikhTutup: string | null;
  syarat: Syarat[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const sedia = syarat.every((s) => s.ok);

  function togol(buka: boolean) {
    if (!buka && !window.confirm("Tutup borang? Sekolah tidak lagi boleh menghantar atau mengemaskini.")) return;
    setError(null);
    startTransition(async () => {
      const res = await urusBukaTutupMb(token, buka);
      if (!res.ok) {
        setError(res.error ?? "Gagal.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <section className="card space-y-4 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">
              {digantung ? "Borang digantung oleh USTP" : terbuka ? "Borang dibuka kepada sekolah" : "Borang belum dibuka"}
            </h2>
            <p className="mt-1 text-sm text-graphite">
              {terbuka
                ? "Sekolah boleh mengisi dan mengemaskini sehingga tarikh tutup."
                : "Lengkapkan semua syarat di bawah, kemudian buka borang."}
            </p>
          </div>
          {!digantung ? (
            terbuka ? (
              <button type="button" className="btn-outline-ink shrink-0" disabled={pending} onClick={() => togol(false)}>
                Tutup borang
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary shrink-0"
                disabled={pending || !sedia}
                onClick={() => togol(true)}
              >
                {pending ? "Membuka…" : "Buka borang"}
              </button>
            )
          ) : null}
        </div>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {syarat.map((s) => (
            <li key={s.label} className="flex items-center gap-2">
              <span
                aria-hidden
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                  s.ok ? "bg-ink text-white" : "border border-steel text-graphite"
                }`}
              >
                {s.ok ? "✓" : ""}
              </span>
              <span className={s.ok ? "text-ink" : "text-graphite"}>{s.label}</span>
            </li>
          ))}
        </ul>
        {error ? <p className="text-sm text-bloom-deep">{error}</p> : null}
      </section>

      <section className="card grid gap-6 p-6 md:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Pautan untuk sekolah</h2>
          <SalinTeks
            id="mb-url-isi"
            label="Pautan borang"
            nilai={urlIsi}
            keterangan={terbuka ? undefined : "Sekolah akan melihat notis \"belum dibuka\" sehingga borang dibuka."}
          />
          <SalinTeks
            id="mb-mesej-sekolah"
            label="Mesej hebahan (WhatsApp)"
            nilai={mesejPautanSekolah({ tajuk: tajuk || "(tajuk)", sektor, urlIsi, tarikhTutup })}
            berbilang
            butang="Salin mesej"
          />
        </div>
        <figure className="flex flex-col items-center gap-2">
          <img src={qr} alt="Kod QR pautan borang sekolah" className="h-44 w-44 rounded-md border hairline" />
          <a href={qr} download="qr-maklum-balas.png" className="text-sm text-graphite underline hover:text-ink">
            Muat turun QR
          </a>
        </figure>
      </section>
    </div>
  );
}
