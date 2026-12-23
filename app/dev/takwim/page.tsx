import { notFound } from "next/navigation";
import TakwimKlien from "@/components/takwim/TakwimKlien";
import data from "@/scripts/data/takwim-2027.json";
import type { AktivitiTakwim } from "@/lib/takwim/takwim";

export const dynamic = "force-dynamic";

/** PRATONTON DEV Takwim USTP daripada fail JSON — tiada akses DB. `?hariIni=2027-02-10`. */
export default async function DevTakwimPage({ searchParams }: { searchParams: Promise<{ hariIni?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { hariIni = "2027-02-10" } = await searchParams;
  const senarai = data.aktiviti.map((a, i) => ({
    ...a,
    id: i + 1,
    peringkat: "DAERAH",
    kategori: "rancangan",
    bolehUrus: true,
    sesi: a.sesi.map((s, j) => ({ catatan: "", ...s, id: i * 100 + j, sentraStatus: "TIADA", sentraRalat: null })),
  })) as unknown as AktivitiTakwim[];
  return (
    <main className="min-h-screen bg-cloud">
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-8">
        <TakwimKlien tahun={2027} tahunAda={[2027]} hariIni={hariIni} senarai={senarai} tertunggak={0} sentraAktif={false} isAdmin />
      </div>
    </main>
  );
}
