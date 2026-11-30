/**
 * Jana public/tools/semak-ains/penanda.min.json daripada penanda.js (versi ringkas penanda Verix
 * yang dipasang oleh /tools/semak-ains). Jalankan selepas setiap perubahan penanda.js:
 *   npm run penanda:jana
 * Ujian `npm run test:tools` gagal jika fail ini tidak selari.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { binaPautanPenanda } from "../lib/tools/semak-ains/penanda-pautan";
import { BAHASA_PENANDA, janaPenandaMin } from "../lib/tools/semak-ains/penanda-jana";

const DIR = join(process.cwd(), "public", "tools", "semak-ains");

async function main() {
  const sumber = readFileSync(join(DIR, "penanda.js"), "utf8");
  const min = await janaPenandaMin(sumber);
  writeFileSync(join(DIR, "penanda.min.json"), `${JSON.stringify(min, null, 2)}\n`);
  const penuh = binaPautanPenanda(sumber, { nexa: "https://nexa-ustpmanjung.vercel.app", mod: "tetingkap", bahasa: "ms" }).length;
  console.log(`penanda.min.json — versi ${min.versi} (penuh: ${penuh.toLocaleString("ms-MY")} aksara)`);
  for (const b of BAHASA_PENANDA) {
    const n = binaPautanPenanda(min[b], { nexa: "https://nexa-ustpmanjung.vercel.app", mod: "tetingkap", bahasa: b }).length;
    console.log(`  ${b}: ${n.toLocaleString("ms-MY")} aksara`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
