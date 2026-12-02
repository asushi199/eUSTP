/**
 * URL benam (iframe) bagi pautan bukti — Google Slides/Docs/Sheets/Drive dan reka bentuk Canva;
 * null jika tidak boleh dibenam (hos lain / folder Drive) — buka di tab baharu. Tulen (salinan
 * `lib/mjkd/bahan.ts` supaya alat ini bebas daripada modul MJKD yang akan dibuang).
 */

const ID_GOOGLE = /^[A-Za-z0-9_-]{10,}$/;
const ID_CANVA = /^[A-Za-z0-9_-]{8,40}$/;

export function terbitkanUrlEmbed(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase();
  const segmen = u.pathname.split("/").filter(Boolean);

  if (host === "docs.google.com") {
    const [jenis, d, ...baki] = segmen;
    if (d !== "d" || !jenis) return null;
    const diterbit = baki[0] === "e";
    const id = diterbit ? baki[1] : baki[0];
    if (!id || !ID_GOOGLE.test(id)) return null;
    const asas = `https://docs.google.com/${jenis}/d/${diterbit ? `e/${id}` : id}`;
    if (jenis === "presentation") return `${asas}/embed?start=false&loop=false`;
    if (jenis === "document") return diterbit ? `${asas}/pub?embedded=true` : `${asas}/preview`;
    if (jenis === "spreadsheets") {
      return diterbit ? `${asas}/pubhtml?widget=true&headers=false` : `${asas}/preview`;
    }
    return null;
  }

  if (host === "drive.google.com") {
    if (segmen[0] === "file" && segmen[1] === "d" && segmen[2] && ID_GOOGLE.test(segmen[2])) {
      return `https://drive.google.com/file/d/${segmen[2]}/preview`;
    }
    if (segmen[0] === "open" || segmen[0] === "uc") {
      const id = u.searchParams.get("id");
      if (id && ID_GOOGLE.test(id)) return `https://drive.google.com/file/d/${id}/preview`;
    }
    return null;
  }

  if (host === "www.canva.com" || host === "canva.com") {
    const [design, id, ...baki] = segmen;
    if (design !== "design" || !id || !ID_CANVA.test(id)) return null;
    const token = baki.length >= 2 && ID_CANVA.test(baki[0]!) ? baki[0] : null;
    return `https://www.canva.com/design/${id}/${token ? `${token}/` : ""}view?embed`;
  }
  return null;
}
