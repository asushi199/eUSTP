/**
 * Bina pautan `javascript:` penanda Verix daripada kod ringkas (penanda.min.json) — selamat untuk
 * pelayar (tiada terser). Pemegang tempat diganti dengan nilai semasa halaman pasang.
 */
export function binaPautanPenanda(kod: string, p: { nexa: string; mod: "tab" | "tetingkap"; bahasa: string }): string {
  const js = kod
    .replace(/__NEXA_ORIGIN__/g, p.nexa)
    .replace(/__SAHPANTAS_MOD__/g, p.mod)
    .replace(/__VERIX_BAHASA__/g, p.bahasa);
  return `javascript:${encodeURIComponent(js)}`;
}

/** Rentetan JS berpetikan tunggal (petikan tunggal tidak dikod oleh encodeURIComponent → URL lebih pendek). */
function petik(s: string): string {
  return `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n")}'`;
}

/**
 * Penanda PEMUAT untuk telefon (~1–2 ribu aksara). Chrome Android tidak menjalankan penanda penuh
 * (15 000+ aksara) walaupun ia dicadangkan dalam bar alamat — disahkan pengguna 2026-11-30: penanda
 * `javascript:alert(1)` berjalan, Verix tidak (walaupun pada halaman bukan AINS).
 *
 * Aliran: iframe tersorok /tools/semak-ains/muat.html (hanya AINS boleh membingkainya) → postMessage
 * kod ringkas → semak SHA-256 = `cap` yang dibenamkan semasa dipasang → `eval` kod itu dalam tab AINS
 * (sama seperti penanda penuh diklik). Jadi hanya kod yang sama seperti semasa dipasang boleh berjalan;
 * apabila penanda.js berubah (versi baharu), cap tidak sepadan → mesej "pasang semula".
 * `mesej` (satu bahasa) dipapar jika kod tidak dapat dimuat/disahkan dalam 20 s.
 */
export function binaPemuat(p: { nexa: string; bahasa: string; cap: string; mesej: string }): string {
  const js =
    `(function(){var N=${petik(p.nexa)},B=${petik(p.bahasa)},H=${petik(p.cap)},M=${petik(p.mesej)},D=document;` +
    `if(location.hostname!=='ains.moe.gov.my'){alert(M);return}` +
    `var f=D.createElement('iframe'),t=setTimeout(function(){h();alert(M)},2e4);` +
    `function h(){removeEventListener('message',m);f.remove()}` +
    `function m(e){var d=e.data;if(e.origin!==N||e.source!==f.contentWindow||!d||d.sumber!=='verix-muat')return;` +
    `clearTimeout(t);h();var k=String(d.kod||'');if(!k){alert(M);return}` +
    `crypto.subtle.digest('SHA-256',new TextEncoder().encode(k)).then(function(x){var c='';` +
    `new Uint8Array(x).forEach(function(y){c+=(y<16?'0':'')+y.toString(16)});if(c!==H){alert(M);return}` +
    `(0,eval)(k.split('__NEXA_ORIGIN__').join(N).split('__SAHPANTAS_MOD__').join('tetingkap').split('__VERIX_BAHASA__').join(B))` +
    `},function(){alert(M)})}` +
    `addEventListener('message',m);f.style.display='none';f.referrerPolicy='no-referrer';` +
    `f.src=N+'/tools/semak-ains/muat.html?b='+B;D.body.appendChild(f)})()`;
  return `javascript:${encodeURIComponent(js)}`;
}
