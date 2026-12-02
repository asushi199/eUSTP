"use client";

import { useState } from "react";

type Props = {
  schoolCode: string;
  schoolName?: string | null;
  ticket: string;
  tajuk: string;
  sektor: string;
  urlSemak: string;
};

function teksMemo({ schoolCode, schoolName, ticket, tajuk, sektor, urlSemak }: Props): string {
  return [
    `NEXa Manjung — ${tajuk}`,
    `Maklum balas sekolah (${sektor})`,
    "",
    `Kod sekolah: ${schoolCode || "—"}`,
    schoolName ? `Nama sekolah: ${schoolName}` : null,
    `Nombor tiket: ${ticket || "—"}`,
    "",
    `Semak / kemaskini: ${urlSemak}`,
    "Simpan fail ini. Nombor tiket diperlukan untuk menyemak atau mengemaskini.",
    `Jika hilang, hubungi pegawai ${sektor} — tiada carian awam untuk nombor tiket.`,
  ]
    .filter((l) => l != null)
    .join("\n");
}

/** Salin / muat turun / cetak nombor tiket. */
export default function TiketActionsMb(props: Props) {
  const { schoolCode, ticket } = props;
  const [mesej, setMesej] = useState<string | null>(null);
  const sedia = Boolean(schoolCode && ticket);

  async function salin() {
    if (!sedia) return;
    try {
      await navigator.clipboard.writeText(`${schoolCode} | ${ticket}`);
      setMesej("Disalin ke papan klip.");
    } catch {
      setMesej("Gagal salin. Sila salin nombor tiket secara manual.");
    }
  }

  function muatTurun() {
    if (!sedia) return;
    const blob = new Blob([teksMemo(props)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tiket-maklum-balas-${schoolCode}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setMesej("Fail teks dimuat turun di peranti anda.");
  }

  return (
    <div className="space-y-3 print:hidden">
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primary" disabled={!sedia} onClick={() => void salin()}>
          Salin nombor tiket
        </button>
        <button type="button" className="btn-outline-ink" disabled={!sedia} onClick={muatTurun}>
          Muat turun .txt
        </button>
        <button type="button" className="btn-outline-ink" onClick={() => window.print()}>
          Cetak / simpan PDF
        </button>
      </div>
      {mesej && <p className="text-xs text-graphite">{mesej}</p>}
    </div>
  );
}
