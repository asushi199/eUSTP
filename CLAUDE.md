# CLAUDE.md — NEXa Manjung

## Projek

PWA Next.js 15 yang menggabungkan 5 modul USTP (Laporan DPD, Laporan PSS, Direktori
GPICT/DELIMa/GPM, Tempahan PKG, Portal Sumber/Analisis/Maklumat Asas). Sumber asal berada di
`C:\ClaudeProject\ustpallin1\needtocombine\`; templat seni bina ialah
`C:\ClaudeProject\ustpallin1\template\egerak-v2`.

## Peraturan penting

- **UI 100% Bahasa Melayu.** Komen kod boleh BM atau Inggeris. **Pengecualian sah (permintaan
  pengguna 2026-11-28): alat Verix** (`/tools/semak-ains`) tiga bahasa — BM / 中文 / தமிழ் — melalui
  kamus `lib/tools/semak-ains/i18n/`. Halaman lain (termasuk kepala halaman & menu di sekeliling
  alat) kekal BM.
- **Ejaan CoE:** Centre of Excellence dipaparkan sebagai **`CoE`**, bukan
  `COE`/`coe`. Jangan `text-transform: uppercase` pada teks yang mengandungi
  `CoE` (akan jadi `COE`). Id/slug/fail kekal huruf kecil.
- **Public-first:** halaman awam TIDAK melalui auth. Middleware hanya memadankan
  `/admin/:path*`, `/login`, `/tukar-kata-laluan`. Semakan peranan dalam
  `app/(admin)/layout.tsx` + `lib/rbac.ts`.
- **Sesi staf** (`staf_sesi`, `/admin/sesi`): middleware hanya menyemak tandatangan JWT; peranti yang
  dilog keluar dari jauh dihalang oleh `requireUser()` / `auth()` (`lib/auth.ts`). Halaman staf baharu
  di luar `(admin)` MESTI panggil `requireUser()`. Tulis `staf_sesi` hanya melalui `lib/sesi/sesi.ts`
  (membatalkan cache). JANGAN tukar `AUTH_SECRET` — ia juga kunci penyulitan MyKad.
- **Next 15:** `params` / `searchParams` / `cookies()` / `headers()` ialah Promise —
  mesti `await`. Jangan salin kod Next 14 dari projek asal tanpa suaian.
- **Edge-safe:** jangan import `db`/`bcrypt` dalam `lib/auth.config.ts` atau middleware.
- **Drizzle:** semua jadual dalam `lib/schema.ts`. Trigger (cth. advisory-lock tempahan)
  perlu migrasi custom (`drizzle-kit generate --custom`) — drizzle-kit tidak menjananya.
- **RLS sebagai kunci PostgREST, bukan autorisasi aplikasi.** Semua akses DB
  di sisi pelayan melalui Drizzle (peranan `postgres` memintas RLS). Jadual
  `public` mesti `ENABLE ROW LEVEL SECURITY` tanpa polisi, supaya Data API
  (anon/authenticated) tidak dapat baca/tulis. Jadual baharu sertakan ini
  dalam migrasi (lihat `0038_enable_rls_lock_postgrest`).

## Reka bentuk (hp DESIGN.md)

- Kanvas putih; **biru `#024ad8` hanya untuk CTA/aksen — maksimum 2 unsur biru setiap skrin**.
- **Pengecualian sah (keputusan pengurusan): kad hub `HOME_MODULES` (halaman utama)
  guna kepala kad berwarna penuh.** `.portal-module-card-head` = `background:
  var(--module-accent)` tepu + teks putih, satu warna per modul (accent dalam
  `lib/module-theme.ts`). Ini dikehendaki pengurusan — JANGAN tenangkan/nyahtepu
  atau tukar kepada kepala putih; dahulu pernah diubah suai tetapi ditolak.
- Dakwat `#1a1a1a`, kelabu `graphite/steel/fog/cloud`; kad radius 8–16px, butang 4px, 44px tinggi.
- Fon: Manrope (`--font-sans`). Butang: uppercase, tracking 0.7px.
- Kelas sedia ada dalam `app/globals.css`: `.btn-primary/.btn-ink/.btn-outline/.btn-outline-ink`,
  `.card`, `.input`, `.textarea`, `.label`, `.status-badge`, `.status-dot`, `.link-blue`.
- Halaman ditutup dengan jalur dakwat gelap (`SiteFooter`).
- Status: pending=graphite, approved/SELESAI=primary, rejected=bloom-deep.

## Struktur

- `app/(public)/…` — awam (TopNav + BottomTabBar + SiteFooter)
- `app/(auth)/login` — log masuk
- `app/(admin)/admin/…` — backend (perlu log masuk)
- `lib/actions/…` — server actions per modul
- `lib/tempahan/…` — logik porting dari tempahan-pkg-manjung
- **Storan fail — Supabase Storage ialah default** (bucket awam `room-photos`;
  perlukan `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` JWT
  `eyJ...` dalam `.env.local`). Guna Google Drive (via `gas/Code.gs`) **hanya**
  untuk kes bervolum besar/berterusan (cth. gambar laporan DPD/PSS, subPath
  `[tahun, bulan, modul]`) — sebab pelan Supabase Storage kami ialah **free
  tier** (kuota storan terhad). Contoh sedia ada: gambar bilik tempahan
  (`lib/tempahan/room-photos.ts` `uploadRoomPhoto`) dan logo PKG
  (`uploadPkgLogo`, `pkgs.logoSrc`).
- `lib/stats/` — satu statistik satu fungsi; carta recharts di `/statistik`,
  `/analisis` dan modal Analisis halaman utama (`HomeAnalisisBand`, dimuat
  malas via `next/dynamic` — JANGAN import recharts terus dalam halaman utama).
- **OSC sudah dimansuhkan.** `/osc` dan `/sumber` dihalakan ke `/resources`.
  Halaman utama papar jalur **CoE Analytics** (bukan kad) + 6 kad
  `HOME_MODULES` (Reports, Resources, Direktori, Services, Media, Tools). Menu
  desktop di bar sisi; telefon kekal tab bawah + Lagi. `/analisis` kekal
  dalaman (staf).
- **Program Ains — dasar data tahunan** (jadual `analisis_ains_*`, import via
  `npm run db:import-ains`). Data terperinci murid hanya disimpan untuk
  **tahun semasa**; tahun lalu diarkib supaya DB tidak membengkak setiap tahun:
  - `analisis_ains_murid` + `analisis_ains_murid_bulanan` = nama + e-mel murid
    (~42 MB untuk satu tahun, ~25k murid × 7 bulan). Dipadam bagi tahun yang
    diarkib; tahun itu tiada lagi senarai/graf murid.
  - `analisis_ains_sekolah` (~0.2 MB setahun) **dikekalkan** — ringkasan
    sekolah × bulan: carta, ranking & senarai sekolah untuk tahun lalu masih
    berfungsi. Ini yang dimaksudkan "data kasar" (macam 2025 yang hanya ada
    ringkasan).
  - Langkah arkib tahun T (buat selepas laporan Dis T selesai, sebelum atau
    semasa import Jan T+1): (1) `npm run db:backup-pgdump:upload` dan sahkan
    fail ada di Drive — sandaran itu menyimpan butiran murid T; (2) padam
    `analisis_ains_murid_bulanan` WHERE tahun = T, kemudian padam
    `analisis_ains_murid` yang tiada baris bulanan lagi; (3) `VACUUM (FULL,
    ANALYZE)` pada kedua-dua jadual; (4) catat dalam `AI_CONTEXT_LOG.md`.
  - Skrip `scripts/archive-ains-tahun.ts` BELUM ditulis (patut ada `--dry-run`
    dan enggan padam jika tiada sandaran terkini). UI tahun diarkib juga belum
    disuaikan: tukar "Tiada murid sepadan" kepada nota "Butiran murid telah
    diarkibkan" (`components/analisis/AinsExplore.tsx`).
  - Butiran murid = data peribadi: jangan komit CSV/eksport murid ke git;
    simpan hanya dalam sandaran Drive peribadi.
  - Import bulanan: upsert murid guna `setWhere nama IS DISTINCT FROM` —
    jangan buang, UPDATE tanpa perubahan menjana tuple mati (bloat 6× pernah
    berlaku; dibaiki 2026-10-13).
- **DELIMa — sumber tunggal d3.delima.edu.my (rasmi KPM).** Log masuk d3 = Google OAuth (token
  d3 sah 24 jam, tiada token segar semula), jadi TIADA cron/skrip pelayan — jangan cuba lagi.
  Cara biasa: **penanda "DELIMa → NEXa"** (`public/penanda/delima-d3.js`, dipasang dari
  `/admin/analisis?modul=delima`): pegawai log masuk d3, klik penanda → ia baca PPD + setiap
  sekolah (1 Jan → hari ini) melalui API d3 dalam tab itu → buka `/penanda/delima-d3#d=…` →
  semak → "Simpan ke NEXa" (`terimaDelimaD3`, Admin/Pegawai; halaman itu awam supaya data tidak
  hilang semasa log masuk, kebenaran disemak dalam action). Teras semak + simpan dikongsi dengan
  skrip CSV: `lib/analisis/delima-d3-simpan.ts` (jumlah sekolah = PPD, padan nama → kod, satu
  snapshot sebulan ditimpa). Ubah `delima-d3.js` = naikkan `VERSI_PENANDA` (+
  `VERSI_PENANDA_D3_MIN` jika format muatan berubah). Cara lama masih ada:
  `scripts/data/delima-d3-YYYY-MM-DD.csv` + `npm run db:import-delima-d3 -- <fail>`. Paparan =
  snapshot d3 terbaharu (`getDelimaTerkini`). DELIMa Perak tidak lagi dibaca. Eksport CSV pengguna d3 (SPP)
  mengandungi No. KP — jangan komit / jangan papar. Buat masa ini paparan **bilangan sahaja**
  (tiada senarai nama guru belum log masuk); senarai nama hanya jika diminta → "Pelan 2" dalam
  `AI_CONTEXT_LOG.md` (2026-10-16).
- **DCS — sumber dcs.moe.edu.my (5 akaun PKG Manjung).** Perlu log masuk pengguna setiap akaun
  (Claude TIDAK memasukkan kata laluan). Claude baca Dashboard/Progress/Top Schools/Ranking, simpan
  `scripts/data/dcs-YYYY-MM-DD.json`, lalu `npm run db:import-dcs -- <fail>`. Paparan = snapshot
  terkini setiap tahun (`getDcsTerkiniIkutTahun`); 2025 = metrik lama `analisis_metrics` (dcs).
- **ESN — sumber esn.moe.edu.my (akaun PPD Manjung).** Perlu log masuk pengguna (Claude TIDAK
  memasukkan kata laluan). Claude baca Dashboard + Status Pelaksanaan (`/ppd/progress`; API
  `/admin/ppd-progress/50/{1,2}` — ambil 10 rekod sehalaman, `length` besar beri 504), simpan
  `scripts/data/esn-YYYY-MM-DD.json`, lalu `npm run db:import-esn -- <fail>`. Tarikh akhir
  6 Dis 2026 dalam `ESN_TARIKH_AKHIR` (asalnya 15 Dis; dipinda 2026-11-17). Buang rekod ujian ESN (cth. `SMK BERTESTING` / ABC1234) daripada JSON sebelum import.
- **AI Tools (OPTIK) — tiada admin; data melalui Claude.** Sumber: eksport DELIMa (belum-ai-tools guru &
  murid, belum-login guru, xlsx "Paling Aktif" Perak). Jalankan `npm run db:import-optik -- --guru-belum …
  --murid-belum … --login-belum … --xlsx … --tarikh YYYY-MM-DD` (`--dry-run` dahulu). Hanya `PPD MANJUNG`
  diambil; e-mel & nama murid TIDAK disimpan; jangan komit CSV/xlsx mentah. "Selesai" = guru pernah guna AI
  Tools; belum log masuk **dikira selesai buat masa ini** (`BELUM_LOGIN_DIKIRA_SELESAI` dalam
  `lib/analisis/optik-parse.ts`, keputusan pengurusan — peratus tak boleh turun) tetapi dipapar berasingan. KPI kebangsaan/TOV disimpan dalam `analisis_metrics` (modul
  `optik`) — ubah melalui skrip/DB, bukan UI.
- **Kiosk tempahan** `/kiosk/[pkg]` (awam, kanvas menegak 1080×1920) — hanya PKG dalam
  `KIOSK_CONFIG` (`lib/tempahan/kiosk.ts`; kini Sitiawan, 3 bilik disewa). Approved sahaja,
  papar aktiviti + nama pemohon sahaja. Warna titik per bilik = pengecualian reka bentuk.
- **Kunjung Bantu DELIMa** `/laporan-kunjung-bantu` (instrumen JPN 2026–2027): sekolah isi Ya/Tidak
  (auto-simpan + tiket), pegawai semak per item di `/admin/kunjung-bantu/[kod]`, sahkan → rekod dikunci +
  cop SVG pada `/cetak/kunjung-bantu`. Item dalam `lib/kunjung-bantu/instrumen.ts`; Aspek 2 = peratus d3
  automatik (dibekukan semasa disahkan). Laporan Akhbar/MJKD/Tebus Buku disorok dari CoE Reports
  (2026-11-25) — tambah semula href dalam `LAPORAN_SECTIONS` jika perlu tahun depan.
- **CoE Tools** `/tools` — hub alat bantuan guru (`TOOLS_SECTIONS` dalam `lib/module-theme.ts`;
  alat baharu = modul dalam `MODULES` + href dalam senarai). Alat pertama **Verix**
  (dahulu "SahPantas AINS" / "Semak Rekod AINS"; nama paparan dalam `lib/tools/semak-ains/nama.ts` —
  laluan, id, jadual, kunci storan & nama dalaman penanda (`sahpantas-tetingkap`, `__sahpantas*`)
  KEKAL kerana penanda sedia ada bergantung padanya)
  `/tools/semak-ains`: penanda kendiri `public/tools/semak-ains/penanda.js` dalam tab AINS +
  enjin peraturan `lib/tools/semak-ains/` dalam pelayar (tiada data murid ke pelayan, tiada AI).
  **Tiga bahasa:** semua teks UI alat dalam `i18n/ms.ts` (rujukan; `Kamus = typeof ms`), `zh.ts`,
  `ta.ts` — rentetan baharu MESTI ditambah ke ketiga-tiga fail (tsc menolak kunci tertinggal); guna
  `useBahasa()` (`components/tools/semak-ains/Bahasa.tsx`), jangan tulis teks BM terus dalam
  komponen. Bahasa disimpan dalam localStorage `semak-ains:bahasa`; penanda membawa `?bahasa=`
  (bahasa semasa dipasang) kerana storan dalam tetingkap dipartisi di bawah AINS. Mesej ralat
  `penanda.js` kekal BM dan diterjemah di UI oleh `terjemahRalatPenanda` — ubah teks itu dalam
  `penanda.js` = kemas kini `ms.ralatPenanda` (ada ujian). Terjemahan Tamil belum disemak penutur jati.
  Ubah standard lalai (`standard.ts`) atau peraturan (`peraturan.ts`/`pendua.ts`/`rawak.ts`) = naikkan `VERSI_ENJIN`; ubah `penanda.js` = naikkan
  `VERSI_PENANDA` (+ `VERSI_PENANDA_MIN` jika tidak serasi) **dan jalankan `npm run penanda:jana`** —
  yang dipasang ialah versi ringkas `penanda.min.json` (terser, satu bahasa; ujian gagal jika tidak selari). Pemantauan bilangan sahaja
  `semak_ains_log` → `/admin/semak-ains`. Ujian `npm run test:tools`. Fixture mesti sintetik
  (jangan komit teks/nama murid sebenar). Semak reka letak semua fasa tanpa AINS di
  `/dev/semak-ains?fasa=keputusan` (data sintetik, tiada log, dev sahaja). Spesifikasi
  `docs/superpowers/specs/2026-11-25-semak-rekod-ains-design.md`. Perangkap AINS (ditemui
  2026-11-26): `updatestatus` mesti guna ID dalaman berangka (`data-key` baris senarai =
  `#data_id` butiran), BUKAN UUID pautan — AINS menjawab `success` walaupun ID salah, jadi
  bukti kejayaan hanyalah pengesahan selepas tindakan (baca semula senarai menunggu). Jangan
  guna `confirm()`/`alert()` dalam penanda semasa tab AINS di latar belakang (Chrome menyekatnya).
  **Mod tetingkap (lalai sejak penanda v8):** penanda membuka tetingkap `about:blank` berasal AINS
  yang memuatkan jambatan + iframe `/tools/semak-ains/tetingkap` (di luar kumpulan `(public)`,
  tiada menu; `frame-ancestors` AINS sahaja dalam `next.config.mjs`), supaya tab AINS boleh dimuat
  semula tanpa putus. Tetingkap & tab AINS saling memulihkan (penjaga dalam `penanda.js`).
  `?mod=tab` pada halaman pasang = penanda cara lama. **Penanda "tiada respons langsung"** = profil Chrome moe-dl (terurus) menyekat URL
  `javascript:` — semua penanda gagal senyap, bukan pepijat kita (disahkan 2026-11-27); penyelesaian: Edge
  atau profil Chrome tanpa akaun moe-dl; log masuk AINS seperti biasa (akaun AINS tidak terjejas). Aliran ini TIDAK boleh diuji dalam pelayar
  terbina Claude (pop-up & localhost disekat) — minta pengguna uji dalam Chrome.
  **Telefon/tablet (penanda v11, 2026-11-29; v12 ringkas 2026-11-30):** Chrome Android (taip nama penanda
  dalam bar alamat → cadangan berikon penanda; dari senarai Penanda TIDAK berjalan) / Safari iPhone-iPad
  (menu Penanda). Chrome Android tidak mencadangkan penanda > 32 KB (`kMaxURLDisplayChars`) — penanda
  penuh 42 KB tidak muncul (disahkan pengguna); versi ringkas ≈ 16–18 KB, had ujian 24 000 aksara.
  **Tetapi Chrome Android juga TIDAK menjalankan penanda 15 000+ aksara** (muncul, diketuk, tiada
  respons — `javascript:alert(1)` berjalan; disahkan 2026-11-30) → telefon memasang **penanda pemuat**
  (`binaPemuat` dalam `penanda-pautan.ts`, ~1.4–2.3 ribu aksara): iframe tersorok
  `/tools/semak-ains/muat.html` (`frame-ancestors` AINS sahaja) → postMessage kod ringkas → semak
  SHA-256 = `cap` dalam `penanda.min.json` (dibenamkan semasa dipasang) → `eval` dalam tab AINS.
  **Disahkan pengguna pada Chrome Android sebenar (2026-11-30).**
  Komputer kekal penanda kendiri (seret). Ubah `penanda.js` = cap berubah = pemuat telefon lama
  memaparkan "pasang semula" (dijangka). `kesanPeranti`
  (`lib/tools/semak-ains/peranti.ts`) memilih panduan; telefon dapat butang "Salin kod" + langkah
  platform (tiada seret). Pembalut tetingkap dalam `penanda.js` MESTI ada `<meta name="viewport">`
  (tanpanya iframe dipapar 980px dikecilkan) dan `allow="screen-wake-lock"` (`useKunciSkrin` kekalkan
  skrin hidup semasa membaca/melaksana). Nama sekolah: jika `innerText` tiada (menu profil tersorok
  pada skrin sempit), sandaran = semua nod teks. Simulasi aliran penuh (bukan ganti ujian telefon
  sebenar): Playwright + pelayan https AINS palsu, `--host-resolver-rules=MAP ains.moe.gov.my
  127.0.0.1:<port>` + `--proxy-server=direct://` (jangan guna `route` Playwright — `fetch` dari
  tetingkap `about:blank` tergantung), dan `next dev` **tanpa `DATABASE_URL`** (persekitaran Claude
  mungkin ada URL DB sebenar; API log akan cuba menulis).
- **CoE Tools — Maklum Balas Sekolah** `/tools/maklum-balas` (dipecah daripada maklum balas MJKD, 2026-12-02):
  sektor/unit lain kumpul maklum balas sekolah (status 4 pilihan + catatan + bukti). **Kawalan USTP = satu
  pautan urus untuk satu penggunaan** — dijana di `/admin/maklum-balas` (had perkara, tarikh tutup
  maksimum, gambar ya/tidak; Papan Admin → kad CoE Tools `/admin/tools`, bersama Verix
  `/admin/semak-ains` — alat baharu tambah kad di situ, bukan CoE Reports); hanya hash SHA-256 token disimpan, token dipapar sekali; jana semula =
  pautan lama mati; gantung = sekolah ditutup + sektor baca sahaja. Sektor urus di
  `/tools/maklum-balas/urus/<token>` (tiada log masuk — setiap action mengesahkan token); sekolah isi di
  `/tools/maklum-balas/isi/<KOD6>`. Kod `lib/maklum-balas/`, jadual `mb_*` (migrasi 0064). Modul ini
  BERDIRI SENDIRI — jangan import dari `lib/mjkd/` (MJKD akan dibuang); helper sekolah dikongsi di
  `lib/sekolah/`. Borang awam dicache (tag `maklum-balas` + `mb:<KOD>`); tulisan baharu mesti
  `revalidateTag(tagBorangMb(kod))`. **Mod Pembentangan** (salinan mod pembentangan MJKD, maklum balas
  SAHAJA: Pembukaan → Papan Pemuka → perkara → Semua Soalan → Penutup) di
  `components/maklum-balas/pembentangan/` + `lib/maklum-balas/pembentangan.ts`; dibuka dari tab
  Keputusan (`/tools/maklum-balas/urus/<token>/pembentangan`, di luar kumpulan (public)) atau admin
  (`/admin/maklum-balas/[id]/pembentangan`). Pengecualian reka bentuk sama seperti pembentangan MJKD
  (kanvas 1920×1080, aksen emas, logo KPM/PPD). ★ Sorotan = `mb_jawapan_item.dipilih` (migrasi 0065). Teks perkara
  "[SEKTOR X]⏎Tajuk⏎• isi" dihurai semasa dipapar (`huraiPerkara`); Papan Pemuka tidak
  ditatal — perkara banyak dibahagi kepada halaman (`bahagiHalaman`) — semak di `/dev/pentas-mb?n=32&hantar=60` (dev sahaja).
- **Takwim USTP** `/admin/takwim` (staf sahaja): NEXa ialah tempat urus tunggal; setiap sesi `TARIKH`
  dihantar ke Sentra (F:\SentRa, `POST /api/nexa/takwim`, rujukan `nexa:<takwim_sesi.id>`), `TEMPOH` kekal di
  Gantt sahaja. Tulis `takwim_*` hanya melalui `lib/takwim/simpan.ts`, kemudian `segerakSentra(ids)` — jangan
  padam baris `takwim_sesi` (guna `aktif=false`, jika tidak rekod Sentra tertinggal). Ubah kontrak = ubah
  `lib/nexa-takwim-input.ts` di Sentra juga. Warna fokus pada Gantt = pengecualian reka bentuk. Import tahunan:
  `npm run db:import-takwim -- scripts/data/takwim-YYYY.json`.
- **Laporan DPD & PSS** (`/laporan-dpd`, `/laporan-pss`): beralih daripada Looker Studio
  kepada halaman dalaman bersepadu (tab `Analisis` / `Tulis Laporan` / `Senarai Laporan`,
  `LAPORAN_ENTRY_OVERRIDE.enabled = false`). Arkib statistik 2025–2026 disimpan statik
  dalam `lib/stats/dpd-arkib.ts` & `lib/stats/pss-arkib.ts` (0 egress; PSS tiada data 2025;
  DPD 2024 diabaikan). Mulai 2027, penghantaran terus masuk DB + `unstable_cache` (tag
  `laporan-dpd` / `laporan-pss`). Tanpa emel; nama pelapor ditarik daripada Direktori Sekolah
  (`GPICT` untuk DPD, `GPM` untuk PSS), 1–4 gambar landskap di Google Drive, jana PDF OPR
  melalui `pdf-lib`. Dua kad `Laporan DPD` & `Laporan PSS` dipaparkan dalam jalur
  `CoE Analytics` (`HomeAnalisisBand`, modal dimuat malas; `SHOW_LAPORAN_TILES=true`).
- **MJKD 2026 = satu acara, satu rekod `mjkd_mesyuarat`** (kehadiran, minit +
  perkara Bil.1/2026, maklum balas, bahan). Jangan pecah semula kepada Bil.1/Bil.2
  — keputusan pengurusan. Label minit dalam `lib/mjkd/acara.ts` (`MINIT_RUJUKAN`).
  Halaman awam `/laporan-mjkd` HANYA minit + maklum balas (kehadiran/bahan
  dipaparkan dalam mod pembentangan sahaja) dan IKUT reka bentuk standard.
  **Mod pembentangan sahaja** ialah **pengecualian reka bentuk** (acara seluruh
  daerah: kanvas tetap 1920×1080, logo KPM/PPD, aksen emas; tema terang lalai,
  T = pentas gelap) — jangan "betulkan" ikut had biru / kanvas putih. Kod di
  `components/mjkd/pembentangan/`, spesifikasi `MJKD/PLAN-pembentangan-v2.md`;
  semak reka letak tanpa DB di `/dev/pentas` (dev sahaja). Catatan maklum balas wajib 5W1H (≥ 30 aksara); gambar bukti di
  Drive dengan token HMAC (`lib/mjkd/foto-token.ts`). Halaman admin MJKD: query
  BERURUTAN dalam `withDbTimeout` + `loading.tsx` (elak tab "tergantung").

## Egress Supabase (free tier 5 GB/bulan) — wajib

Sasaran purata **≤ 150 MB/hari**. 99% egress ialah **Shared Pooler** (query DB dari
Vercel), bukan Storage. Okt–Nov 2026 pernah capai ~550 MB–1 GB/hari (diagnosis penuh:
`AI_CONTEXT_LOG.md` 2026-11-05).

- **Halaman awam & halaman utama:** data DB baca-sahaja mesti melalui `unstable_cache`
  (contoh `lib/home-cache.ts`, `lib/analisis/ains-queries.ts`) supaya kos DB TIDAK naik
  ikut bilangan pelawat/bot. Data import bulanan → cache 15 min–1 jam; data yang diubah
  melalui borang/admin → `tags` + `revalidateTag` dalam server action.
- **Jangan `db.select()` penuh** pada jadual berlajur besar (CSV/teks mentah, jsonb `data`,
  base64). Pilih lajur yang dipapar sahaja. Punca utama 2026: `analisis_optik_snapshots.raw_csv`
  (~420 KB/baris) ditarik setiap lawatan halaman utama walaupun tidak digunakan.
- **Snapshot berbilang:** ambil terkini sahaja (`selectDistinctOn` / `limit`) — jangan tarik
  semua baris lalu tapis dalam JS.
- **Senarai besar** (nama murid/pelajar, ratusan baris): jangan papar penuh secara lalai;
  tapis/had dalam SQL; jangan panggil query yang sama dua kali (cth. `generateMetadata` + page).
- **Gambar Storage:** mampat semasa muat naik + `cache-control` panjang
  (`lib/tempahan/image-compress.ts`).
- **Cron/sandaran:** sandaran JSON mingguan; jangan tambah cron yang `select *` kerap.
- **Selepas ciri baharu yang membaca DB:** semak Supabase → Usage → Egress (hover = pecahan
  jenis) beberapa hari kemudian; `extensions.pg_stat_statements` untuk query paling banyak baris.

### Cache data (24 jam + dibatalkan bila berubah)

- Tag dalam `lib/cache-tags.ts` (`home`, `home-perkhidmatan`, `ains`, `direktori`,
  `resources-cards`, `media-cards`). Data import/admin: `LONG_REVALIDATE_S` (24 jam);
  Perkhidmatan halaman utama (tempahan/Khidmat Bantu/pinjaman) kekal 15 minit.
- **API kongsi sekolah** `GET /api/kongsi/sekolah/[kod]` (kunci `KONGSI_SEKOLAH_KUNCI`) dibaca oleh
  portal SJK (C) Uk Ing (F:\UkIngDashboard, `app/src/lib/eustp-shared.ts`) untuk DELIMa/DCS/ESN; cache
  tag `home`. Jangan ubah/buang medan `KongsiSekolah` tanpa menaikkan `KONGSI_VERSI` dan mengemas kini
  portal itu (penambahan medan selamat). AINS sengaja tidak dikongsi.
- **Setiap laluan tulis** ke data yang dicache MESTI `revalidateTag(...)`: server action,
  `lib/*/publish.ts` (NexaBot), dan skrip import (`await revalidateSite([...])` dari
  `scripts/revalidate-site.ts` → POST `/api/revalidate`, `CRON_SECRET`). Ciri/skrip baharu
  yang menulis jadual bercache tanpa ini = data lama sehingga 24 jam.
- **Ubahan terus dalam Supabase (SQL editor/Table editor) atau skrip tanpa cangkuk TIDAK
  mengosongkan cache.** Selepas itu: butang **"Kosongkan cache"** di `/admin/backup`, atau
  `npm run cache:clear` (semua) / `npm run cache:clear -- home ains`.
- **Peringatan untuk Claude:** apabila pengguna menyebut data tidak dikemas kini, atau baru
  mengubah data terus dalam Supabase / menjalankan skrip, INGATKAN mereka tentang cache dan
  cara mengosongkannya sebelum menyiasat punca lain.

## Selepas setiap fasa

`npm run build` + `npm run typecheck` + smoke semua route baharu + catat dalam
`AI_CONTEXT_LOG.md`.
