import { notFound } from "next/navigation";
import Pentas from "@/components/maklum-balas/pembentangan/Pentas";
import { withDbTimeout } from "@/lib/db";
import type { DataPentas } from "@/lib/maklum-balas/pembentangan";
import { muatDataPentasMb } from "@/lib/maklum-balas/pentas-data";
import { getBorangById } from "@/lib/maklum-balas/queries";
import { requireKandunganAccess } from "@/lib/rbac";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

/** Mod pembentangan maklum balas satu borang (staf USTP). */
export default async function AdminPembentanganMbPage({ params }: Props) {
  await requireKandunganAccess();
  const { id } = await params;

  let borang: Awaited<ReturnType<typeof getBorangById>>;
  try {
    borang = await withDbTimeout(getBorangById(id), 8000);
  } catch {
    return (
      <p className="card p-6 text-sm text-graphite">Pangkalan data perlahan. Sila muat semula halaman ini.</p>
    );
  }
  if (!borang) notFound();

  let awal: DataPentas | null = null;
  try {
    awal = await withDbTimeout(muatDataPentasMb(borang), 12_000);
  } catch {
    awal = null;
  }

  return (
    <Pentas mod={{ jenis: "admin", id: borang.id }} idCache={borang.id} awal={awal} keluarHref={`/admin/maklum-balas/${borang.id}`} />
  );
}
