import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Script } from "node:vm";
import { BAHASA_PENANDA, janaPenandaMin, pilihBahasaPenanda, versiPenanda, type PenandaMin } from "./penanda-jana";
import { binaPautanPenanda } from "./penanda-pautan";

const DIR = join(process.cwd(), "public", "tools", "semak-ains");
const sumber = readFileSync(join(DIR, "penanda.js"), "utf8");
const dikomit = JSON.parse(readFileSync(join(DIR, "penanda.min.json"), "utf8")) as PenandaMin;
const NEXA = "https://nexa-ustpmanjung.vercel.app";

/** Chrome Android tidak mencadangkan URL > 32 KB dalam bar alamat (kMaxURLDisplayChars); simpan margin. */
const HAD_PANJANG = 24_000;

test("penanda.min.json selari dengan penanda.js (jalankan `npm run penanda:jana` jika gagal)", async () => {
  const baharu = await janaPenandaMin(sumber);
  assert.equal(dikomit.versi, versiPenanda(sumber), "versi dalam penanda.min.json lapuk");
  assert.deepEqual(dikomit, baharu);
});

test("penanda ringkas: setiap bahasa sah JS, pendek, dan hanya membawa teks bahasanya", () => {
  const ciri = { ms: "sila klik penanda", zh: "请在以教师身份", ta: "ஆசிரியராக" } as const;
  for (const b of BAHASA_PENANDA) {
    const kod = dikomit[b];
    assert.doesNotThrow(() => new Script(kod), `${b}: bukan JS sah`);
    for (const p of ["__NEXA_ORIGIN__", "__SAHPANTAS_MOD__", "__VERIX_BAHASA__"]) assert.ok(kod.includes(p), `${b}: ${p} tiada`);
    for (const lain of BAHASA_PENANDA) assert.equal(kod.includes(ciri[lain]), lain === b, `${b}: teks ${lain}`);
    for (const mod of ["tetingkap", "tab"] as const) {
      const n = binaPautanPenanda(kod, { nexa: NEXA, mod, bahasa: b }).length;
      assert.ok(n < HAD_PANJANG, `${b}/${mod}: ${n} aksara ≥ ${HAD_PANJANG}`);
    }
  }
});

test("pilihBahasaPenanda membuang blok bahasa lain sahaja; penanda.js asal kekal JS sah", () => {
  assert.doesNotThrow(() => new Script(sumber));
  const ms = pilihBahasaPenanda(sumber, "ms");
  assert.doesNotThrow(() => new Script(ms));
  assert.ok(ms.includes("/*<ms>*/") && !ms.includes("/*<zh>*/") && !ms.includes("/*<ta>*/"));
  const ta = pilihBahasaPenanda(sumber, "ta");
  assert.doesNotThrow(() => new Script(ta));
  assert.ok(ta.includes("/*<ta>*/") && !ta.includes("/*<ms>*/"));
});
