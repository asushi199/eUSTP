"use client";

import { useEffect, useRef, useState } from "react";
import { NAMA_PENANDA } from "@/lib/tools/semak-ains/nama";
import { binaPautanPenanda, binaPemuat } from "@/lib/tools/semak-ains/penanda-pautan";
import { useBahasa } from "./Bahasa";
import { telefon, usePeranti } from "./peranti";
import { Ikon } from "./Ui";

type PenandaMin = { versi: number; ms: string; zh: string; ta: string; cap: { ms: string; zh: string; ta: string } };

/**
 * Komputer: butang penanda boleh seret (pautan javascript: kendiri dijana daripada versi RINGKAS
 * public/tools/semak-ains/penanda.min.json — `npm run penanda:jana` — dengan asal NEXa semasa)
 * + cara tambah manual.
 * Telefon/tablet: tiada bar penanda untuk diseret, dan Chrome Android tidak menjalankan penanda
 * sepanjang 15 000+ aksara → butang "Salin" menyalin PENANDA PEMUAT pendek (`binaPemuat`: memuat kod
 * yang sama daripada NEXa dan menyemak cap SHA-256-nya) + langkah Chrome Android / Safari iOS.
 */
export default function ButangPenanda() {
  const { bahasa, k } = useBahasa();
  const t = k.penanda;
  const peranti = usePeranti();
  const pautan = useRef<HTMLAnchorElement>(null);
  const [sumber, setSumber] = useState<PenandaMin | null>(null);
  const [kod, setKod] = useState<string | null>(null);
  const [ralat, setRalat] = useState(false);
  const [disalin, setDisalin] = useState(false);
  const [salinGagal, setSalinGagal] = useState(false);
  /* Lalai = mod tetingkap (tahan muat semula tab AINS, lihat penanda.js). /tools/semak-ains?mod=tab
   * menjana penanda cara lama (alat dalam tab baharu) sebagai jalan keluar. Lalai pernah
   * dikembalikan kepada mod tab pada 2026-11-27 pagi kerana "v8 tidak tercetus" — punca sebenar
   * ialah profil Chrome moe-dl menyekat URL javascript: (semua penanda), bukan mod tetingkap. */
  const [modTab, setModTab] = useState(false);

  useEffect(() => {
    let batal = false;
    fetch("/tools/semak-ains/penanda.min.json", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<PenandaMin>;
      })
      .then((min) => {
        if (batal) return;
        if (!min || typeof min.ms !== "string" || typeof min.zh !== "string" || typeof min.ta !== "string" || !min.cap) {
          throw new Error("format");
        }
        setModTab(new URLSearchParams(window.location.search).get("mod") === "tab");
        setSumber(min);
      })
      .catch(() => {
        if (!batal) setRalat(true);
      });
    return () => {
      batal = true;
    };
  }, []);

  /* Penanda membawa bahasa semasa (mesej amarannya + `?bahasa=` pada alat), jadi ia dijana semula
   * setiap kali bahasa ditukar pada halaman ini. */
  const diTelefon = telefon(peranti);
  useEffect(() => {
    if (!sumber) return;
    const url = diTelefon
      ? binaPemuat({ nexa: window.location.origin, bahasa, cap: sumber.cap[bahasa], mesej: t.telefon.pemuatGagal })
      : binaPautanPenanda(sumber[bahasa], {
          nexa: window.location.origin,
          mod: modTab ? "tab" : "tetingkap",
          bahasa,
        });
    pautan.current?.setAttribute("href", url);
    setKod(url);
    setDisalin(false);
    setSalinGagal(false);
  }, [sumber, modTab, bahasa, diTelefon, t.telefon.pemuatGagal]);

  const versi = sumber ? String(sumber.versi) : "";

  const salin = async () => {
    if (!kod) return;
    try {
      await navigator.clipboard.writeText(kod);
      setDisalin(true);
      setSalinGagal(false);
    } catch {
      setDisalin(false);
      setSalinGagal(true);
    }
  };

  if (peranti && diTelefon) {
    const tt = t.telefon;
    const android = peranti.jenis === "android";
    return (
      <div className="mt-3">
        <div className="rounded-xl border border-dashed border-steel bg-cloud px-4 py-3">
          {ralat ? (
            <p className="text-sm text-ink">{t.gagalMuat}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button type="button" className="btn-primary btn-sm" disabled={!kod} onClick={salin}>
                {disalin ? (
                  <>
                    <Ikon nama="betul" />
                    {t.disalin}
                  </>
                ) : (
                  t.salin
                )}
              </button>
              <span className="text-xs font-medium text-graphite">
                {tt.kodPanjang}
                {versi ? ` · ${t.versi(versi)}` : ""}
              </span>
            </div>
          )}
          {salinGagal && kod ? (
            <>
              <p className="mt-3 text-xs leading-relaxed text-ink">{tt.salinGagal}</p>
              <textarea
                readOnly
                value={kod}
                rows={3}
                className="textarea mt-2 w-full font-mono text-[11px]"
                onFocus={(e) => e.currentTarget.select()}
              />
            </>
          ) : null}
        </div>
        {!peranti.pelayarDisyorkan ? (
          <p className="mt-2 text-xs font-medium leading-relaxed text-ink">{tt.pelayarLain(android ? "Chrome" : "Safari")}</p>
        ) : null}
        <p className="mt-3 text-xs font-semibold text-charcoal">{tt.caraPasang}</p>
        <ol className="mt-1.5 list-decimal space-y-1.5 pl-5 leading-relaxed">
          {(android ? tt.android(NAMA_PENANDA) : tt.ios(NAMA_PENANDA)).map((langkah) => (
            <li key={langkah}>{langkah}</li>
          ))}
        </ol>
        <p className="mt-2 rounded-lg bg-cloud px-3 py-2 leading-relaxed text-ink">
          {android ? tt.androidGuna(NAMA_PENANDA) : tt.iosGuna(NAMA_PENANDA)}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-graphite">{t.notaBahasa}</p>
        <details className="mt-2 text-sm text-graphite">
          <summary className="cursor-pointer text-xs font-medium text-charcoal hover:text-ink">{tt.bantuan}</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">
            <li>{tt.bantuanKod}</li>
            {android ? <li>{tt.bantuanAndroid}</li> : null}
            <li>{tt.bantuanPopup}</li>
            <li>{tt.bantuanSekolah}</li>
            <li>{tt.bantuanDiurus}</li>
          </ul>
        </details>
      </div>
    );
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-dashed border-steel bg-cloud px-4 py-3">
        {ralat ? (
          <p className="text-sm text-ink">{t.gagalMuat}</p>
        ) : (
          <>
            {/* Nama penanda = teks pautan; normal-case supaya tidak jadi huruf besar. */}
            <a
              ref={pautan}
              draggable
              onClick={(e) => e.preventDefault()}
              className="btn-primary btn-sm cursor-grab normal-case tracking-normal active:cursor-grabbing"
              aria-disabled={!kod}
              title={t.petuaSeret}
            >
              {modTab ? `${NAMA_PENANDA} (tab)` : NAMA_PENANDA}
            </a>
            <span className="flex items-center gap-1.5 text-xs font-medium text-graphite">
              <Ikon nama="muat" className="h-3.5 w-3.5 rotate-180" />
              {t.seret}
              {versi ? ` · ${t.versi(versi)}` : ""}
              {modTab ? ` · ${t.modTab}` : ""}
            </span>
          </>
        )}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-graphite">{t.notaBahasa}</p>
      <details className="mt-2 text-sm text-graphite">
        <summary className="cursor-pointer text-xs font-medium text-charcoal hover:text-ink">{t.bantuanBar}</summary>
        <p className="mt-2 leading-relaxed">
          {t.bantuanBarSebelum}{" "}
          <kbd className="rounded border border-fog bg-cloud px-1.5 py-0.5 text-xs font-semibold text-ink">Ctrl+Shift+B</kbd>{" "}
          {t.bantuanBarSelepas}
        </p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 leading-relaxed">
          <li>{t.manual1}</li>
          <li>{t.manual2(NAMA_PENANDA)}</li>
        </ol>
        <button type="button" className="btn-outline-ink btn-sm mt-3" disabled={!kod} onClick={salin}>
          {disalin ? t.disalin : t.salin}
        </button>
      </details>
      <details className="mt-2 text-sm text-graphite">
        <summary className="cursor-pointer text-xs font-medium text-charcoal hover:text-ink">{t.bantuanSekat}</summary>
        <p className="mt-2 leading-relaxed">{t.bantuanSekatIsi}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 leading-relaxed">
          <li>{t.sekat1}</li>
          <li>{t.sekat2(NAMA_PENANDA)}</li>
          <li>{t.sekat3}</li>
        </ol>
      </details>
      <details className="mt-2 text-sm text-graphite">
        <summary className="cursor-pointer text-xs font-medium text-charcoal hover:text-ink">{t.telefon.komputer}</summary>
        <p className="mt-2 leading-relaxed">{t.telefon.komputerIsi}</p>
      </details>
    </div>
  );
}
