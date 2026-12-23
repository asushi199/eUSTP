import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

const TZ = "Asia/Kuala_Lumpur";

/** "yyyy-MM-ddTHH:mm" (masa Malaysia) → Date. */
export function dariMasaMy(s: string): Date {
  return fromZonedTime(s, TZ);
}
export function keMasaMy(d: Date): string {
  return formatInTimeZone(d, TZ, "yyyy-MM-dd'T'HH:mm");
}
export function hariIniMy(): string {
  return formatInTimeZone(new Date(), TZ, "yyyy-MM-dd");
}
