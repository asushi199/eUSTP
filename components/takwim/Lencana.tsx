import { LABEL_PERINGKAT, type AktivitiTakwim } from "@/lib/takwim/takwim";

export default function LencanaTakwim({
  aktiviti: a,
  penuh = false,
}: {
  aktiviti: AktivitiTakwim;
  penuh?: boolean;
}) {
  const kelas = "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold";
  return (
    <>
      {a.perluPpd ? (
        <span className={`${kelas} bg-amber-100 text-amber-900`} title="Memerlukan kehadiran Tuan PPD">
          Tuan PPD
        </span>
      ) : null}
      {a.skop === "ppd" ? (
        <span className={`${kelas} bg-violet-100 text-violet-900`} title="Aktiviti seluruh PPD">
          Seluruh PPD
        </span>
      ) : null}
      {a.peringkat !== "DAERAH" ? (
        <span className={`${kelas} bg-rose-100 text-rose-900`}>{LABEL_PERINGKAT[a.peringkat]}</span>
      ) : null}
      {penuh ? (
        <span className={`${kelas} bg-cloud text-graphite`}>
          {a.kategori === "rancangan" ? "Rancangan" : "Tambahan"}
        </span>
      ) : null}
    </>
  );
}
