import { test } from "node:test";
import assert from "node:assert/strict";
import { kesanPeranti } from "./peranti";

const UA = {
  chromeAndroid:
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  samsung:
    "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36",
  webviewAndroid:
    "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36",
  firefoxAndroid: "Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0",
  safariIphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  chromeIphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1",
  facebookIphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/490.0]",
  ipadDesktop:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  chromeWindows:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

test("kesanPeranti: Android — Chrome disyorkan, pelayar lain tidak", () => {
  assert.deepEqual(kesanPeranti(UA.chromeAndroid, 5), { jenis: "android", pelayarDisyorkan: true });
  assert.deepEqual(kesanPeranti(UA.samsung, 5), { jenis: "android", pelayarDisyorkan: false });
  assert.deepEqual(kesanPeranti(UA.webviewAndroid, 5), { jenis: "android", pelayarDisyorkan: false });
  assert.deepEqual(kesanPeranti(UA.firefoxAndroid, 5), { jenis: "android", pelayarDisyorkan: false });
});

test("kesanPeranti: iPhone/iPad — Safari disyorkan, pelayar lain tidak", () => {
  assert.deepEqual(kesanPeranti(UA.safariIphone, 5), { jenis: "ios", pelayarDisyorkan: true });
  assert.deepEqual(kesanPeranti(UA.chromeIphone, 5), { jenis: "ios", pelayarDisyorkan: false });
  assert.deepEqual(kesanPeranti(UA.facebookIphone, 5), { jenis: "ios", pelayarDisyorkan: false });
  // iPadOS melaporkan diri sebagai Mac; dibezakan melalui skrin sentuh.
  assert.deepEqual(kesanPeranti(UA.ipadDesktop, 5), { jenis: "ios", pelayarDisyorkan: true });
});

test("kesanPeranti: komputer", () => {
  assert.equal(kesanPeranti(UA.chromeWindows).jenis, "komputer");
  assert.equal(kesanPeranti(UA.ipadDesktop, 0).jenis, "komputer"); // Mac sebenar
});
