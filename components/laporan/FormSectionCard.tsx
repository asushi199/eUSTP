import type { ReactNode } from "react";

/** Bar kemajuan ringkas di bahagian atas borang laporan (5 seksyen). */
export function FormProgressBar({
  completed,
  total,
  label = "bahagian siap diisi",
}: {
  completed: number;
  total: number;
  label?: string;
}) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return (
    <div className="rounded-xl border border-fog bg-white px-4 py-3 sm:px-5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-ink">
          Kemajuan borang:{" "}
          <span className="tabular-nums font-semibold">
            {completed}/{total}
          </span>{" "}
          <span className="text-graphite">{label}</span>
        </span>
        <span className="tabular-nums font-semibold text-graphite">{pct}%</span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cloud" aria-hidden>
        <div
          className="h-full rounded-full bg-ink transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Kad seksyen borang bernombor dengan irama visual yang tenang dan kemas
 * untuk paparan desktop dan telefon.
 */
export function FormSectionCard({
  step,
  title,
  description,
  complete = false,
  children,
}: {
  step: number;
  title: string;
  description?: string;
  complete?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="card p-4 sm:p-6 md:p-7">
      <header className="flex items-start gap-3 border-b border-fog/60 pb-4">
        <span
          aria-hidden
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition ${
            complete
              ? "bg-ink text-white"
              : "border border-steel/80 bg-cloud/60 text-ink"
          }`}
        >
          {complete ? (
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d="M3.5 8.5l3 3 6-6.5" />
            </svg>
          ) : (
            step
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold tracking-tight text-ink sm:text-[17px]">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-xs leading-relaxed text-graphite sm:text-[13px]">
              {description}
            </p>
          ) : null}
        </div>
      </header>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** Penunjuk bulatan radio/semak kecil untuk kad pilihan yang tenang. */
export function ChoiceIndicator({
  active,
  variant = "radio",
}: {
  active: boolean;
  variant?: "radio" | "check";
}) {
  if (variant === "check") {
    return (
      <span
        aria-hidden
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
          active
            ? "border-ink bg-ink text-white"
            : "border-steel bg-white text-transparent"
        }`}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.3}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3 w-3"
        >
          <path d="M3.5 8.5l3 3 6-6.5" />
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
        active ? "border-ink bg-white" : "border-steel bg-white"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full bg-ink transition-transform ${
          active ? "scale-100" : "scale-0"
        }`}
      />
    </span>
  );
}
