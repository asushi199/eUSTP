"use client";

import { useRouter } from "next/navigation";
import TahunSelect from "@/components/analisis/TahunSelect";

/**
 * Penukar tahun dropdown berasaskan laluan URL (`?tahun=YYYY`).
 * Menggantikan baris butang tahun yang padat apabila bilangan tahun bertambah.
 */
export default function TahunRouteSelect({
  basePath,
  year,
  years,
}: {
  basePath: string;
  year: number;
  years: number[];
}) {
  const router = useRouter();

  return (
    <TahunSelect
      year={year}
      years={years}
      onChange={(nextYear) => {
        if (nextYear === year) return;
        router.push(`${basePath}?tahun=${nextYear}`);
      }}
    />
  );
}
