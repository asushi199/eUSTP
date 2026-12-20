import { driveFileIdFromPath } from "@/lib/gas-upload";
import { generatePssPdf } from "@/lib/laporan/pdf";
import { getLaporanPss } from "@/lib/laporan/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const laporanId = Number.parseInt(id, 10);
  const headers = { "Cache-Control": "private, no-store" };
  if (!Number.isFinite(laporanId)) {
    return Response.json({ error: "Rujukan laporan tidak sah." }, { status: 400, headers });
  }

  const laporan = await getLaporanPss(laporanId);
  if (!laporan) {
    return Response.json({ error: "Laporan tidak dijumpai." }, { status: 404, headers });
  }

  try {
    const photos = await Promise.all(
      laporan.photos.slice(0, 4).map(async (photo) => {
        const fileId = driveFileIdFromPath(photo.storagePath);
        if (!fileId || !/^[\w-]+$/.test(fileId)) throw new Error("Rujukan gambar tidak sah");
        const res = await fetch(
          `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1600`,
          { cache: "no-store", signal: AbortSignal.timeout(20_000) },
        );
        if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) {
          throw new Error("Gambar tidak dapat dimuat turun");
        }
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (bytes.length > 8 * 1024 * 1024) throw new Error("Saiz gambar terlalu besar");
        return bytes;
      }),
    );

    const bytes = await generatePssPdf(laporan, photos);
    return new Response(Buffer.from(bytes), {
      headers: {
        ...headers,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Laporan-PSS-${laporan.tarikhMula}-${laporan.id}.pdf"`,
      },
    });
  } catch {
    return Response.json(
      {
        error:
          "PDF tidak dapat dijana buat masa ini. Sila gunakan paparan Cetak atau cuba semula sebentar lagi.",
      },
      { status: 502, headers },
    );
  }
}
