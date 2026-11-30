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
