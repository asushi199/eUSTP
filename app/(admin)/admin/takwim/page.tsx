import type { Metadata } from "next";
import TakwimKlien from "@/components/takwim/TakwimKlien";
import { withDbTimeout } from "@/lib/db";
import { requireUser } from "@/lib/rbac";
import { hariIniMy } from "@/lib/takwim/masa";
import { kiraTertunggakSentra, listTahunTakwim, listTakwim } from "@/lib/takwim/queries";
import { sentraDikonfigurasi } from "@/lib/takwim/sentra";

export const dynamic = "force-dynamic";
/** Simpan aktiviti berbilang tarikh menghantar satu permintaan ke Sentra bagi setiap tarikh. */
export const maxDuration = 60;

export const metadata: Metadata = { title: "Takwim USTP — NEXa Manjung" };

export default async function AdminTakwimPage({
  searchParams,
}: {
  searchParams: Promise<{ tahun?: string }>;
}) {
  const sesi = await requireUser();
  const user = { id: Number(sesi.id), peranan: sesi.peranan };
  const sp = await searchParams;
  const hariIni = hariIniMy();
  const semasa = Number(hariIni.slice(0, 4));

  let data;
  try {
    data = await withDbTimeout(
      (async () => {
        // BERURUTAN — kolam serverless kecil.
        const tahunAda = await listTahunTakwim();
        const diminta = /^20\d{2}$/.test(sp.tahun ?? "") ? Number(sp.tahun) : null;
        // Lalai: tahun semasa jika ada data, jika tidak tahun terdekat selepasnya.
        const tahun =
          diminta ?? (tahunAda.includes(semasa) ? semasa : (tahunAda.find((t) => t > semasa) ?? semasa));
        return {
          tahun,
          tahunAda,
          senarai: await listTakwim(tahun, user),
          tertunggak: await kiraTertunggakSentra(),
        };
      })(),
    );
  } catch {
    return (
      <p className="card p-6 text-sm text-graphite">
        Pangkalan data perlahan. Sila muat semula halaman ini.
      </p>
    );
  }

  return (
    <TakwimKlien
      key={data.tahun}
      {...data}
      hariIni={hariIni}
      sentraAktif={sentraDikonfigurasi()}
      isAdmin={user.peranan === "Admin"}
    />
  );
}
