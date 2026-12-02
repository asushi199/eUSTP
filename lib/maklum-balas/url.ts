/** Laluan alat Maklum Balas Sekolah (tulen). */

export const LALUAN_MB = "/tools/maklum-balas";

/** Borang awam untuk sekolah. */
export function laluanIsi(kodAwam: string): string {
  return `${LALUAN_MB}/isi/${encodeURIComponent(kodAwam)}`;
}

/** Halaman urus sektor (token rahsia dalam laluan). */
export function laluanUrus(token: string): string {
  return `${LALUAN_MB}/urus/${encodeURIComponent(token)}`;
}

/** Kod awam: 6 aksara tanpa huruf/nombor yang mengelirukan (0/O, 1/I/L). */
export const ABJAD_KOD_AWAM = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function isKodAwam(v: string): boolean {
  return new RegExp(`^[${ABJAD_KOD_AWAM}]{6}$`).test(v);
}

/** Token urus: base64url 43 aksara (32 bait rawak). */
export function isTokenUrus(v: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(v);
}
