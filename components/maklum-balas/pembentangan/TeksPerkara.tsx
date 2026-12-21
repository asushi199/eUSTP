"use client";

import type { CSSProperties } from "react";
import { huraiPerkara } from "@/lib/maklum-balas/pembentangan";
import TeksMuat from "./TeksMuat";

/**
 * Teks penuh satu perkara: sektor (label), tajuk (besar) dan isi berbaris (senarai • dikekalkan).
 * Isi mengecil sendiri dari `maks` ke `min`, kemudian boleh ditatal — tidak sekali-kali dipotong.
 */
export default function TeksPerkara({
  teks,
  maks,
  min,
  style,
}: {
  teks: string;
  maks: number;
  min: number;
  style?: CSSProperties;
}) {
  const { sektor, tajuk, isi } = huraiPerkara(teks);
  return (
    <div className="pt-huraian" style={style}>
      {sektor ? (
        <p className="pt-label" style={{ fontSize: 16, letterSpacing: "0.1em" }}>
          {sektor}
        </p>
      ) : null}
      {tajuk ? <h2 style={{ fontSize: tajuk.length > 90 ? maks * 0.88 : maks }}>{tajuk}</h2> : null}
      {isi ? (
        <TeksMuat as="p" maks={tajuk ? maks * 0.76 : maks} min={min} className="pt-teks-perkara" kunci={teks}>
          {isi
            .split("\n")
            .filter((b) => b.trim())
            .map((b, i) => (
              <span key={i} className={/^\s*[•\-–*]\s/.test(b) ? "butir" : undefined}>
                {b.trim().replace(/^[•\-–*]\s+/, "• ")}
              </span>
            ))}
        </TeksMuat>
      ) : null}
    </div>
  );
}
