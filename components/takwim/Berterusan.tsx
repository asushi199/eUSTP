import { fokusOleh, labelJulat, type ItemAgenda } from "@/lib/takwim/takwim";
import type { AktivitiTakwim } from "@/lib/takwim/takwim";

/** Program berterusan: tertutup secara lalai supaya aktiviti bertarikh kekal di hadapan. */
export default function Berterusan({
  item,
  buka = false,
  onPilih,
}: {
  item: ItemAgenda[];
  buka?: boolean;
  onPilih: (a: AktivitiTakwim) => void;
}) {
  if (item.length === 0) return null;
  return (
    <details open={buka} className="card group overflow-hidden">
      <summary className="flex min-h-[2.75rem] cursor-pointer list-none items-center gap-2 px-4 py-2 text-sm [&::-webkit-details-marker]:hidden">
        <span className="font-semibold">Program berterusan</span>
        <span className="text-graphite">{item.length}</span>
        <span className="ml-auto text-lg text-graphite transition-transform group-open:rotate-90" aria-hidden>
          ›
        </span>
      </summary>
      <ul className="border-t border-fog px-3 py-1">
        {item.map(({ aktiviti: a, sesi }) => (
          <li key={sesi.id}>
            <button
              type="button"
              onClick={() => onPilih(a)}
              className="flex min-h-[2.75rem] w-full items-start gap-2 rounded-md px-1 py-2 text-left text-sm hover:bg-cloud"
            >
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: fokusOleh(a.fokus).warna }} aria-hidden />
              <span className="min-w-0 flex-1 sm:flex sm:justify-between sm:gap-4">
                <span className="block">{a.aktiviti}</span>
                <span className="block shrink-0 text-xs leading-5 text-graphite tabular-nums">
                  {labelJulat(sesi.mula, sesi.tamat)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
