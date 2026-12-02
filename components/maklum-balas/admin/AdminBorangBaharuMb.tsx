"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { adminCiptaBorangMb } from "@/lib/actions/maklum-balas-admin";
import type { PegawaiPilihan } from "@/lib/direktori-ppd/sektor";
import MedanHadMb, { type NilaiHad } from "./MedanHadMb";
import PautanBaharuMb from "./PautanBaharuMb";

type Hasil = { token: string; nilai: NilaiHad };

/** Borang USTP: cipta borang baharu untuk satu sektor + papar pautan urus sekali. */
export default function AdminBorangBaharuMb({
  baseUrl,
  pegawaiPilihan,
  awal,
  hariIni,
  tarikhMaksMuktamad,
}: {
  baseUrl: string;
  pegawaiPilihan: PegawaiPilihan[];
  awal: NilaiHad;
  hariIni: string;
  tarikhMaksMuktamad: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [kunci, setKunci] = useState(0);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const nilai: NilaiHad = {
      sektor: String(fd.get("sektor") ?? "").trim(),
      pegawai: String(fd.get("pegawai") ?? "").trim(),
      tujuan: String(fd.get("tujuan") ?? "").trim(),
      hadItem: Number(fd.get("hadItem") ?? awal.hadItem),
      tarikhTutupMaks: String(fd.get("tarikhTutupMaks") ?? ""),
      bolehGambar: fd.get("bolehGambar") === "yes",
    };
    startTransition(async () => {
      const res = await adminCiptaBorangMb(fd);
      if (!res.ok || !res.token) {
        setError(res.error ?? "Gagal mencipta borang.");
        return;
      }
      setHasil({ token: res.token, nilai });
      router.refresh();
    });
  }

  if (hasil) {
    return (
      <div className="space-y-4">
        <PautanBaharuMb baseUrl={baseUrl} token={hasil.token} {...hasil.nilai} />
        <button
          type="button"
          className="btn-outline-ink"
          onClick={() => {
            setHasil(null);
            setKunci((k) => k + 1);
          }}
        >
          Cipta borang lain
        </button>
      </div>
    );
  }

  return (
    <form key={kunci} onSubmit={onSubmit} className="card space-y-5 p-6">
      <div>
        <h2 className="text-lg font-semibold">Jana pautan urus baharu</h2>
        <p className="mt-1 text-sm text-graphite">
          Satu pautan = satu borang. Sektor perlu memohon pautan baharu bagi setiap kali penggunaan.
        </p>
      </div>
      <MedanHadMb
        awal={awal}
        pegawaiPilihan={pegawaiPilihan}
        hariIni={hariIni}
        tarikhMaksMuktamad={tarikhMaksMuktamad}
      />
      {error ? <p className="text-sm text-bloom-deep">{error}</p> : null}
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Menjana…" : "Jana pautan urus"}
      </button>
    </form>
  );
}
