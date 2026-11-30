import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isKodSekolah } from "@/lib/analisis/kongsi-sekolah";
import { getKongsiSekolah } from "@/lib/analisis/kongsi-sekolah-queries";

/**
 * Data analisis satu sekolah (DELIMa, DCS, ESN) untuk sistem sekolah itu sendiri — cth. portal
 * SJK (C) Uk Ing membaca `GET /api/kongsi/sekolah/ABC1053`. Bentuk jawapan: `KongsiSekolah`
 * (lib/analisis/kongsi-sekolah.ts). AINS tidak dikongsi.
 *
 * Dilindungi `KONGSI_SEKOLAH_KUNCI` (Authorization: Bearer …) — kunci berasingan daripada
 * `CRON_SECRET` supaya sistem luar tidak boleh membatalkan cache. Data dicache (tag `home`),
 * jadi panggilan berulang tidak menambah egress DB.
 *
 *   200 KongsiSekolah · 401 kunci salah/tiada · 404 kod tiada data · 503 DB gagal
 */
export const dynamic = "force-dynamic";

const ringkas = (s: string) => createHash("sha256").update(s).digest();

export async function GET(request: Request, { params }: { params: Promise<{ kod: string }> }) {
  const kunci = process.env.KONGSI_SEKOLAH_KUNCI?.trim();
  const auth = request.headers.get("authorization") ?? "";
  if (!kunci || !timingSafeEqual(ringkas(auth), ringkas(`Bearer ${kunci}`))) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const kod = (await params).kod.toUpperCase();
  if (!isKodSekolah(kod)) {
    return NextResponse.json({ ok: false, error: "kod sekolah tidak sah" }, { status: 400 });
  }

  try {
    const data = await getKongsiSekolah(kod);
    if (!data) return NextResponse.json({ ok: false, error: "tiada data" }, { status: 404 });
    return NextResponse.json(data, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("[kongsi/sekolah]", error);
    return NextResponse.json({ ok: false, error: "pangkalan data tidak tersedia" }, { status: 503 });
  }
}
