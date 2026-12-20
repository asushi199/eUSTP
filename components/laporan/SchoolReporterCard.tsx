"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { SchoolOption } from "@/lib/direktori/queries";
import { DPD_ZON_OPTIONS, normalizeZonCoe } from "@/lib/laporan/dpd-options";
import type { SchoolReporterMap } from "@/lib/laporan/queries";

/**
 * Seksyen pilihan sekolah + Zon CoE automatik + nama pelapor daripada Direktori Sekolah.
 * DPD menarik peranan GPICT; PSS menarik peranan GPM.
 */
export default function SchoolReporterCard({
  schools,
  reporters,
  role,
  schoolCode,
  onSchoolChange,
  zon,
  onZonChange,
  sectionTitle = "1. Sekolah & Pelapor",
}: {
  schools: SchoolOption[];
  reporters: SchoolReporterMap;
  role: "GPICT" | "GPM";
  schoolCode: string;
  onSchoolChange: (code: string) => void;
  zon: string;
  onZonChange: (zon: string) => void;
  sectionTitle?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return schools;
    return schools.filter((s) =>
      `${s.code} ${s.name} ${s.zone}`.toLowerCase().includes(q),
    );
  }, [query, schools]);

  const selectedSchool = useMemo(
    () => schools.find((s) => s.code === schoolCode) ?? null,
    [schools, schoolCode],
  );

  const reporterName = schoolCode
    ? role === "GPICT"
      ? (reporters[schoolCode]?.gpict ?? "")
      : (reporters[schoolCode]?.gpm ?? "")
    : "";

  const zoneAuto = selectedSchool ? normalizeZonCoe(selectedSchool.zone) : "";
  const isKnownZone = (DPD_ZON_OPTIONS as readonly string[]).includes(zoneAuto);

  function handleSelectSchool(code: string) {
    onSchoolChange(code);
    const sc = schools.find((s) => s.code === code);
    if (sc) {
      const auto = normalizeZonCoe(sc.zone);
      if ((DPD_ZON_OPTIONS as readonly string[]).includes(auto)) {
        onZonChange(auto);
      }
    }
  }

  function handleRefreshReporter() {
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 700);
  }

  return (
    <section className="card p-5 sm:p-7">
      <h2 className="text-base font-semibold text-ink sm:text-lg">{sectionTitle}</h2>
      <p className="mt-1 text-xs text-graphite">
        Maklumat zon dan nama {role} diambil secara automatik daripada Direktori Sekolah.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="carian-sekolah">
            Cari sekolah
          </label>
          <input
            id="carian-sekolah"
            className="input"
            placeholder="Kod atau nama sekolah (cth. ABA1031)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <p className="mt-1 text-xs text-graphite">{filtered.length} sekolah sepadan</p>
        </div>

        <div>
          <label className="label" htmlFor="schoolCode">
            Kod & Nama Sekolah *
          </label>
          <select
            id="schoolCode"
            name="schoolCode"
            className="input"
            required
            value={schoolCode}
            onChange={(e) => handleSelectSchool(e.target.value)}
          >
            <option value="" disabled>
              — Pilih sekolah —
            </option>
            {filtered.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="zon">
            Zon CoE *
          </label>
          {isKnownZone ? (
            <>
              <input
                id="zon-display"
                className="input bg-cloud text-ink"
                readOnly
                value={zon}
              />
              <input type="hidden" name="zon" value={zon} />
            </>
          ) : (
            <select
              id="zon"
              name="zon"
              className="input"
              required
              value={zon}
              onChange={(e) => onZonChange(e.target.value)}
            >
              <option value="" disabled>
                — Pilih Zon CoE —
              </option>
              {DPD_ZON_OPTIONS.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className="label" htmlFor="pelapor-display">
            Nama Pelapor ({role}) *
          </label>
          <input
            id="pelapor-display"
            className={`input ${reporterName ? "bg-cloud text-ink" : "border-amber-300 bg-amber-50/60 text-graphite"}`}
            readOnly
            placeholder={
              schoolCode
                ? `Belum direkodkan dalam Direktori (${role})`
                : "Pilih sekolah dahulu"
            }
            value={reporterName}
          />
          <p className="mt-1 text-xs text-graphite">
            Jawatan ditetapkan sebagai <span className="font-semibold text-ink">{role}</span>.
          </p>
        </div>
      </div>

      {schoolCode && (
        <div
          className={`mt-4 flex flex-col gap-3 rounded-lg border p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between ${
            reporterName
              ? "border-fog bg-cloud/70 text-graphite"
              : "border-amber-300 bg-amber-50 text-amber-950"
          }`}
        >
          <p className="leading-relaxed">
            {reporterName ? (
              <>
                Nama {role} dipaparkan tidak tepat atau sudah bertukar? Sila kemas kini
                di Direktori Sekolah supaya rekod daerah sentiasa terkini.
              </>
            ) : (
              <>
                Nama <strong>{role}</strong> bagi sekolah ini belum direkodkan dalam
                Direktori Sekolah. Sila kemas kini dahulu sebelum menghantar laporan.
              </>
            )}
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href="/direktori/kemaskini"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline-ink !h-9 !min-h-0 px-3 py-0 text-xs"
            >
              Kemas kini Direktori ↗
            </Link>
            <button
              type="button"
              onClick={handleRefreshReporter}
              className="inline-flex h-9 items-center rounded border border-transparent px-2 text-xs font-medium text-ink underline-offset-2 hover:underline"
              disabled={refreshing}
            >
              {refreshing ? "Menyemak…" : "Muat semula"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
