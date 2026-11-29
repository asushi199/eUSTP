/**
 * Pengesanan peranti untuk panduan pemasangan penanda Verix (tulen — tiada akses `window`, supaya
 * boleh diuji). Telefon tidak boleh "seret ke bar penanda", jadi panduan dan butang berbeza:
 * - Android: Chrome — penanda dijalankan dengan menaip namanya dalam bar alamat.
 * - iPhone/iPad: Safari — penanda dijalankan dari menu Penanda (ikon buku).
 * Pelayar lain (Samsung Internet, Firefox, Chrome/Edge iOS, pelayar dalam aplikasi seperti
 * WhatsApp/Facebook) belum diuji / tidak menjalankan penanda dengan baik → `pelayarDisyorkan`
 * palsu dan halaman memaparkan cadangan pelayar.
 */
export type JenisPeranti = "android" | "ios" | "komputer";
export type Peranti = { jenis: JenisPeranti; pelayarDisyorkan: boolean };

const BUKAN_CHROME_ANDROID = /; wv\)|SamsungBrowser|EdgA\/|OPR\/|YaBrowser|UCBrowser|MiuiBrowser|HuaweiBrowser|HeyTapBrowser|Firefox\/|FBAN|FBAV|Instagram|Line\//;
const BUKAN_SAFARI_IOS = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\//;

/**
 * @param ua navigator.userAgent
 * @param sentuhMaks navigator.maxTouchPoints — iPadOS melaporkan dirinya sebagai Mac; > 1 = iPad.
 */
export function kesanPeranti(ua: string, sentuhMaks = 0): Peranti {
  if (/Android/i.test(ua)) {
    return { jenis: "android", pelayarDisyorkan: /Chrome\/\d/.test(ua) && !BUKAN_CHROME_ANDROID.test(ua) };
  }
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && sentuhMaks > 1)) {
    return { jenis: "ios", pelayarDisyorkan: /Safari\//.test(ua) && !BUKAN_SAFARI_IOS.test(ua) };
  }
  return { jenis: "komputer", pelayarDisyorkan: true };
}
