import Link from "next/link";
import { requireUser } from "@/lib/rbac";
import { canManageKandungan } from "@/lib/roles";

export const dynamic = "force-dynamic";

type AdminCard = { href: string; title: string; description: string };

const CARDS: AdminCard[] = [
  {
    href: "/admin/laporan-dpd",
    title: "Laporan DPD",
    description: "Semak dan urus laporan program pendigitalan.",
  },
  {
    href: "/admin/laporan-pss",
    title: "Laporan PSS",
    description: "Arkib bulanan dan statistik pelaporan PSS.",
  },
  {
    href: "/admin/kunjung-bantu",
    title: "Kunjung Bantu DELIMa",
    description: "Pantau instrumen sekolah, semak semasa lawatan, minta pembetulan atau sahkan berjaya.",
  },
  {
    href: "/admin/laporan-akhbar",
    title: "Laporan Akhbar",
    description: "Tinjauan Langganan Akhbar 2026 — termasuk data 2024–2025, semakan PPD & eksport Excel JPN.",
  },
  {
    href: "/admin/mjkd",
    title: "MJKD 2026",
    description: "Minit mesyuarat, perkara tindakan dan semakan maklum balas PGB bagi MJKD.",
  },
  {
    href: "/admin/tebus-buku",
    title: "Tebus Buku",
    description: "Muat naik CSV JPN setiap minggu untuk kemas kini status tebus dan guna.",
  },
  {
    href: "/admin/maklum-balas",
    title: "Maklum Balas Sekolah",
    description: "Jana pautan urus untuk sektor lain mengumpul maklum balas sekolah; pantau dan gantung penggunaan.",
  },
  {
    href: "/admin/semak-ains",
    title: "Verix",
    description: "Penggunaan alat semakan AINS oleh GPM mengikut sekolah (bilangan sahaja).",
  },
];

export default async function AdminPelaporanPage() {
  const user = await requireUser();
  const cards: AdminCard[] = [
    { href: "/admin/laporan-ustp", title: "Laporan Program USTP", description: "Rekod program mengikut bulan, gambar dan muat turun PDF." },
    { href: "/admin/minit-curai", title: "Minit Curai", description: "Rekod taklimat atau mesyuarat selepas pegawai pulang, kemudian muat turun PDF." },
    ...(canManageKandungan(user.peranan) ? CARDS : []),
  ];

  return (
    <>
      <Link href="/admin" className="text-sm text-graphite hover:text-ink">
        ← Papan Admin
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">CoE Reports</h1>
      <p className="mt-1 text-sm text-graphite">
        Pilih laporan untuk disediakan atau disemak.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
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
