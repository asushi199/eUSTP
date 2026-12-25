"use client";

import { useMemo, useState } from "react";
import type { BarisTvpss } from "@/lib/media/tvpss";

export default function SenaraiTvpss({ rows }: { rows: BarisTvpss[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.schoolCode, r.schoolName, r.zone, r.pasukan, r.guru].join(" ").toLowerCase().includes(q),
    );
  }, [query, rows]);

  if (rows.length === 0) {
    return (
      <p className="card mt-8 p-6 text-center text-sm text-graphite">
        Belum ada rekod. Senarai ini diisi automatik apabila sekolah menghantar borang Kunjung Bantu PSS.
      </p>
    );
  }

  return (
    <div className="mt-8">
      <div className="mb-4 max-w-md">
        <label className="label" htmlFor="carian-tvpss">
          Cari sekolah / nama TVPSS / penyelaras
        </label>
        <input
          id="carian-tvpss"
          className="input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
        />
        <p className="mt-1 text-xs text-graphite">{filtered.length} rekod</p>
      </div>
      {filtered.length === 0 ? (
        <p className="card p-6 text-center text-sm text-graphite">Tiada rekod dijumpai.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (
            <li key={r.schoolCode} className="card p-4">
              <p className="text-lg font-semibold leading-snug text-ink">{r.pasukan || r.schoolName}</p>
              {r.pasukan ? (
                <p className="mt-1 text-sm font-medium leading-snug text-charcoal">{r.schoolName}</p>
              ) : null}
              <p className="mt-0.5 text-xs text-graphite">
                {r.schoolCode}
                {r.zone ? ` · ${r.zone}` : ""}
              </p>
              <p className="mt-3 border-t border-fog pt-3 text-sm">
                <span className="text-graphite">Penyelaras: </span>
                {r.guru || "—"}
              </p>
              {r.pautan.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.pautan.map((p) => (
                    <a
                      key={p.url}
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline-ink btn-sm"
                    >
                      {p.label} ↗
                    </a>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
