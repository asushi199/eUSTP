import { NextResponse } from "next/server";
import { binaCsvBorang, namaFailCsv } from "@/lib/maklum-balas/keputusan";
import { getBorangByToken } from "@/lib/maklum-balas/queries";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

/** CSV semua jawapan — dibenarkan oleh pautan urus (juga semasa digantung). */
export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const borang = await getBorangByToken(token);
  if (!borang) return NextResponse.json({ error: "Pautan urus tidak sah" }, { status: 404 });
  try {
    const csv = await binaCsvBorang(borang.id);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${namaFailCsv(borang.tajuk, borang.kodAwam)}"`,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return NextResponse.json({ error: "Eksport gagal" }, { status: 500 });
  }
}
