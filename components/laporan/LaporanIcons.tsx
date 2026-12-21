import {
  BookOpenText,
  ChalkboardTeacher,
  ClipboardText,
  Compass,
  FileMagnifyingGlass,
  Handshake,
  HardDrives,
  MonitorPlay,
  SquaresFour,
  Student,
  Television,
} from "@phosphor-icons/react/dist/ssr";

/**
 * Ikon dwitona (Phosphor Duotone) bagi pecahan & kad pilihan Laporan DPD / PSS.
 * Import daripada `@phosphor-icons/react/dist/ssr` supaya selamat di pelayan
 * & klien tanpa pembungkus React Context.
 */
export function DpdTerasIcon({
  kod,
  className = "h-6 w-6",
}: {
  kod: string;
  className?: string;
}) {
  switch (kod) {
    case "TERAS 1":
      return <Student weight="duotone" className={className} aria-hidden />;
    case "TERAS 2":
      return <ChalkboardTeacher weight="duotone" className={className} aria-hidden />;
    case "TERAS 3":
      return <Compass weight="duotone" className={className} aria-hidden />;
    case "TERAS 4":
      return <HardDrives weight="duotone" className={className} aria-hidden />;
    case "TERAS 5":
      return <MonitorPlay weight="duotone" className={className} aria-hidden />;
    case "TERAS 6":
      return <Handshake weight="duotone" className={className} aria-hidden />;
    default:
      return <SquaresFour weight="duotone" className={className} aria-hidden />;
  }
}

export function PssDimensiIcon({
  kod,
  className = "h-6 w-6",
}: {
  kod: string;
  className?: string;
}) {
  switch (kod) {
    case "PROGRAM GALAKAN MEMBACA":
      return <BookOpenText weight="duotone" className={className} aria-hidden />;
    case "PENGURUSAN":
      return <ClipboardText weight="duotone" className={className} aria-hidden />;
    case "LITERASI MAKLUMAT":
      return <FileMagnifyingGlass weight="duotone" className={className} aria-hidden />;
    case "TV PSS":
      return <Television weight="duotone" className={className} aria-hidden />;
    default:
      return <SquaresFour weight="duotone" className={className} aria-hidden />;
  }
}
