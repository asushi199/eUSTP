import "server-only";

import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { ABJAD_KOD_AWAM } from "./url";

/**
 * Pautan urus sektor = token rawak 32 bait (base64url). Hanya hash SHA-256 disimpan dalam
 * `mb_borang.token_urus_hash`; token asal dipaparkan SEKALI kepada staf USTP semasa dijana.
 */
export function janaTokenUrus(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashTokenUrus(token) };
}

export function hashTokenUrus(token: string): string {
  return createHash("sha256").update(`mb-urus:${token}`).digest("hex");
}

/** Kod awam pautan sekolah (6 aksara, ~887 juta gabungan; keunikan dijamin indeks unik). */
export function janaKodAwam(): string {
  let s = "";
  for (let i = 0; i < 6; i += 1) s += ABJAD_KOD_AWAM[randomInt(ABJAD_KOD_AWAM.length)];
  return s;
}

/** Nombor tiket kemaskini sekolah. */
export function janaTiket(): string {
  return randomBytes(8).toString("hex").toUpperCase();
}

/* ------------------------------ Gambar bukti ------------------------------ */

/**
 * Token gambar bukti: "drive/{fileId}~{hmac}". Dikeluarkan hanya oleh tindakan muat naik,
 * supaya borang awam tidak boleh merujuk (dan kemudian memadam) fail Drive lain milik akaun GAS.
 */
function rahsia(): string {
  const s = process.env.AUTH_SECRET?.trim() || process.env.GAS_UPLOAD_SECRET?.trim();
  if (!s) throw new Error("AUTH_SECRET belum dikonfigurasi.");
  return s;
}

function hmacFoto(path: string): string {
  return createHmac("sha256", rahsia()).update(`mb-foto:${path}`).digest("hex").slice(0, 32);
}

export function tandatanganFoto(path: string): string {
  return `${path}~${hmacFoto(path)}`;
}

function sahkanTokenFoto(token: string): string | null {
  const i = token.lastIndexOf("~");
  if (i < 0) return null;
  const path = token.slice(0, i);
  const sig = Buffer.from(token.slice(i + 1));
  const jangka = Buffer.from(hmacFoto(path));
  if (sig.length !== jangka.length || !timingSafeEqual(sig, jangka)) return null;
  return path;
}

/**
 * Tukar token gambar dalam penghantaran kepada path. Path tanpa tandatangan hanya diterima jika
 * sudah ada dalam rekod sedia ada sekolah itu (dihantar semula semasa kemas kini).
 */
export function selesaikanFotoBukti(
  fotoBukti: readonly string[],
  sediaAda: ReadonlySet<string>,
): string[] | null {
  const out: string[] = [];
  for (const f of fotoBukti) {
    const path = f.includes("~") ? sahkanTokenFoto(f) : sediaAda.has(f) ? f : null;
    if (!path) return null;
    if (!out.includes(path)) out.push(path);
  }
  return out;
}
