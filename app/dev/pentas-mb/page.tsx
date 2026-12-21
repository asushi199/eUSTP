import { notFound } from "next/navigation";
import PentasContoh from "@/components/maklum-balas/pembentangan/PentasContoh";

export const dynamic = "force-dynamic";

/**
 * PRATONTON DEV mod pembentangan Maklum Balas Sekolah dengan data sintetik — tiada akses DB.
 * `?n=32` bilangan perkara · `?hantar=60` sekolah menghantar · `?biasa=1` teks tanpa "[SEKTOR]".
 */
export default async function DevPentasMbPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  const nombor = (v: string | string[] | undefined, lalai: number, maks: number) => {
    const x = Number.parseInt(String(v ?? ""), 10);
    return Number.isFinite(x) ? Math.min(maks, Math.max(0, x)) : lalai;
  };
  return <PentasContoh n={nombor(sp.n, 32, 100)} hantar={nombor(sp.hantar, 60, 102)} berstruktur={sp.biasa === undefined} />;
}
