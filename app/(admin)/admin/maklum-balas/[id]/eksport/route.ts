import { NextResponse } from "next/server";
import { requireKandunganAccess } from "@/lib/rbac";
import { binaCsvBorang, namaFailCsv } from "@/lib/maklum-balas/keputusan";
import { getBorangById } from "@/lib/maklum-balas/queries";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  await requireKandunganAccess();
  const { id } = await params;
  const borang = await getBorangById(id);
  if (!borang) return NextResponse.json({ error: "Borang tidak dijumpai" }, { status: 404 });
  try {
    const csv = await binaCsvBorang(borang.id);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${namaFailCsv(borang.tajuk, borang.kodAwam)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Eksport gagal" }, { status: 500 });
  }
}
