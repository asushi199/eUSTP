import Link from "next/link";
import { requireKandunganAccess } from "@/lib/rbac";
import { NAMA_ALAT } from "@/lib/tools/semak-ains/nama";

export const dynamic = "force-dynamic";

type AdminCard = { href: string; title: string; description: string };

/** Hub admin CoE Tools — data pentadbiran alat dalam /tools (Admin & Pegawai). */
const CARDS: AdminCard[] = [
  {
    href: "/admin/maklum-balas",
    title: "Maklum Balas Sekolah",
    description:
      "Jana pautan urus untuk sektor lain mengumpul maklum balas sekolah; pantau, gantung atau jana semula pautan.",
  },
  {
    href: "/admin/semak-ains",
    title: NAMA_ALAT,
    description: "Penggunaan alat semakan AINS oleh GPM mengikut sekolah (bilangan sahaja).",
  },
];

export default async function AdminToolsPage() {
  await requireKandunganAccess();

  return (
    <>
      <Link href="/admin" className="text-sm text-graphite hover:text-ink">
        ← Papan Admin
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">CoE Tools</h1>
      <p className="mt-1 text-sm text-graphite">Data pentadbiran alat bantuan dalam CoE Tools.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="card p-5 transition hover:-translate-y-0.5 hover:shadow-modal"
          >
            <p className="font-semibold">{c.title}</p>
            <p className="mt-1 text-sm text-graphite">{c.description}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
