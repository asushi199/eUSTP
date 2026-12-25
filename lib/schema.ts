import {
  pgTable,
  serial,
  text,
  boolean,
  timestamp,
  pgEnum,
  index,
  uniqueIndex,
  uuid,
  integer,
  primaryKey,
  date,
  doublePrecision,
  jsonb,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/* ============================== Auth ============================== */

export const peranan = pgEnum("peranan", ["Admin", "Pegawai", "PKG_Admin"]);

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    username: text("username").notNull(),
    passwordHash: text("password_hash").notNull(),
    nama: text("nama").notNull(),
    jawatan: text("jawatan").notNull().default(""),
    peranan: peranan("peranan").notNull().default("Pegawai"),
    /** Skop PKG untuk PKG_Admin (slug pkg, cth. "sitiawan"); null untuk peranan lain. */
    pkgId: text("pkg_id"),
    aktif: boolean("aktif").notNull().default(true),
    /** Destinasi notifikasi peribadi Telegram; diisi melalui pautan ikatan sekali guna. */
    telegramChatId: text("telegram_chat_id"),
    telegramUsername: text("telegram_username"),
    telegramBoundAt: timestamp("telegram_bound_at", { withTimezone: true }),
    telegramBindTokenHash: text("telegram_bind_token_hash"),
    telegramBindTokenExpiresAt: timestamp("telegram_bind_token_expires_at", {
      withTimezone: true,
    }),
    mustChangePassword: boolean("must_change_password").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    usernameIdx: uniqueIndex("users_username_idx").on(t.username),
    aktifIdx: index("users_aktif_idx").on(t.aktif),
    telegramChatIdx: uniqueIndex("users_telegram_chat_id_idx").on(t.telegramChatId),
    telegramBindTokenIdx: uniqueIndex("users_telegram_bind_token_hash_idx").on(
      t.telegramBindTokenHash,
    ),
  }),
);

/* ==================== Modul Direktori (jadual induk sekolah dikongsi) ==================== */

/**
 * Kod jawatan Direktori. Nama enum lama dikekalkan supaya migrasi pangkalan data
 * tidak memutuskan rekod GPICT/DELIMa/GPM yang sedia ada.
 */
export const teacherRole = pgEnum("teacher_role", [
  "PGB",
  "PK_PENTADBIRAN",
  "PK_HEM",
  "PK_KOKURIKULUM",
  "PK_PETANG",
  "PK_PPKI",
  "GPICT",
  "DELIMA",
  "GPM",
  "TVPSS",
]);

/** Jadual induk sekolah — dikongsi oleh modul Direktori dan Laporan PSS. */
export const schools = pgTable(
  "schools",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    /** Zon PKG (cth. "PKG Sitiawan"). */
    zone: text("zone").notNull().default(""),
    /** Laman web rasmi sekolah (URL penuh; kosong jika tiada). */
    website: text("website").notNull().default(""),
    currentVersionId: uuid("current_version_id").references(
      (): AnyPgColumn => contactVersions.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    currentVersionIdx: index("schools_current_version_id_idx").on(t.currentVersionId),
  }),
);

export const contactVersions = pgTable(
  "contact_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolCode: text("school_code")
      .notNull()
      .references(() => schools.code, { onDelete: "cascade" }),
    schoolName: text("school_name").notNull(),
    zone: text("zone").notNull().default(""),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
    submitterName: text("submitter_name"),
    submitterPhone: text("submitter_phone"),
    source: text("source"),
    isHidden: boolean("is_hidden").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    schoolCodeIdx: index("contact_versions_school_code_idx").on(
      t.schoolCode,
      t.submittedAt.desc(),
    ),
  }),
);

export const contactRoles = pgTable(
  "contact_roles",
  {
    versionId: uuid("version_id")
      .notNull()
      .references(() => contactVersions.id, { onDelete: "cascade" }),
    role: teacherRole("role").notNull(),
    teacherName: text("teacher_name").notNull().default(""),
    /** Nombor paparan (format tempatan, cth. 0123456789). */
    phone: text("phone").notNull().default(""),
    /** Nombor mudah alih Malaysia dalam format 60XXXXXXXXX untuk pautan WhatsApp/filter. */
    phoneNormalized: text("phone_normalized").notNull().default(""),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.versionId, t.role] }),
  }),
);

/* ==================== Modul Laporan (DPD + PSS) ==================== */

export type UstpReportPhoto = { storagePath: string; publicUrl: string };

/** Laporan dalaman USTP — semua pengguna backend berkongsi akses. */
export const laporanUstp = pgTable("laporan_ustp", {
  id: uuid("id").defaultRandom().primaryKey(),
  pkgCode: text("pkg_code").notNull(),
  cluster: text("cluster").notNull(),
  programName: text("program_name").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  location: text("location").notNull(),
  organiser: text("organiser").notNull(),
  schoolCount: integer("school_count").notNull().default(0),
  teacherCount: integer("teacher_count").notNull().default(0),
  studentCount: integer("student_count").notNull().default(0),
  communityCount: integer("community_count").notNull().default(0),
  teras: jsonb("teras").$type<string[]>().notNull(),
  objectives: text("objectives").notNull(),
  equipmentUsed: text("equipment_used").notNull(),
  equipment: jsonb("equipment").$type<string[]>().notNull(),
  os29000Sen: integer("os29000_sen").notNull().default(0),
  os42000Sen: integer("os42000_sen").notNull().default(0),
  os21000Sen: integer("os21000_sen").notNull().default(0),
  otherAllocation: text("other_allocation").notNull().default(""),
  otherSen: integer("other_sen").notNull().default(0),
  reflection: text("reflection").notNull(),
  preparedBy: text("prepared_by").notNull(),
  photos: jsonb("photos").$type<UstpReportPhoto[]>().notNull(),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ startDateIdx: index("laporan_ustp_start_date_idx").on(t.startDate) }));

export type UstpReport = typeof laporanUstp.$inferSelect;

export type MinitCuraiItem = {
  perkara: string;
  keputusan: string;
  tindakan: string;
  pegawai: string;
};

/** Minit curai dalaman — rekod taklimat/mesyuarat selepas pegawai pulang. */
export const minitCurai = pgTable("minit_curai", {
  id: uuid("id").defaultRandom().primaryKey(),
  reporterName: text("reporter_name").notNull(),
  reporterTitle: text("reporter_title").notNull(),
  unitSektor: text("unit_sektor").notNull(),
  tajuk: text("tajuk").notNull(),
  anjuran: text("anjuran").notNull(),
  meetingDate: date("meeting_date").notNull(),
  meetingEndDate: date("meeting_end_date"),
  meetingTime: text("meeting_time").notNull(),
  tempat: text("tempat").notNull(),
  chairperson: text("chairperson").notNull(),
  rujukanFail: text("rujukan_fail").notNull().default(""),
  items: jsonb("items").$type<MinitCuraiItem[]>().notNull(),
  rumusan: text("rumusan").notNull(),
  lampiran: text("lampiran").notNull().default(""),
  targetDate: date("target_date"),
  disebarkanKepada: text("disebarkan_kepada").notNull(),
  tarikhCurai: date("tarikh_curai").notNull(),
  kaedah: jsonb("kaedah").$type<string[]>().notNull(),
  kaedahLain: text("kaedah_lain").notNull().default(""),
  preparedByName: text("prepared_by_name").notNull(),
  preparedByTitle: text("prepared_by_title").notNull(),
  preparedAt: date("prepared_at").notNull(),
  reviewedByName: text("reviewed_by_name").notNull().default(""),
  reviewedByTitle: text("reviewed_by_title").notNull().default(""),
  reviewedAt: date("reviewed_at"),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ meetingDateIdx: index("minit_curai_meeting_date_idx").on(t.meetingDate) }));

export type MinitCurai = typeof minitCurai.$inferSelect;

export const laporanStatus = pgEnum("laporan_status", ["BARU", "DISEMAK", "SELESAI"]);
export const laporanModul = pgEnum("laporan_modul", ["dpd", "pss"]);

/** Laporan DPD — program pendigitalan (terus melalui NEXa sejak 2027). */
export const laporanDpd = pgTable(
  "laporan_dpd",
  {
    id: serial("id").primaryKey(),
    tarikh: date("tarikh").notNull(),
    /** Kod sekolah rasmi (rujukan jadual schools); nullable untuk rekod lama. */
    schoolCode: text("school_code").references(() => schools.code, { onDelete: "restrict" }),
    /** Zon CoE / PKG sekolah semasa hantaran. */
    zon: text("zon").notNull().default(""),
    /** Kod & nama sekolah / organisasi penganjur. */
    organisasi: text("organisasi").notNull(),
    namaProgram: text("nama_program").notNull(),
    /** Kategori lokasi rasmi (ATAS TALIAN, KPM, JPN, PPD, SEKOLAH, LAIN-LAIN). */
    lokasiKategori: text("lokasi_kategori").notNull().default(""),
    lokasi: text("lokasi").notNull().default(""),
    jenisProgram: text("jenis_program").notNull().default(""),
    bilMurid: integer("bil_murid").notNull().default(0),
    bilGuru: integer("bil_guru").notNull().default(0),
    bilPentadbir: integer("bil_pentadbir").notNull().default(0),
    bilSwasta: integer("bil_swasta").notNull().default(0),
    /** Kod terstruktur untuk statistik tepat (cth. "TERAS 1", "1.3", "1.3.1"). */
    terasKod: text("teras_kod").notNull().default(""),
    strategiKod: text("strategi_kod").notNull().default(""),
    inisiatifKod: text("inisiatif_kod").notNull().default(""),
    teras: text("teras").notNull().default(""),
    strategi: text("strategi").notNull().default(""),
    inisiatif: text("inisiatif").notNull().default(""),
    /**
     * Snapshot nama & jawatan pelapor. GPICT/GPM/GP DELIMa ditarik daripada
     * Direktori Sekolah; "Lain-lain" ditaip sendiri oleh pelapor.
     */
    namaPelapor: text("nama_pelapor").notNull().default(""),
    jawatanPelapor: text("jawatan_pelapor").notNull().default("GPICT"),
    /** Identiti pelapor: GPICT | GPM | DELIMA | LAIN (lihat lib/laporan/pelapor.ts). */
    kategoriPelapor: text("kategori_pelapor").notNull().default("GPICT"),
    /** Dikekalkan untuk keserasian rekod lama — tidak dikutip lagi sejak 2027. */
    emailPelapor: text("email_pelapor").notNull().default(""),
    status: laporanStatus("status").notNull().default("BARU"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    tarikhIdx: index("laporan_dpd_tarikh_idx").on(t.tarikh),
    statusIdx: index("laporan_dpd_status_idx").on(t.status),
    schoolIdx: index("laporan_dpd_school_code_idx").on(t.schoolCode),
    terasKodIdx: index("laporan_dpd_teras_kod_idx").on(t.terasKod),
  }),
);

/** Laporan PSS — aktiviti Pusat Sumber Sekolah (terus melalui NEXa sejak 2027). */
export const laporanPss = pgTable(
  "laporan_pss",
  {
    id: serial("id").primaryKey(),
    schoolCode: text("school_code")
      .notNull()
      .references(() => schools.code, { onDelete: "restrict" }),
    /** Snapshot nama sekolah semasa hantaran. */
    schoolName: text("school_name").notNull(),
    /** Zon CoE / PKG sekolah semasa hantaran. */
    zon: text("zon").notNull().default(""),
    /** Dimensi rasmi PSS (PENGURUSAN / PROGRAM GALAKAN MEMBACA / LITERASI MAKLUMAT / TV PSS). */
    dimensi: text("dimensi").notNull().default(""),
    namaProgram: text("nama_program").notNull(),
    tarikhMula: date("tarikh_mula").notNull(),
    tarikhTamat: date("tarikh_tamat"),
    tempoh: text("tempoh").notNull().default(""),
    /**
     * Snapshot nama & jawatan pelapor. GPICT/GPM/GP DELIMa ditarik daripada
     * Direktori Sekolah; "Lain-lain" ditaip sendiri oleh pelapor.
     */
    pelapor: text("pelapor").notNull().default(""),
    jawatan: text("jawatan").notNull().default("GPM"),
    /** Identiti pelapor: GPICT | GPM | DELIMA | LAIN (lihat lib/laporan/pelapor.ts). */
    kategoriPelapor: text("kategori_pelapor").notNull().default("GPM"),
    bilGuru: integer("bil_guru").notNull().default(0),
    bilMurid: integer("bil_murid").notNull().default(0),
    objektif: text("objektif").notNull().default(""),
    ringkasan: text("ringkasan").notNull().default(""),
    impak: text("impak").notNull().default(""),
    status: laporanStatus("status").notNull().default("BARU"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    tarikhIdx: index("laporan_pss_tarikh_mula_idx").on(t.tarikhMula),
    schoolIdx: index("laporan_pss_school_code_idx").on(t.schoolCode),
    dimensiIdx: index("laporan_pss_dimensi_idx").on(t.dimensi),
  }),
);

/** Gambar laporan (dikongsi DPD + PSS) — fail sebenar di Google Drive. */
export const laporanPhotos = pgTable(
  "laporan_photos",
  {
    id: serial("id").primaryKey(),
    modul: laporanModul("modul").notNull(),
    laporanId: integer("laporan_id").notNull(),
    /** "drive/{fileId}" — rujukan padam melalui GAS. */
    storagePath: text("storage_path").notNull(),
    publicUrl: text("public_url").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    laporanIdx: index("laporan_photos_modul_laporan_idx").on(t.modul, t.laporanId),
  }),
);

/**
 * Laporan Akhbar — tinjauan penyelarasan peruntukan Langganan Akhbar (JPN Perak).
 * Satu baris per sekolah per tahun program. Lihat docs/superpowers/specs/2026-08-11-laporan-akhbar-design.md.
 */
export const laporanAkhbar = pgTable(
  "laporan_akhbar",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    year: integer("year").notNull().default(2026),
    schoolCode: text("school_code")
      .notNull()
      .references(() => schools.code, { onDelete: "restrict" }),
    kategoriSekolah: text("kategori_sekolah").notNull(),
    liputanPkb: text("liputan_pkb").notNull(),
    peruntukanDiterimaRm: doublePrecision("peruntukan_diterima_rm").notNull().default(0),
    perbelanjaanDigunakanRm: doublePrecision("perbelanjaan_digunakan_rm").notNull().default(0),
    bayaranTertunggakRm: doublePrecision("bayaran_tertunggak_rm").notNull().default(0),
    bakiPeruntukanRm: doublePrecision("baki_peruntukan_rm").notNull().default(0),
    dipulangkanJpnRm: doublePrecision("dipulangkan_jpn_rm").notNull().default(0),
    tambahanDipohonRm: doublePrecision("tambahan_dipohon_rm").notNull().default(0),
    terimaanTahun20242025Rm: doublePrecision("terimaan_tahun_2024_2025_rm")
      .notNull()
      .default(0),
    bakiPeruntukan20242025Rm: doublePrecision("baki_peruntukan_2024_2025_rm")
      .notNull()
      .default(0),
    bayaranTertunggakSelesai: text("bayaran_tertunggak_selesai").notNull(),
    bakiDipulangkan: text("baki_dipulangkan").notNull(),
    tiadaBakiKwk: text("tiada_baki_kwk").notNull(),
    mohonTambahan: text("mohon_tambahan").notNull(),
    dokumenLengkap: text("dokumen_lengkap").notNull(),
    statusSekolah: text("status_sekolah").notNull().default("Belum"),
    tarikhHantar: timestamp("tarikh_hantar", { withTimezone: true }),
    catatan: text("catatan").notNull().default(""),
    semakanLengkap: text("semakan_lengkap"),
    disahkan: text("disahkan"),
    perluPembetulan: text("perlu_pembetulan"),
    pegawaiPpd: text("pegawai_ppd").notNull().default(""),
    tarikhSemakan: date("tarikh_semakan"),
    catatanPpd: text("catatan_ppd").notNull().default(""),
    receiptToken: text("receipt_token").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    schoolYearUq: uniqueIndex("laporan_akhbar_school_year_uq").on(t.schoolCode, t.year),
    yearIdx: index("laporan_akhbar_year_idx").on(t.year),
    statusIdx: index("laporan_akhbar_status_idx").on(t.statusSekolah),
  }),
);

/**
 * Status tebus/guna baucar buku pelajar (snapshot CSV JPN).
 * Emel disimpan untuk identiti unik semasa import semula — jangan papar di halaman awam.
 */
export const tebusBukuPelajar = pgTable(
  "tebus_buku_pelajar",
  {
    id: serial("id").primaryKey(),
    schoolCode: text("school_code").notNull(),
    schoolName: text("school_name").notNull(),
    nama: text("nama").notNull(),
    email: text("email").notNull(),
    tingkatan: text("tingkatan").notNull(),
    sudahTebus: boolean("sudah_tebus").notNull(),
    sudahGuna: boolean("sudah_guna").notNull(),
    sourcedAt: date("sourced_at").notNull(),
    importedAt: timestamp("imported_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    emailUq: uniqueIndex("tebus_buku_pelajar_email_idx").on(t.email),
    schoolIdx: index("tebus_buku_pelajar_school_idx").on(t.schoolCode, t.nama),
  }),
);

/* ==================== Modul Kandungan (Sumber USTP + Bahan Sokongan) ==================== */

export const kandunganTopik = pgEnum("kandungan_topik", [
  "integrasi",
  "hebahan",
  "itm",
  "pembudayaan",
  "pemerkasaan",
  "bahan_sokongan",
]);

export const kandunganCardType = pgEnum("kandungan_card_type", [
  "pdf",
  "canva",
  "gdoc",
  "embed",
  "youtube",
  "image",
  "link",
]);

/**
 * Kad kandungan — denormalised mengikut bentuk Sheet asal (medan subtopik
 * berulang setiap baris). "Group edit" subtopik = satu UPDATE WHERE topik+subtopikKey.
 */
export const kandunganCards = pgTable(
  "kandungan_cards",
  {
    id: serial("id").primaryKey(),
    topik: kandunganTopik("topik").notNull(),
    subtopikKey: text("subtopik_key").notNull().default(""),
    subtopikTitle: text("subtopik_title").notNull().default(""),
    subtopikSort: integer("subtopik_sort").notNull().default(999),
    subtopikBlurb: text("subtopik_blurb").notNull().default(""),
    subtopikIcon: text("subtopik_icon").notNull().default(""),
    sort: integer("sort").notNull().default(0),
    title: text("title").notNull(),
    blurb: text("blurb").notNull().default(""),
    url: text("url").notNull(),
    type: kandunganCardType("type").notNull().default("pdf"),
    /** URL alternatif untuk pratonton (jika berbeza dari url penuh). */
    previewUrl: text("preview_url").notNull().default(""),
    aktif: boolean("aktif").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    topikIdx: index("kandungan_cards_topik_idx").on(t.topik, t.subtopikSort, t.sort),
  }),
);

/* ==================== CoE Resources (surat / pekeliling awam) ==================== */

export const resourcesCards = pgTable(
  "resources_cards",
  {
    id: serial("id").primaryKey(),
    kategori: text("kategori").notNull(),
    title: text("title").notNull(),
    url: text("url").notNull(),
    /** Bulan surat (YYYY-MM), berasingan daripada tarikh muat naik. */
    letterMonth: text("letter_month"),
    sort: integer("sort").notNull().default(0),
    aktif: boolean("aktif").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    kategoriIdx: index("resources_cards_kategori_idx").on(t.kategori, t.sort),
  }),
);

/* ==================== CoE Media (video / gambar awam) ==================== */

export const mediaCards = pgTable(
  "media_cards",
  {
    id: serial("id").primaryKey(),
    kategori: text("kategori").notNull(),
    title: text("title").notNull(),
    url: text("url").notNull(),
    /** Bulan bahan (YYYY-MM), berasingan daripada tarikh muat naik. */
    letterMonth: text("letter_month"),
    sort: integer("sort").notNull().default(0),
    aktif: boolean("aktif").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    kategoriIdx: index("media_cards_kategori_idx").on(t.kategori, t.sort),
  }),
);

/* ==================== Modul Analisis USTP ==================== */

export const analisisModul = pgEnum("analisis_modul", [
  "delima",
  "dcs",
  "ains",
  "pensijilan",
  "optik",
]);

/** Metrik/konfigurasi KV per modul (cth. kpi_guru, tov, capai, intro). */
export const analisisMetrics = pgTable(
  "analisis_metrics",
  {
    id: serial("id").primaryKey(),
    modul: analisisModul("modul").notNull(),
    key: text("key").notNull(),
    value: text("value").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    modulKeyIdx: uniqueIndex("analisis_metrics_modul_key_idx").on(t.modul, t.key),
  }),
);

/** Siri bulanan (DELIMa guru/murid %; boleh dipakai modul lain kelak). */
export const analisisMonthly = pgTable(
  "analisis_monthly",
  {
    id: serial("id").primaryKey(),
    modul: analisisModul("modul").notNull(),
    monthLabel: text("month_label").notNull(),
    chartLabel: text("chart_label").notNull().default(""),
    guruPct: doublePrecision("guru_pct"),
    muridPct: doublePrecision("murid_pct"),
    includeChart: boolean("include_chart").notNull().default(true),
    sort: integer("sort").notNull().default(0),
  },
  (t) => ({
    modulIdx: index("analisis_monthly_modul_idx").on(t.modul, t.sort),
  }),
);

/** Baris pecahan kategori (cth. Pensijilan: kind="lokasi"|"sekolah"). */
export const analisisBreakdown = pgTable(
  "analisis_breakdown",
  {
    id: serial("id").primaryKey(),
    modul: analisisModul("modul").notNull(),
    kind: text("kind").notNull(),
    label: text("label").notNull(),
    value: doublePrecision("value").notNull().default(0),
    sort: integer("sort").notNull().default(0),
  },
  (t) => ({
    modulKindIdx: index("analisis_breakdown_modul_kind_idx").on(t.modul, t.kind, t.sort),
  }),
);

/**
 * Snapshot DCS daripada dcs.moe.edu.my (import manual, `npm run db:import-dcs`).
 * `data` = DcsSnapshot (lib/analisis/dcs-types.ts). Satu baris setiap tarikh bacaan.
 */
export const analisisDcsSnapshots = pgTable(
  "analisis_dcs_snapshots",
  {
    id: serial("id").primaryKey(),
    tahun: integer("tahun").notNull(),
    capturedOn: date("captured_on").notNull(),
    data: jsonb("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    capturedIdx: uniqueIndex("analisis_dcs_snapshots_captured_idx").on(t.capturedOn),
  }),
);

/**
 * Snapshot ESN (Etika Siber Nasional) daripada esn.moe.edu.my (import manual,
 * `npm run db:import-esn`). `data` = EsnSnapshot (lib/analisis/esn-types.ts).
 * Satu baris setiap tarikh bacaan.
 */
export const analisisEsnSnapshots = pgTable(
  "analisis_esn_snapshots",
  {
    id: serial("id").primaryKey(),
    tahun: integer("tahun").notNull(),
    capturedOn: date("captured_on").notNull(),
    data: jsonb("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    capturedIdx: uniqueIndex("analisis_esn_snapshots_captured_idx").on(t.capturedOn),
  }),
);

/**
 * Snapshot bulanan DELIMa daripada sumber langsung (DELIMa Perak). Satu baris
 * setiap tempoh data sumber (`period` = "YYYY-MM" hujung tempoh); cron harian
 * mengemas kini baris tempoh semasa, tempoh baharu jadi baris baharu.
 */
export const analisisDelimaSnapshots = pgTable(
  "analisis_delima_snapshots",
  {
    id: serial("id").primaryKey(),
    period: text("period").notNull(),
    tempoh: text("tempoh").notNull().default(""),
    daerah: text("daerah").notNull().default(""),
    sumberUrl: text("sumber_url").notNull().default(""),
    capturedOn: date("captured_on").notNull(),
    guruAktif: integer("guru_aktif").notNull(),
    guruJumlah: integer("guru_jumlah").notNull(),
    guruPct: doublePrecision("guru_pct").notNull(),
    muridAktif: integer("murid_aktif").notNull(),
    muridJumlah: integer("murid_jumlah").notNull(),
    muridPct: doublePrecision("murid_pct").notNull(),
    /** Kad "Aktif Murid" (berbanding sasaran) — null jika sumber tak menyediakannya. */
    kadAktif: integer("kad_aktif"),
    kadJumlah: integer("kad_jumlah"),
    kadPct: doublePrecision("kad_pct"),
    kadSasaran: doublePrecision("kad_sasaran"),
    bilSekolah: integer("bil_sekolah"),
    /** Bilangan sekolah yang capai sasaran kad "Aktif Murid" (null jika belum dikira). */
    bilCapai: integer("bil_capai"),
    /** DELIMa 3.0 (CSV Google Sheet DELIMa Perak) — null bagi snapshot sebelum 3.0 direkod. */
    guru30Aktif: integer("guru30_aktif"),
    guru30Jumlah: integer("guru30_jumlah"),
    guru30Pct: doublePrecision("guru30_pct"),
    murid30Aktif: integer("murid30_aktif"),
    murid30Jumlah: integer("murid30_jumlah"),
    murid30Pct: doublePrecision("murid30_pct"),
    /** Guru gabungan 2.0 + 3.0 (dibandingkan dengan sasaran KPI). Murid gabungan = kad* di atas. */
    guruGabAktif: integer("guru_gab_aktif"),
    guruGabJumlah: integer("guru_gab_jumlah"),
    guruGabPct: doublePrecision("guru_gab_pct"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    periodIdx: uniqueIndex("analisis_delima_snapshots_period_idx").on(t.period),
  }),
);

/** Baris sekolah dalam satu snapshot DELIMa. */
export const analisisDelimaSchools = pgTable(
  "analisis_delima_schools",
  {
    id: serial("id").primaryKey(),
    snapshotId: integer("snapshot_id")
      .notNull()
      .references(() => analisisDelimaSnapshots.id, { onDelete: "cascade" }),
    kod: text("kod").notNull(),
    nama: text("nama").notNull(),
    guruAktif: integer("guru_aktif"),
    guruJumlah: integer("guru_jumlah"),
    guruPct: doublePrecision("guru_pct"),
    guruTahap: text("guru_tahap"),
    muridAktif: integer("murid_aktif"),
    muridJumlah: integer("murid_jumlah"),
    muridPct: doublePrecision("murid_pct"),
    muridTahap: text("murid_tahap"),
    guru30Aktif: integer("guru30_aktif"),
    guru30Jumlah: integer("guru30_jumlah"),
    guru30Pct: doublePrecision("guru30_pct"),
    murid30Aktif: integer("murid30_aktif"),
    murid30Jumlah: integer("murid30_jumlah"),
    murid30Pct: doublePrecision("murid30_pct"),
  },
  (t) => ({
    snapshotKodIdx: uniqueIndex("analisis_delima_schools_snapshot_kod_idx").on(t.snapshotId, t.kod),
  }),
);

/**
 * Guru yang belum log masuk DELIMa (daerah semasa) — hanya kod sekolah + nama untuk dipaparkan
 * kepada sekolah. E-mel dan butiran lain sengaja TIDAK disimpan. Setiap muat naik menggantikan
 * keseluruhan senarai; `listedOn` = tarikh data fail sumber.
 */
export const analisisDelimaBelumLogin = pgTable(
  "analisis_delima_belum_login",
  {
    id: serial("id").primaryKey(),
    kod: text("kod").notNull(),
    nama: text("nama").notNull(),
    listedOn: date("listed_on").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    kodIdx: index("analisis_delima_belum_login_kod_idx").on(t.kod),
  }),
);

/** Snapshot muat naik AI Tools — setiap fail jadi satu titik carta + arkib. */
export const analisisOptikSnapshots = pgTable(
  "analisis_optik_snapshots",
  {
    id: serial("id").primaryKey(),
    capturedOn: date("captured_on").notNull(),
    chartLabel: text("chart_label").notNull(),
    sourceFilename: text("source_filename").notNull().default(""),
    sourceFormat: text("source_format").notNull().default("school_table"),
    rawCsv: text("raw_csv").notNull().default(""),
    selesaiPct: doublePrecision("selesai_pct").notNull(),
    selesaiBil: integer("selesai_bil").notNull(),
    totalBil: integer("total_bil").notNull(),
    belumPct: doublePrecision("belum_pct").notNull(),
    belumBil: integer("belum_bil").notNull(),
    sekolahSelesai: integer("sekolah_selesai").notNull(),
    sekolahBelum: integer("sekolah_belum").notNull(),
    sekolahCount: integer("sekolah_count").notNull(),
    /** Guru yang belum log masuk DELIMa (sebahagian daripada belumBil). */
    guruBelumLogin: integer("guru_belum_login").notNull().default(0),
    /** Murid yang pernah guna AI Tools / jumlah murid (anggaran rujukan DELIMa d3). 0 jika sumber tiada. */
    muridAi: integer("murid_ai").notNull().default(0),
    muridJumlah: integer("murid_jumlah").notNull().default(0),
    muridPct: doublePrecision("murid_pct").notNull().default(0),
    isCurrent: boolean("is_current").notNull().default(false),
    includeChart: boolean("include_chart").notNull().default(true),
    uploadedByUserId: integer("uploaded_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    capturedIdx: index("analisis_optik_snapshots_captured_idx").on(t.capturedOn, t.id),
  }),
);

/** Baris sekolah dalam satu snapshot AI Tools. */
export const analisisOptikSchools = pgTable(
  "analisis_optik_schools",
  {
    id: serial("id").primaryKey(),
    snapshotId: integer("snapshot_id")
      .notNull()
      .references(() => analisisOptikSnapshots.id, { onDelete: "cascade" }),
    schoolCode: text("school_code").notNull(),
    schoolName: text("school_name").notNull(),
    selesaiBil: integer("selesai_bil").notNull(),
    totalBil: integer("total_bil").notNull(),
    pctAi: doublePrecision("pct_ai").notNull(),
    plcStatus: text("plc_status").notNull(),
    guruBelumLogin: integer("guru_belum_login").notNull().default(0),
    muridAi: integer("murid_ai").notNull().default(0),
    muridJumlah: integer("murid_jumlah").notNull().default(0),
    sort: integer("sort").notNull().default(0),
  },
  (t) => ({
    snapshotIdx: index("analisis_optik_schools_snapshot_idx").on(t.snapshotId, t.sort),
    snapshotCodeIdx: uniqueIndex("analisis_optik_schools_snapshot_code_idx").on(
      t.snapshotId,
      t.schoolCode,
    ),
  }),
);

/** Baris guru dalam satu snapshot AI Tools (daripada CSV senarai guru). */
export const analisisOptikTeachers = pgTable(
  "analisis_optik_teachers",
  {
    id: serial("id").primaryKey(),
    snapshotId: integer("snapshot_id")
      .notNull()
      .references(() => analisisOptikSnapshots.id, { onDelete: "cascade" }),
    schoolCode: text("school_code").notNull(),
    name: text("name").notNull(),
    email: text("email").notNull().default(""),
    /** "Selesai" | "Belum" | "Belum log masuk". */
    plcStatus: text("plc_status").notNull(),
    /** Jumlah hari aktif guna AI Tools (1 Jan → tarikh snapshot); null jika tidak diketahui. */
    hariAktif: integer("hari_aktif"),
    sort: integer("sort").notNull().default(0),
  },
  (t) => ({
    snapshotSchoolIdx: index("analisis_optik_teachers_snapshot_school_idx").on(
      t.snapshotId,
      t.schoolCode,
      t.sort,
    ),
  }),
);

/* ==================== Maklumat Asas ==================== */

/** Pegawai USTP/PPD — dipapar di halaman Maklumat Asas. */
export const pegawai = pgTable("pegawai", {
  id: serial("id").primaryKey(),
  nama: text("nama").notNull(),
  jawatan: text("jawatan").notNull().default(""),
  telefon: text("telefon").notNull().default(""),
  /** URL foto — aset public/ atau pautan luaran. */
  photoUrl: text("photo_url").notNull().default(""),
  detailUrl: text("detail_url").notNull().default(""),
  sort: integer("sort").notNull().default(0),
  aktif: boolean("aktif").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Tetapan aplikasi KV (kalendar_embed_url, carta_organisasi_url, info_pkg_url, …). */
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Jejak audit tindakan admin direktori (restore, tukar nama, dll.). */
export const adminActions = pgTable("admin_actions", {
  id: uuid("id").defaultRandom().primaryKey(),
  action: text("action").notNull(),
  schoolCode: text("school_code").references(() => schools.code, { onDelete: "set null" }),
  versionId: uuid("version_id").references(() => contactVersions.id, { onDelete: "set null" }),
  actorUserId: integer("actor_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ==================== Modul Tempahan PKG (multi-tenant) ==================== */

export const bookingSlot = pgEnum("booking_slot", ["am", "pm", "full_day"]);
export const bookingStatus = pgEnum("booking_status", [
  "pending",
  "approved",
  "rejected",
  "cancelled",
]);

/**
 * PKG (tenant). Log masuk pentadbir kini melalui Auth.js
 * (users.pkgId untuk PKG_Admin) — tiada lagi admin_password_hash per PKG.
 */
export const pkgs = pgTable("pkgs", {
  /** slug, cth. "sitiawan", "pantai-remis" */
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  whatsappAdminPhone: text("whatsapp_admin_phone"),
  equipmentManagerName: text("equipment_manager_name"),
  equipmentManagerPosition: text("equipment_manager_position"),
  equipmentManagerPhone: text("equipment_manager_phone"),
  /** Seorang pegawai yang menerima notifikasi Telegram Bilik + Peralatan PKG ini. */
  telegramResponsibleUserId: integer("telegram_responsible_user_id").references(
    () => users.id,
    { onDelete: "set null" },
  ),
  logoSrc: text("logo_src"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Destinasi Telegram bagi modul (bukan akaun log masuk).
 * id: `pkg:<slug>` atau `khidmat`.
 */
export const telegramDestinations = pgTable(
  "telegram_destinations",
  {
    id: text("id").primaryKey(),
    chatId: text("telegram_chat_id"),
    username: text("telegram_username"),
    boundAt: timestamp("telegram_bound_at", { withTimezone: true }),
    bindTokenHash: text("telegram_bind_token_hash"),
    bindTokenExpiresAt: timestamp("telegram_bind_token_expires_at", {
      withTimezone: true,
    }),
  },
  (t) => ({
    bindTokenIdx: uniqueIndex("telegram_destinations_bind_token_hash_idx").on(
      t.bindTokenHash,
    ),
  }),
);

/**
 * Telegram yang boleh log masuk ke portal sebagai staf ini (butang Mini App NexaBot, /tg).
 * Hanya diisi apabila staf itu sendiri membuktikan Telegram tersebut miliknya: pautan ikatan
 * peribadi (/admin/telegram), atau log masuk dengan ID + kata laluan di dalam Mini App dari
 * Telegram yang sudah tersimpan pada akaunnya. BUKAN daripada ikatan destinasi PKG/Khidmat
 * (`attachTelegramIdentityToDestinationUser` meneka pemilik — tidak cukup untuk log masuk).
 * Log masuk juga memerlukan `users.telegram_chat_id` yang sama (putus sambungan = tamat).
 */
export const telegramLogins = pgTable(
  "telegram_logins",
  {
    userId: integer("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    telegramUserId: text("telegram_user_id").notNull(),
    linkedAt: timestamp("linked_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    telegramUserIdx: uniqueIndex("telegram_logins_telegram_user_id_idx").on(t.telegramUserId),
  }),
);

/**
 * Rekod log masuk staf — satu baris setiap peranti/pelayar. `id` dibawa dalam JWT (`sesiId`) dan
 * disemak oleh lib/auth.ts, supaya satu peranti boleh dilog keluar dari jauh (`/admin/sesi`).
 * IP + pelayar = data peribadi: baris dipadam 90 hari selepas aktiviti terakhir.
 */
export const stafSesi = pgTable(
  "staf_sesi",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** KATA_LALUAN | TELEGRAM */
    cara: text("cara").notNull().default("KATA_LALUAN"),
    userAgent: text("user_agent").notNull().default(""),
    ip: text("ip").notNull().default(""),
    logMasukPada: timestamp("log_masuk_pada", { withTimezone: true }).defaultNow().notNull(),
    /** Dikemas kini paling kerap sekali setiap 10 minit (lib/sesi/sesi.ts). */
    aktifTerakhir: timestamp("aktif_terakhir", { withTimezone: true }).defaultNow().notNull(),
    /** null = belum ditamatkan. */
    tamatPada: timestamp("tamat_pada", { withTimezone: true }),
    /** LOG_KELUAR | DITAMATKAN | TUKAR_KATA_LALUAN */
    sebabTamat: text("sebab_tamat").notNull().default(""),
  },
  (t) => ({
    userIdx: index("staf_sesi_user_idx").on(t.userId, t.aktifTerakhir),
  }),
);

/** Draf muat naik CoE Resources / album CoE Media melalui NexaBot. */
export const telegramResourceDrafts = pgTable(
  "telegram_resource_drafts",
  {
    id: serial("id").primaryKey(),
    chatId: text("chat_id").notNull(),
    telegramUserId: text("telegram_user_id").notNull(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fileId: text("file_id"),
    fileName: text("file_name"),
    mimeType: text("mime_type"),
    fileSize: integer("file_size"),
    step: text("step").notNull(),
    kategori: text("kategori"),
    letterMonth: text("letter_month"),
    promptMessageId: integer("prompt_message_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => ({
    chatUserIdx: uniqueIndex("telegram_resource_drafts_chat_user_idx").on(
      t.chatId,
      t.telegramUserId,
    ),
  }),
);

export const rooms = pgTable(
  "rooms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pkgId: text("pkg_id")
      .notNull()
      .references(() => pkgs.id, { onDelete: "cascade" }),
    /** unik dalam satu PKG */
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    shortName: text("short_name").notNull(),
    category: text("category").notNull().default(""),
    /** Kapasiti bilik (bilangan orang). Paparan awam: "10 pax". */
    capacity: integer("capacity"),
    imageSrc: text("image_src"),
    amenities: jsonb("amenities").$type<string[]>().notNull().default([]),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    pkgSlugIdx: uniqueIndex("rooms_pkg_slug_idx").on(t.pkgId, t.slug),
    pkgActiveIdx: index("rooms_pkg_active_idx").on(t.pkgId, t.active, t.sortOrder),
  }),
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pkgId: text("pkg_id")
      .notNull()
      .references(() => pkgs.id, { onDelete: "cascade" }),
    /** merujuk rooms.slug dalam PKG yang sama */
    roomSlug: text("room_slug").notNull(),
    /** Mengikat baris tempahan lintas hari sebagai satu aktiviti/QR Autosijil. */
    groupId: uuid("group_id"),
    date: date("date").notNull(),
    slot: bookingSlot("slot").notNull(),
    name: text("name").notNull(),
    schoolOrUnit: text("school_or_unit").notNull(),
    purpose: text("purpose").notNull(),
    contact: text("contact").notNull(),
    contactNormalized: text("contact_normalized").notNull().default(""),
    status: bookingStatus("status").notNull().default("pending"),
    approvalTokenHash: text("approval_token_hash"),
    /** token QR pendaftaran kehadiran awam (legacy — rekod lama sahaja) */
    attendanceToken: text("attendance_token"),
    /** token urus senarai kehadiran (legacy — rekod lama sahaja) */
    attendanceManageToken: text("attendance_manage_token"),
    /** Adakah program ini perlu sijil di Autosijil */
    requiresCertificate: boolean("requires_certificate").notNull().default(false),
    /** Token awam untuk halaman cetak poster kehadiran */
    cetakToken: text("cetak_token"),
    autosijilEventId: text("autosijil_event_id"),
    autosijilEventSlug: text("autosijil_event_slug"),
    autosijilPublicUrl: text("autosijil_public_url"),
    autosijilAdminUrl: text("autosijil_admin_url"),
    /** pending | synced | failed | cancelled */
    autosijilSyncStatus: text("autosijil_sync_status"),
    autosijilSyncError: text("autosijil_sync_error"),
    autosijilSyncedAt: timestamp("autosijil_synced_at", { withTimezone: true }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    rejectedAt: timestamp("rejected_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    activeLookupIdx: index("bookings_active_lookup_idx").on(
      t.pkgId,
      t.date,
      t.roomSlug,
      t.slot,
      t.status,
    ),
    contactLookupIdx: index("bookings_contact_lookup_idx").on(
      t.pkgId,
      t.contactNormalized,
      t.status,
    ),
    groupIdx: index("bookings_group_idx").on(t.pkgId, t.groupId, t.date),
    attendanceTokenIdx: index("bookings_attendance_token_idx").on(t.attendanceToken),
    manageTokenIdx: index("bookings_manage_token_idx").on(t.attendanceManageToken),
    cetakTokenIdx: index("bookings_cetak_token_idx").on(t.cetakToken),
    autosijilEventIdx: index("bookings_autosijil_event_id_idx").on(t.autosijilEventId),
  }),
);

export const attendees = pgTable(
  "attendees",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pkgId: text("pkg_id")
      .notNull()
      .references(() => pkgs.id, { onDelete: "cascade" }),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    contact: text("contact").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    bookingIdx: index("attendees_booking_idx").on(t.pkgId, t.bookingId, t.createdAt),
  }),
);

/* ==================== Peminjaman Peralatan Maker Lab ==================== */

export const equipmentUnitStatus = pgEnum("equipment_unit_status", [
  "available",
  "reserved",
  "borrowed",
  "maintenance",
  "retired",
  "lost",
]);

export const equipmentLoanStatus = pgEnum("equipment_loan_status", [
  "pending",
  "approved",
  "rejected",
  "cancelled",
  "handed_over",
  "returned",
]);

export const equipmentSignatureRole = pgEnum("equipment_signature_role", [
  "borrower",
  "approver",
  "returner",
  "receiver",
]);

export const equipmentDocumentStage = pgEnum("equipment_document_stage", [
  "handover",
  "final",
]);

export const equipmentDocumentStatus = pgEnum("equipment_document_status", [
  "generating",
  "ready",
  "failed",
]);

export type EquipmentSignatureStroke = Array<{
  x: number;
  y: number;
}>;

/** Kategori umum yang dipilih pemohon, contohnya Komputer riba. */
export const equipmentCategories = pgTable(
  "equipment_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    searchAliases: jsonb("search_aliases").$type<string[]>().notNull().default([]),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    codeIdx: uniqueIndex("equipment_categories_code_idx").on(t.code),
    activeIdx: index("equipment_categories_active_idx").on(
      t.active,
      t.sortOrder,
      t.name,
    ),
  }),
);

/** Jenis/model peralatan yang dikongsi oleh semua PKG. */
export const equipmentTypes = pgTable(
  "equipment_types",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => equipmentCategories.id, { onDelete: "restrict" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    model: text("model").notNull().default(""),
    description: text("description").notNull().default(""),
    /** Spesifikasi teknikal yang dipaparkan sebagai senarai. */
    specifications: jsonb("specifications").$type<string[]>().notNull().default([]),
    /** Alias carian tersembunyi, termasuk istilah Inggeris. */
    searchAliases: jsonb("search_aliases").$type<string[]>().notNull().default([]),
    /** Komponen yang membentuk satu set, jika berkenaan. */
    components: jsonb("components").$type<string[]>().notNull().default([]),
    unitPriceCents: integer("unit_price_cents"),
    receivedDate: date("received_date"),
    receiptDocumentUrl: text("receipt_document_url"),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    codeIdx: uniqueIndex("equipment_types_code_idx").on(t.code),
    categoryIdx: index("equipment_types_category_idx").on(
      t.categoryId,
      t.active,
      t.sortOrder,
    ),
    activeIdx: index("equipment_types_active_idx").on(t.active, t.sortOrder, t.name),
  }),
);

/** Satu baris mewakili satu unit/set fizikal sebenar. */
export const equipmentUnits = pgTable(
  "equipment_units",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    equipmentTypeId: uuid("equipment_type_id")
      .notNull()
      .references(() => equipmentTypes.id, { onDelete: "restrict" }),
    pkgId: text("pkg_id")
      .notNull()
      .references(() => pkgs.id, { onDelete: "restrict" }),
    serialNo: text("serial_no").notNull(),
    /** Belum wajib sehingga nombor aset kerajaan diterima. */
    governmentAssetNo: text("government_asset_no"),
    /** Tarikh tepat diutamakan; tahun digunakan apabila maklumat terhad. */
    acquisitionDate: date("acquisition_date"),
    acquisitionYear: integer("acquisition_year"),
    status: equipmentUnitStatus("status").notNull().default("available"),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    typeSerialIdx: uniqueIndex("equipment_units_type_serial_idx").on(
      t.equipmentTypeId,
      t.serialNo,
    ),
    governmentAssetIdx: uniqueIndex("equipment_units_government_asset_idx").on(
      t.governmentAssetNo,
    ),
    pkgStatusIdx: index("equipment_units_pkg_status_idx").on(
      t.pkgId,
      t.status,
      t.equipmentTypeId,
    ),
  }),
);

/** Satu rekod bagi setiap urusan pindahan, termasuk maklumat KEW.PA-17 yang dibekukan. */
export const equipmentTransferBatches = pgTable(
  "equipment_transfer_batches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceNo: text("reference_no").notNull(),
    fromPkgId: text("from_pkg_id")
      .notNull()
      .references(() => pkgs.id, { onDelete: "restrict" }),
    toPkgId: text("to_pkg_id")
      .notNull()
      .references(() => pkgs.id, { onDelete: "restrict" }),
    applicantName: text("applicant_name").notNull(),
    applicantPosition: text("applicant_position").notNull().default(""),
    approverName: text("approver_name").notNull(),
    approverPosition: text("approver_position").notNull().default(""),
    senderName: text("sender_name").notNull(),
    senderPosition: text("sender_position").notNull().default(""),
    receiverName: text("receiver_name").notNull(),
    receiverPosition: text("receiver_position").notNull().default(""),
    notes: text("notes").notNull().default(""),
    movedByUserId: integer("moved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    movedAt: timestamp("moved_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    referenceIdx: uniqueIndex("equipment_transfer_batches_reference_idx").on(
      t.referenceNo,
    ),
    fromToMovedIdx: index("equipment_transfer_batches_from_to_moved_idx").on(
      t.fromPkgId,
      t.toPkgId,
      t.movedAt,
    ),
  }),
);

/** Jejak audit apabila unit fizikal dipindahkan antara PKG. */
export const equipmentUnitTransfers = pgTable(
  "equipment_unit_transfers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    transferBatchId: uuid("transfer_batch_id").references(
      () => equipmentTransferBatches.id,
      { onDelete: "set null" },
    ),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => equipmentUnits.id, { onDelete: "restrict" }),
    fromPkgId: text("from_pkg_id")
      .notNull()
      .references(() => pkgs.id, { onDelete: "restrict" }),
    toPkgId: text("to_pkg_id")
      .notNull()
      .references(() => pkgs.id, { onDelete: "restrict" }),
    movedByUserId: integer("moved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    notes: text("notes").notNull().default(""),
    movedAt: timestamp("moved_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    unitHistoryIdx: index("equipment_unit_transfers_unit_history_idx").on(
      t.unitId,
      t.movedAt,
    ),
    pkgHistoryIdx: index("equipment_unit_transfers_pkg_history_idx").on(
      t.fromPkgId,
      t.toPkgId,
      t.movedAt,
    ),
  }),
);

export const equipmentLoanRequests = pgTable(
  "equipment_loan_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceNo: text("reference_no").notNull(),
    pkgId: text("pkg_id")
      .notNull()
      .references(() => pkgs.id, { onDelete: "restrict" }),
    applicantType: text("applicant_type").notNull(),
    schoolCode: text("school_code").references(() => schools.code, {
      onDelete: "set null",
    }),
    orgName: text("org_name").notNull(),
    applicantName: text("applicant_name").notNull(),
    position: text("position").notNull().default(""),
    contact: text("contact").notNull(),
    contactNormalized: text("contact_normalized").notNull(),
    applicantMykadEncrypted: text("applicant_mykad_encrypted"),
    applicantMykadLast4: text("applicant_mykad_last4"),
    declarationVersion: text("declaration_version"),
    declarationText: text("declaration_text"),
    declarationAcceptedAt: timestamp("declaration_accepted_at", {
      withTimezone: true,
    }),
    purpose: text("purpose").notNull(),
    usageLocation: text("usage_location").notNull(),
    borrowDate: date("borrow_date").notNull(),
    expectedReturnDate: date("expected_return_date").notNull(),
    status: equipmentLoanStatus("status").notNull().default("pending"),
    decisionNote: text("decision_note").notNull().default(""),
    approvedByUserId: integer("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    /** Pegawai peralatan PKG yang meluluskan pinjaman, dibekukan semasa kelulusan. */
    approverName: text("approver_name").notNull().default(""),
    approverPosition: text("approver_position").notNull().default(""),
    rejectedAt: timestamp("rejected_at", { withTimezone: true }),
    handedOverAt: timestamp("handed_over_at", { withTimezone: true }),
    /** Pegawai PKG yang mengeluarkan aset, dibekukan semasa serahan. */
    issuerName: text("issuer_name").notNull().default(""),
    issuerPosition: text("issuer_position").notNull().default(""),
    returnedAt: timestamp("returned_at", { withTimezone: true }),
    /** Pegawai peralatan PKG yang menerima pemulangan, dibekukan semasa pemulangan. */
    receiverName: text("receiver_name").notNull().default(""),
    receiverPosition: text("receiver_position").notNull().default(""),
    returnNote: text("return_note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    referenceIdx: uniqueIndex("equipment_loan_requests_reference_idx").on(t.referenceNo),
    pkgStatusIdx: index("equipment_loan_requests_pkg_status_idx").on(
      t.pkgId,
      t.status,
      t.createdAt,
    ),
    contactIdx: index("equipment_loan_requests_contact_idx").on(
      t.contactNormalized,
      t.createdAt,
    ),
  }),
);

export const equipmentLoanItems = pgTable(
  "equipment_loan_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => equipmentLoanRequests.id, { onDelete: "cascade" }),
    equipmentTypeId: uuid("equipment_type_id")
      .notNull()
      .references(() => equipmentTypes.id, { onDelete: "restrict" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => equipmentCategories.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull(),
  },
  (t) => ({
    requestCategoryIdx: uniqueIndex("equipment_loan_items_request_category_idx").on(
      t.requestId,
      t.categoryId,
    ),
  }),
);

/** Unit sebenar yang diperuntukkan semasa kelulusan. */
export const equipmentLoanAllocations = pgTable(
  "equipment_loan_allocations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requestItemId: uuid("request_item_id")
      .notNull()
      .references(() => equipmentLoanItems.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => equipmentUnits.id, { onDelete: "restrict" }),
    allocatedByUserId: integer("allocated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    allocatedAt: timestamp("allocated_at", { withTimezone: true }).defaultNow().notNull(),
    releasedAt: timestamp("released_at", { withTimezone: true }),
  },
  (t) => ({
    requestUnitIdx: uniqueIndex("equipment_loan_allocations_request_unit_idx").on(
      t.requestItemId,
      t.unitId,
    ),
    unitHistoryIdx: index("equipment_loan_allocations_unit_history_idx").on(
      t.unitId,
      t.allocatedAt,
    ),
  }),
);

/** Jejak audit untuk permohonan, kelulusan, serahan, tandatangan dan pemulangan. */
export const equipmentLoanEvents = pgTable(
  "equipment_loan_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => equipmentLoanRequests.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    actorUserId: integer("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    requestIdx: index("equipment_loan_events_request_idx").on(
      t.requestId,
      t.createdAt,
    ),
  }),
);

/**
 * Tandatangan disimpan sebagai koordinat ternormal (0..1), bukan imej.
 * Satu peranan hanya boleh menandatangani sekali bagi setiap permohonan.
 */
export const equipmentLoanSignatures = pgTable(
  "equipment_loan_signatures",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => equipmentLoanRequests.id, { onDelete: "cascade" }),
    role: equipmentSignatureRole("role").notNull(),
    signerName: text("signer_name").notNull(),
    signerPosition: text("signer_position").notNull().default(""),
    strokes: jsonb("strokes")
      .$type<EquipmentSignatureStroke[]>()
      .notNull()
      .default([]),
    strokeSha256: text("stroke_sha256").notNull(),
    capturedByUserId: integer("captured_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    auditContext: jsonb("audit_context")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    signedAt: timestamp("signed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    requestRoleIdx: uniqueIndex("equipment_loan_signatures_request_role_idx").on(
      t.requestId,
      t.role,
    ),
    requestSignedIdx: index("equipment_loan_signatures_request_signed_idx").on(
      t.requestId,
      t.signedAt,
    ),
  }),
);

/** Versi PDF KEW.PA-9 selepas serahan dan selepas pemulangan. */
export const equipmentLoanDocuments = pgTable(
  "equipment_loan_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => equipmentLoanRequests.id, { onDelete: "cascade" }),
    stage: equipmentDocumentStage("stage").notNull(),
    status: equipmentDocumentStatus("status").notNull().default("generating"),
    fileName: text("file_name").notNull(),
    storagePath: text("storage_path"),
    publicUrl: text("public_url"),
    sha256: text("sha256"),
    errorMessage: text("error_message").notNull().default(""),
    generatedByUserId: integer("generated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    generatedAt: timestamp("generated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    requestStageIdx: uniqueIndex("equipment_loan_documents_request_stage_idx").on(
      t.requestId,
      t.stage,
    ),
    requestStatusIdx: index("equipment_loan_documents_request_status_idx").on(
      t.requestId,
      t.status,
    ),
  }),
);

/* ==================== Modul Khidmat Bantu ==================== */

export type KhidmatSuratPermohonan = {
  storagePath: string;
  fileName: string;
  originalName: string;
};

export type KhidmatProgramDetails = {
  tarikhCadangan: string;
  masaCadangan: string;
  lokasi: string;
  suratPermohonan: KhidmatSuratPermohonan;
  /** Tajuk program — untuk paparan admin & integrasi takwim akan datang */
  tajuk?: string;
  bilPeserta?: string;
  catatan?: string;
};

export type KhidmatMcpDetails = {
  tarikh: string;
  masa: string;
  lokasi: string;
  suratPermohonan: KhidmatSuratPermohonan;
  /** Rekod lama sebelum ringkasan borang */
  tajukProgram?: string;
  platform?: string;
  catatanTeknikal?: string;
};

export type KhidmatBantuDetails = KhidmatProgramDetails | KhidmatMcpDetails;

export const khidmatBantuRequests = pgTable(
  "khidmat_bantu_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    serviceType: text("service_type").notNull(),
    applicantType: text("applicant_type").notNull(),
    schoolCode: text("school_code").references(() => schools.code, { onDelete: "set null" }),
    orgName: text("org_name").notNull(),
    applicantName: text("applicant_name").notNull(),
    contact: text("contact").notNull(),
    contactNormalized: text("contact_normalized").notNull().default(""),
    email: text("email"),
    details: jsonb("details").$type<KhidmatBantuDetails>().notNull(),
    /** Tarikh aktiviti (yyyy-MM-dd) diekstrak dari details — untuk query & kalendar per-bulan. */
    activityDate: date("activity_date"),
    status: bookingStatus("status").notNull().default("pending"),
    approvalTokenHash: text("approval_token_hash"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    rejectedAt: timestamp("rejected_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    statusIdx: index("khidmat_bantu_status_idx").on(t.status, t.createdAt),
    contactIdx: index("khidmat_bantu_contact_idx").on(t.contactNormalized, t.status),
    activityDateIdx: index("khidmat_bantu_activity_date_idx").on(t.status, t.activityDate),
  }),
);

/* ==================== Program Ains (bacaan digital) ==================== */

/**
 * Ringkasan sekolah PPD Manjung sebulan (tahun + bulan = tempoh fail sumber).
 * murid/ditolak/lulus/purata daripada fail sekolah; baki dijumlahkan daripada fail pengguna.
 */
export const analisisAinsSekolah = pgTable(
  "analisis_ains_sekolah",
  {
    id: serial("id").primaryKey(),
    tahun: integer("tahun").notNull(),
    bulan: integer("bulan").notNull(),
    kod: text("kod").notNull(),
    nama: text("nama").notNull(),
    jenis: text("jenis").notNull().default(""),
    tahap: text("tahap").notNull().default(""),
    murid: integer("murid").notNull().default(0),
    ditolak: integer("ditolak").notNull().default(0),
    lulus: integer("lulus").notNull().default(0),
    purata: doublePrecision("purata").notNull().default(0),
    /** Murid yang ada sekurang-kurangnya satu bacaan lulus. */
    muridMembaca: integer("murid_membaca").notNull().default(0),
    eng: integer("eng").notNull().default(0),
    bm: integer("bm").notNull().default(0),
    lain: integer("lain").notNull().default(0),
    mukaSurat: integer("muka_surat").notNull().default(0),
    star: integer("star").notNull().default(0),
  },
  (t) => ({
    tempohKodIdx: uniqueIndex("analisis_ains_sekolah_tempoh_kod_idx").on(t.tahun, t.bulan, t.kod),
  }),
);

/** Identiti murid (kunci = e-mel MOE-DL); e-mel tidak dipaparkan di mana-mana halaman. */
export const analisisAinsMurid = pgTable(
  "analisis_ains_murid",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    nama: text("nama").notNull(),
  },
  (t) => ({
    emailIdx: uniqueIndex("analisis_ains_murid_email_idx").on(t.email),
  }),
);

/** Bacaan seorang murid sebulan (nilai terkumpul setakat bulan itu seperti dalam fail sumber). */
export const analisisAinsMuridBulanan = pgTable(
  "analisis_ains_murid_bulanan",
  {
    id: serial("id").primaryKey(),
    muridId: integer("murid_id")
      .notNull()
      .references(() => analisisAinsMurid.id, { onDelete: "cascade" }),
    tahun: integer("tahun").notNull(),
    bulan: integer("bulan").notNull(),
    kod: text("kod").notNull(),
    ditolak: integer("ditolak").notNull().default(0),
    lulus: integer("lulus").notNull().default(0),
    eng: integer("eng").notNull().default(0),
    bm: integer("bm").notNull().default(0),
    lain: integer("lain").notNull().default(0),
    mukaSurat: integer("muka_surat").notNull().default(0),
    star: integer("star").notNull().default(0),
  },
  (t) => ({
    muridTempohIdx: uniqueIndex("analisis_ains_murid_bulanan_murid_tempoh_idx").on(
      t.muridId,
      t.tahun,
      t.bulan,
    ),
    tempohKodIdx: index("analisis_ains_murid_bulanan_tempoh_kod_idx").on(t.tahun, t.bulan, t.kod),
  }),
);

/* ==================== Modul MJKD (minit, maklum balas, kehadiran) ==================== */

/**
 * Mesyuarat Jawatankuasa Kurikulum Daerah. Setiap mesyuarat ialah satu baris
 * (Bil./tahun); tiada apa-apa tentang mesyuarat tertentu dikod keras dalam komponen.
 */
export const mjkdMesyuarat = pgTable(
  "mjkd_mesyuarat",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bil: integer("bil").notNull(),
    tahun: integer("tahun").notNull(),
    tarikh: date("tarikh").notNull(),
    /** Hari terakhir mesyuarat berbilang hari (null = satu hari). */
    tarikhTamat: date("tarikh_tamat"),
    /** Mesyuarat sebelumnya — minit & maklum balasnya dipaparkan semasa pembentangan mesyuarat ini. */
    mesyuaratSebelumId: uuid("mesyuarat_sebelum_id").references(
      (): AnyPgColumn => mjkdMesyuarat.id,
      { onDelete: "set null" },
    ),
    tempat: text("tempat").notNull().default(""),
    minitUrl: text("minit_url").notNull().default(""),
    minitStoragePath: text("minit_storage_path").notNull().default(""),
    maklumBalasDibuka: boolean("maklum_balas_dibuka").notNull().default(false),
    tarikhTutupMaklumBalas: date("tarikh_tutup_maklum_balas"),
    kehadiranDibuka: boolean("kehadiran_dibuka").notNull().default(false),
    bahanDibuka: boolean("bahan_dibuka").notNull().default(false),
    /** Kod kongsi muat naik bahan (diberi kepada pembentang). */
    kodMuatNaikBahan: text("kod_muat_naik_bahan").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    tahunBilUq: uniqueIndex("mjkd_mesyuarat_tahun_bil_uq").on(t.tahun, t.bil),
  }),
);

/** Perkara tindakan daripada minit. `sasaran`: SEMUA | SR | SM | SJK; `sekolahKhusus` tidak kosong = override. */
export const mjkdPerkara = pgTable(
  "mjkd_perkara",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    mesyuaratId: uuid("mesyuarat_id")
      .notNull()
      .references(() => mjkdMesyuarat.id, { onDelete: "cascade" }),
    para: text("para").notNull(),
    mukaSurat: text("muka_surat").notNull().default(""),
    perkara: text("perkara").notNull(),
    tindakan: text("tindakan").notNull(),
    panduan: text("panduan").notNull().default(""),
    sasaran: text("sasaran").notNull(),
    sekolahKhusus: text("sekolah_khusus").array().notNull().default([]),
    sort: integer("sort").notNull().default(0),
    aktif: boolean("aktif").notNull().default(true),
  },
  (t) => ({
    mesyuaratSortIdx: index("mjkd_perkara_mesyuarat_sort_idx").on(t.mesyuaratId, t.sort),
  }),
);

/** Satu maklum balas setiap sekolah setiap mesyuarat. `receiptToken` = nombor tiket kemaskini. */
export const mjkdMaklumBalas = pgTable(
  "mjkd_maklum_balas",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    mesyuaratId: uuid("mesyuarat_id")
      .notNull()
      .references(() => mjkdMesyuarat.id, { onDelete: "cascade" }),
    schoolCode: text("school_code")
      .notNull()
      .references(() => schools.code, { onDelete: "restrict" }),
    namaPengisi: text("nama_pengisi").notNull(),
    jawatanPengisi: text("jawatan_pengisi").notNull(),
    receiptToken: text("receipt_token").notNull(),
    tarikhHantar: timestamp("tarikh_hantar", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    mesyuaratSekolahUq: uniqueIndex("mjkd_maklum_balas_mesyuarat_sekolah_uq").on(
      t.mesyuaratId,
      t.schoolCode,
    ),
  }),
);

/** Jawapan satu sekolah bagi satu perkara. `status`: SELESAI | DALAM_PELAKSANAAN | BELUM | TIDAK_BERKAITAN. */
export const mjkdMaklumBalasItem = pgTable(
  "mjkd_maklum_balas_item",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    maklumBalasId: uuid("maklum_balas_id")
      .notNull()
      .references(() => mjkdMaklumBalas.id, { onDelete: "cascade" }),
    perkaraId: uuid("perkara_id")
      .notNull()
      .references(() => mjkdPerkara.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    catatan: text("catatan").notNull().default(""),
    pautanBukti: text("pautan_bukti").notNull().default(""),
    /** Gambar bukti (maks 3) di Google Drive: storage path "drive/{fileId}". */
    fotoBukti: text("foto_bukti").array().notNull().default([]),
    /** Admin: dipilih untuk dibaca dalam mesyuarat. */
    dipilih: boolean("dipilih").notNull().default(false),
    susunanBacaan: integer("susunan_bacaan"),
  },
  (t) => ({
    maklumBalasPerkaraUq: uniqueIndex("mjkd_maklum_balas_item_mb_perkara_uq").on(
      t.maklumBalasId,
      t.perkaraId,
    ),
    perkaraIdx: index("mjkd_maklum_balas_item_perkara_idx").on(t.perkaraId),
  }),
);

/**
 * Draf maklum balas (belum dihantar) — satu per sekolah setiap mesyuarat, dikongsi merentas peranti.
 * Tiada kod/tiket: hanya PGB mengisi; selepas dihantar draf dipadam dan kemaskini perlu nombor tiket.
 * `data` = { namaPengisi, jawatanPengisi, jawapan: { [perkaraId]: {...} } }.
 */
export const mjkdDraf = pgTable(
  "mjkd_draf",
  {
    mesyuaratId: uuid("mesyuarat_id")
      .notNull()
      .references(() => mjkdMesyuarat.id, { onDelete: "cascade" }),
    schoolCode: text("school_code")
      .notNull()
      .references(() => schools.code, { onDelete: "cascade" }),
    data: jsonb("data").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.mesyuaratId, t.schoolCode] }),
  }),
);

/** Pegawai PPD untuk kehadiran (BUKAN jadual `users`/`pegawai` USTP). Tiada IC/nama pengguna. */
export const pegawaiPpd = pgTable("pegawai_ppd", {
  id: serial("id").primaryKey(),
  nama: text("nama").notNull(),
  jawatan: text("jawatan").notNull().default(""),
  sektor: text("sektor").notNull().default(""),
  aktif: boolean("aktif").notNull().default(true),
  sort: integer("sort").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Direktori pegawai PPD Manjung (dalaman, log masuk staf sahaja). Mengandungi no. telefon — jangan papar awam. */
export const direktoriPpd = pgTable(
  "direktori_ppd",
  {
    id: serial("id").primaryKey(),
    namaKunci: text("nama_kunci").notNull(),
    nama: text("nama").notNull(),
    gred: text("gred").notNull().default(""),
    jawatan: text("jawatan").notNull().default(""),
    telefon: text("telefon").notNull().default(""),
    sort: integer("sort").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    namaKunciIdx: uniqueIndex("direktori_ppd_nama_kunci_idx").on(t.namaKunci),
  }),
);

/** Kehadiran mesyuarat. `jenis`: PGB | WAKIL | PEGAWAI | LAIN. `namaKunci` = nama dinormalkan untuk elak duplikasi. */
export const mjkdKehadiran = pgTable(
  "mjkd_kehadiran",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    mesyuaratId: uuid("mesyuarat_id")
      .notNull()
      .references(() => mjkdMesyuarat.id, { onDelete: "cascade" }),
    jenis: text("jenis").notNull(),
    /** Tarikh (waktu KL) semasa mengesahkan kehadiran — satu rekod setiap orang setiap hari. */
    tarikh: date("tarikh").notNull(),
    nama: text("nama").notNull(),
    namaKunci: text("nama_kunci").notNull(),
    jawatan: text("jawatan").notNull(),
    organisasi: text("organisasi").notNull(),
    schoolCode: text("school_code").references(() => schools.code, { onDelete: "set null" }),
    pegawaiPpdId: integer("pegawai_ppd_id").references(() => pegawaiPpd.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    mesyuaratNamaOrgUq: uniqueIndex("mjkd_kehadiran_mesyuarat_hari_nama_org_uq").on(
      t.mesyuaratId,
      t.tarikh,
      t.namaKunci,
      t.organisasi,
    ),
    schoolIdx: index("mjkd_kehadiran_school_idx").on(t.schoolCode),
  }),
);

/**
 * Bahan pembentangan MJKD (pautan atau PDF ≤ 3 MB di Google Drive). `hari` = tarikh (YYYY-MM-DD)
 * pembentangan; "21 & 22" = kedua-dua tarikh. `dimuatNaikOleh`: 'awam' atau e-mel admin.
 */
export const mjkdBahan = pgTable(
  "mjkd_bahan",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    mesyuaratId: uuid("mesyuarat_id")
      .notNull()
      .references(() => mjkdMesyuarat.id, { onDelete: "cascade" }),
    sektorUnit: text("sektor_unit").notNull(),
    tajuk: text("tajuk").notNull(),
    namaPembentang: text("nama_pembentang").notNull(),
    hari: text("hari").array().notNull().default([]),
    jenis: text("jenis").notNull(),
    url: text("url").notNull(),
    storagePath: text("storage_path").notNull().default(""),
    dimuatNaikOleh: text("dimuat_naik_oleh").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    mesyuaratIdx: index("mjkd_bahan_mesyuarat_idx").on(t.mesyuaratId),
  }),
);

/**
 * Kunjung Bantu DELIMa (Instrumen Kunjung Bantu PSTP, JPN Perak) — satu rekod setiap sekolah
 * setiap sesi. Sekolah mengisi Ya/Tidak + catatan (`jawapan`); pegawai PPD menyemak semasa
 * lawatan (`semakan` per item + ulasan) dan mengesahkan. Senarai item dalam kod
 * (`lib/kunjung-bantu/instrumen.ts`). `status`: DIHANTAR | PERLU_PEMBETULAN | DISAHKAN.
 * `delimaBeku` = peratus d3 sekolah dibekukan semasa disahkan (null sebelum itu → papar terkini).
 */
export const kunjungBantu = pgTable(
  "kunjung_bantu",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sesi: text("sesi").notNull(),
    schoolCode: text("school_code")
      .notNull()
      .references(() => schools.code, { onDelete: "restrict" }),
    namaPgb: text("nama_pgb").notNull().default(""),
    namaPkPentadbiran: text("nama_pk_pentadbiran").notNull().default(""),
    namaAdminDelima: text("nama_admin_delima").notNull().default(""),
    /** Snapshot nama pelapor (GPICT atau GP DELIMa daripada Direktori Sekolah); "" rekod lama. */
    namaPelapor: text("nama_pelapor").notNull().default(""),
    /** Identiti pelapor: GPICT | DELIMA ("" bagi rekod sebelum Dis 2026). */
    kategoriPelapor: text("kategori_pelapor").notNull().default(""),
    /** { [itemId]: { ya: boolean|null, catatan: string } } */
    jawapan: jsonb("jawapan").notNull(),
    receiptToken: text("receipt_token").notNull(),
    status: text("status").notNull().default("DIHANTAR"),
    tarikhHantar: timestamp("tarikh_hantar", { withTimezone: true }).defaultNow().notNull(),
    /** { [itemId]: { status: "SAH"|"BAIKI"|null, catatan: string } } */
    semakan: jsonb("semakan").notNull().default({}),
    isu: text("isu").notNull().default(""),
    ulasanPegawai: text("ulasan_pegawai").notNull().default(""),
    namaPegawai: text("nama_pegawai").notNull().default(""),
    /** Jawatan rasmi pegawai penilai (daripada jadual `pegawai`), dicetak di bawah tandatangan. */
    jawatanPegawai: text("jawatan_pegawai").notNull().default(""),
    tarikhPenilaian: date("tarikh_penilaian"),
    disemakPada: timestamp("disemak_pada", { withTimezone: true }),
    disahkanPada: timestamp("disahkan_pada", { withTimezone: true }),
    delimaBeku: jsonb("delima_beku"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    sesiSekolahUq: uniqueIndex("kunjung_bantu_sesi_sekolah_uq").on(t.sesi, t.schoolCode),
  }),
);

/** Draf Kunjung Bantu (belum dihantar) — satu per sekolah setiap sesi, dikongsi merentas peranti. */
/**
 * Kunjung Bantu PSS — instrumen penarafan Pusat Sumber Sekolah (lib/kunjung-bantu-pss).
 * Satu rekod bagi setiap sekolah setiap pusingan (`sesi` = "2027-AWAL" / "2027-AKHIR").
 */
export const kunjungBantuPss = pgTable(
  "kunjung_bantu_pss",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sesi: text("sesi").notNull(),
    schoolCode: text("school_code")
      .notNull()
      .references(() => schools.code, { onDelete: "restrict" }),
    /** Snapshot nama GPM daripada Direktori Sekolah semasa hantar/kemaskini. */
    namaPelapor: text("nama_pelapor").notNull().default(""),
    /** JawapanPss (lib/kunjung-bantu-pss/instrumen.ts). */
    jawapan: jsonb("jawapan").notNull(),
    /** Gambar keseluruhan PSS di Google Drive ("drive/{fileId}"). */
    gambarPath: text("gambar_path").notNull().default(""),
    gambarUrl: text("gambar_url").notNull().default(""),
    receiptToken: text("receipt_token").notNull(),
    status: text("status").notNull().default("DIHANTAR"),
    tarikhHantar: timestamp("tarikh_hantar", { withTimezone: true }).defaultNow().notNull(),
    /** { [itemId]: { status: "SAH"|"BAIKI"|null, catatan: string } } */
    semakan: jsonb("semakan").notNull().default({}),
    isu: text("isu").notNull().default(""),
    ulasanPegawai: text("ulasan_pegawai").notNull().default(""),
    namaPegawai: text("nama_pegawai").notNull().default(""),
    jawatanPegawai: text("jawatan_pegawai").notNull().default(""),
    tarikhPenilaian: date("tarikh_penilaian"),
    disemakPada: timestamp("disemak_pada", { withTimezone: true }),
    disahkanPada: timestamp("disahkan_pada", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    sesiSekolahUq: uniqueIndex("kunjung_bantu_pss_sesi_sekolah_uq").on(t.sesi, t.schoolCode),
  }),
);

/**
 * Sesi (pusingan) Kunjung Bantu PSS yang dibuka/ditutup oleh admin. Kod = "2027-AWAL".
 * Hanya satu sesi boleh DIBUKA pada satu masa (indeks unik separa); GPM hanya mengisi sesi itu.
 * Tarikh mula/akhir sebagai peringatan sahaja — admin menutup sesi secara manual.
 */
export const kunjungBantuPssSesi = pgTable(
  "kunjung_bantu_pss_sesi",
  {
    kod: text("kod").primaryKey(),
    tahun: integer("tahun").notNull(),
    /** "AWAL" | "AKHIR" */
    pusingan: text("pusingan").notNull(),
    /** "DIBUKA" | "DITUTUP" */
    status: text("status").notNull().default("DITUTUP"),
    tarikhMula: date("tarikh_mula"),
    tarikhAkhir: date("tarikh_akhir"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    satuDibukaUq: uniqueIndex("kunjung_bantu_pss_sesi_satu_dibuka_uq")
      .on(t.status)
      .where(sql`status = 'DIBUKA'`),
  }),
);

export const kunjungBantuDraf = pgTable(
  "kunjung_bantu_draf",
  {
    sesi: text("sesi").notNull(),
    schoolCode: text("school_code")
      .notNull()
      .references(() => schools.code, { onDelete: "cascade" }),
    data: jsonb("data").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.sesi, t.schoolCode] }),
  }),
);

/* ============================== CoE Tools: SahPantas AINS ============================== */

/** Log penggunaan alat SahPantas AINS — bilangan sahaja, tiada data murid. */
export const semakAinsLog = pgTable(
  "semak_ains_log",
  {
    id: serial("id").primaryKey(),
    diciptaPada: timestamp("dicipta_pada", { withTimezone: true }).defaultNow().notNull(),
    kodSekolah: text("kod_sekolah").references(() => schools.code, { onDelete: "set null" }),
    namaSekolah: text("nama_sekolah").notNull(),
    /** 'semak' | 'lulus' | 'tolak' */
    jenis: text("jenis").notNull(),
    bilRekod: integer("bil_rekod").notNull(),
    bilHijau: integer("bil_hijau"),
    bilKuning: integer("bil_kuning"),
    bilMerah: integer("bil_merah"),
    bilBerjaya: integer("bil_berjaya"),
    bilGagal: integer("bil_gagal"),
    tetapanDiubah: boolean("tetapan_diubah").notNull().default(false),
    /** Perbezaan tetapan GPM daripada standard daerah (dirata, kecil). */
    tetapan: jsonb("tetapan"),
    versiEnjin: text("versi_enjin").notNull(),
    versiPenanda: text("versi_penanda").notNull(),
  },
  (t) => ({
    kodMasaIdx: index("semak_ains_log_kod_masa_idx").on(t.kodSekolah, t.diciptaPada),
  }),
);

/* ============================== CoE Tools: Maklum Balas Sekolah ============================== */

/**
 * Satu borang maklum balas sekolah milik satu sektor/unit (alat CoE Tools, dipecah daripada MJKD).
 * USTP mencipta baris ini dan memberi **pautan urus** sekali guna kepada sektor — hanya hash
 * SHA-256 token disimpan (`tokenUrusHash`); jana semula = pautan lama mati. Had (`hadItem`,
 * `tarikhTutupMaks`, `bolehGambar`) ditetapkan USTP; selebihnya diisi sektor melalui pautan urus.
 * Borang terbuka kepada sekolah = `dibuka` && !`digantung` && hari ini ≤ `tarikhTutup` ≤ `tarikhTutupMaks`.
 * `kodAwam` = kod pendek dalam pautan sekolah (/tools/maklum-balas/isi/{kodAwam}).
 */
export const mbBorang = pgTable(
  "mb_borang",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kodAwam: text("kod_awam").notNull(),
    tokenUrusHash: text("token_urus_hash").notNull(),
    /* --- ditetapkan USTP --- */
    sektor: text("sektor").notNull(),
    pegawai: text("pegawai").notNull(),
    tujuan: text("tujuan").notNull().default(""),
    hadItem: integer("had_item").notNull().default(30),
    tarikhTutupMaks: date("tarikh_tutup_maks").notNull(),
    bolehGambar: boolean("boleh_gambar").notNull().default(true),
    digantung: boolean("digantung").notNull().default(false),
    /** E-mel staf USTP yang mencipta. */
    dibuatOleh: text("dibuat_oleh").notNull().default(""),
    /* --- diisi sektor --- */
    tajuk: text("tajuk").notNull().default(""),
    penerangan: text("penerangan").notNull().default(""),
    pautanRujukan: text("pautan_rujukan").notNull().default(""),
    dibuka: boolean("dibuka").notNull().default(false),
    tarikhTutup: date("tarikh_tutup"),
    /** Aksara minimum catatan (0 = catatan pilihan). */
    catatanMin: integer("catatan_min").notNull().default(30),
    /** Papar panduan & contoh 5W1H pada catatan. */
    gaya5w1h: boolean("gaya_5w1h").notNull().default(true),
    /** TIADA | PILIHAN | WAJIB (wajib hanya bagi status Selesai / Dalam Pelaksanaan). */
    modBukti: text("mod_bukti").notNull().default("PILIHAN"),
    pertamaDibuka: timestamp("pertama_dibuka", { withTimezone: true }),
    /** Masa terakhir pautan urus digunakan untuk mengubah borang (audit USTP). */
    urusTerakhir: timestamp("urus_terakhir", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    kodAwamUq: uniqueIndex("mb_borang_kod_awam_uq").on(t.kodAwam),
    tokenUrusUq: uniqueIndex("mb_borang_token_urus_uq").on(t.tokenUrusHash),
  }),
);

/** Perkara dalam borang. `sasaran`: SEMUA | SR | SM | SJK; `sekolahKhusus` tidak kosong = override. */
export const mbItem = pgTable(
  "mb_item",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    borangId: uuid("borang_id")
      .notNull()
      .references(() => mbBorang.id, { onDelete: "cascade" }),
    bil: text("bil").notNull(),
    perkara: text("perkara").notNull(),
    tindakan: text("tindakan").notNull().default(""),
    panduan: text("panduan").notNull().default(""),
    sasaran: text("sasaran").notNull().default("SEMUA"),
    sekolahKhusus: text("sekolah_khusus").array().notNull().default([]),
    sort: integer("sort").notNull().default(0),
    aktif: boolean("aktif").notNull().default(true),
  },
  (t) => ({
    borangSortIdx: index("mb_item_borang_sort_idx").on(t.borangId, t.sort),
  }),
);

/** Satu jawapan setiap sekolah setiap borang. `receiptToken` = nombor tiket kemaskini. */
export const mbJawapan = pgTable(
  "mb_jawapan",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    borangId: uuid("borang_id")
      .notNull()
      .references(() => mbBorang.id, { onDelete: "cascade" }),
    schoolCode: text("school_code")
      .notNull()
      .references(() => schools.code, { onDelete: "restrict" }),
    namaPengisi: text("nama_pengisi").notNull(),
    jawatanPengisi: text("jawatan_pengisi").notNull(),
    receiptToken: text("receipt_token").notNull(),
    tarikhHantar: timestamp("tarikh_hantar", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    borangSekolahUq: uniqueIndex("mb_jawapan_borang_sekolah_uq").on(t.borangId, t.schoolCode),
  }),
);

/** Jawapan satu sekolah bagi satu perkara. `status`: SELESAI | DALAM_PELAKSANAAN | BELUM | TIDAK_BERKAITAN. */
export const mbJawapanItem = pgTable(
  "mb_jawapan_item",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    jawapanId: uuid("jawapan_id")
      .notNull()
      .references(() => mbJawapan.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => mbItem.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    catatan: text("catatan").notNull().default(""),
    pautanBukti: text("pautan_bukti").notNull().default(""),
    /** Gambar bukti (maks 3) di Google Drive: "drive/{fileId}". */
    fotoBukti: text("foto_bukti").array().notNull().default([]),
    /** ★ Sorotan (tanda sektor untuk mod pembentangan) — tidak diubah semasa sekolah mengemas kini. */
    dipilih: boolean("dipilih").notNull().default(false),
  },
  (t) => ({
    jawapanItemUq: uniqueIndex("mb_jawapan_item_jawapan_item_uq").on(t.jawapanId, t.itemId),
    itemIdx: index("mb_jawapan_item_item_idx").on(t.itemId),
  }),
);

/** Draf belum dihantar — satu per sekolah setiap borang, dikongsi merentas peranti; dipadam selepas dihantar. */
export const mbDraf = pgTable(
  "mb_draf",
  {
    borangId: uuid("borang_id")
      .notNull()
      .references(() => mbBorang.id, { onDelete: "cascade" }),
    schoolCode: text("school_code")
      .notNull()
      .references(() => schools.code, { onDelete: "cascade" }),
    data: jsonb("data").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.borangId, t.schoolCode] }),
  }),
);

/* ==================== Takwim USTP ==================== */

/** Satu aktiviti takwim USTP (diurus di /admin/takwim). Tarikh sebenar dalam `takwim_sesi`. */
export const takwimAktiviti = pgTable(
  "takwim_aktiviti",
  {
    id: serial("id").primaryKey(),
    tahun: integer("tahun").notNull(),
    /** Kod fokus — `FOKUS` dalam lib/takwim/takwim.ts. */
    fokus: text("fokus").notNull(),
    /** DAERAH | NEGERI | KEBANGSAAN */
    peringkat: text("peringkat").notNull().default("DAERAH"),
    aktiviti: text("aktiviti").notNull(),
    sasaran: text("sasaran").notNull().default(""),
    lokasi: text("lokasi").notNull().default(""),
    pelaksana: text("pelaksana").notNull().default(""),
    /** Perlu kehadiran Tuan PPD — Sentra mencipta pergerakan Tuan PPD secara automatik. */
    perluPpd: boolean("perlu_ppd").notNull().default(false),
    /** 'ppd' = aktiviti seluruh PPD (Admin sahaja boleh tetapkan). */
    skop: text("skop").$type<"sektor" | "ppd">().notNull().default("sektor"),
    kategori: text("kategori").$type<"rancangan" | "tambahan">().notNull().default("tambahan"),
    createdByUserId: integer("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    aktif: boolean("aktif").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    tahunIdx: index("takwim_aktiviti_tahun_idx").on(t.tahun),
  }),
);

/**
 * Sesi (tarikh) sesuatu aktiviti. TARIKH disegerakkan ke Sentra satu demi satu;
 * TEMPOH (berterusan berminggu/berbulan) hanya untuk Carta Gantt.
 * Dipadam = `aktif=false` supaya pemadaman di Sentra boleh dicuba semula.
 */
export const takwimSesi = pgTable(
  "takwim_sesi",
  {
    id: serial("id").primaryKey(),
    aktivitiId: integer("aktiviti_id")
      .notNull()
      .references(() => takwimAktiviti.id, { onDelete: "cascade" }),
    jenis: text("jenis").$type<"TARIKH" | "TEMPOH">().notNull().default("TARIKH"),
    mula: timestamp("mula", { withTimezone: true }).notNull(),
    tamat: timestamp("tamat", { withTimezone: true }).notNull(),
    catatan: text("catatan").notNull().default(""),
    aktif: boolean("aktif").notNull().default(true),
    sentraStatus: text("sentra_status")
      .$type<"TIADA" | "MENUNGGU" | "SIAP" | "GAGAL">()
      .notNull()
      .default("TIADA"),
    sentraId: integer("sentra_id"),
    sentraRalat: text("sentra_ralat"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    aktivitiIdx: index("takwim_sesi_aktiviti_idx").on(t.aktivitiId),
    tertunggakIdx: index("takwim_sesi_tertunggak_idx")
      .on(t.id)
      .where(sql`sentra_status IN ('MENUNGGU', 'GAGAL')`),
  }),
);
