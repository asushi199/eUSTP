import assert from "node:assert/strict";
import { test } from "node:test";
import { namaPeranti, statusSesi, TEMPOH_SESI_MS } from "@/lib/sesi/peranti";

const W = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)";

test("nama peranti daripada User-Agent", () => {
  const kes: [string, string][] = [
    [`${W} Chrome/143.0.0.0 Safari/537.36`, "Chrome · Windows"],
    [`${W} Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0`, "Edge · Windows"],
    ["Mozilla/5.0 (Windows NT 10.0; rv:145.0) Gecko/20100101 Firefox/145.0", "Firefox · Windows"],
    [
      "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0 Mobile Safari/537.36",
      "Samsung Internet · Android",
    ],
    [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0 Mobile/15E148 Safari/604.1",
      "Chrome · iPhone",
    ],
    [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
      "Safari · Mac",
    ],
    ["", "Peranti tidak dikenali"],
  ];
  for (const [ua, jangka] of kes) assert.equal(namaPeranti(ua), jangka);
});

test("status sesi", () => {
  const kini = Date.now();
  const asas = { aktifTerakhir: new Date(kini), tamatPada: null, sebabTamat: "" };
  assert.equal(statusSesi(asas, kini), "AKTIF");
  assert.equal(
    statusSesi({ ...asas, aktifTerakhir: new Date(kini - TEMPOH_SESI_MS - 1) }, kini),
    "TAMAT_TEMPOH",
  );
  const tamat = { ...asas, tamatPada: new Date(kini) };
  assert.equal(statusSesi({ ...tamat, sebabTamat: "LOG_KELUAR" }, kini), "LOG_KELUAR");
  assert.equal(statusSesi({ ...tamat, sebabTamat: "DITAMATKAN" }, kini), "DITAMATKAN");
});
