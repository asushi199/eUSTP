import "server-only";

import { headers } from "next/headers";
import QRCode from "qrcode";

/** URL asas aplikasi: `APP_BASE_URL`; jika kosong, guna origin permintaan semasa. */
export async function resolveBaseUrl(): Promise<string> {
  const env = process.env.APP_BASE_URL?.trim();
  if (env) return env.replace(/\/$/, "");
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${proto}://${host}`;
}

/** Kod QR sebagai data URL PNG (kontras tinggi). */
export async function qrDataUrl(nilai: string, lebar = 720): Promise<string> {
  return QRCode.toDataURL(nilai, {
    width: lebar,
    margin: 3,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#ffffff" },
  });
}
