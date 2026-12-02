"use client";

import SalinTeks from "@/components/maklum-balas/SalinTeks";
import { mesejPautanUrus } from "@/lib/maklum-balas/mesej";
import { laluanUrus } from "@/lib/maklum-balas/url";

/** Paparan SEKALI pautan urus yang baru dijana (token tidak disimpan — tidak boleh dipapar semula). */
export default function PautanBaharuMb({
  baseUrl,
  token,
  sektor,
  pegawai,
  hadItem,
  tarikhTutupMaks,
}: {
  baseUrl: string;
  token: string;
  sektor: string;
  pegawai: string;
  hadItem: number;
  tarikhTutupMaks: string;
}) {
  const urlUrus = `${baseUrl}${laluanUrus(token)}`;
  return (
    <div className="space-y-4 rounded-xl border-2 border-ink bg-white p-5" role="status">
      <div>
        <p className="text-lg font-semibold text-ink">Pautan urus dijana</p>
        <p className="mt-1 text-sm text-charcoal">
          Salin dan hantar kepada <span className="font-semibold">{pegawai}</span> sekarang.{" "}
          <span className="font-semibold">Pautan ini tidak akan dipaparkan lagi</span> — jika hilang, gunakan
          &quot;Jana semula pautan&quot; (pautan lama akan mati).
        </p>
      </div>
      <SalinTeks id="mb-url-urus" label="Pautan urus (untuk sektor sahaja)" nilai={urlUrus} />
      <SalinTeks
        id="mb-mesej-urus"
        label="Mesej sedia-hantar (WhatsApp / e-mel)"
        nilai={mesejPautanUrus({ sektor, pegawai, urlUrus, hadItem, tarikhTutupMaks })}
        berbilang
        butang="Salin mesej"
      />
    </div>
  );
}
