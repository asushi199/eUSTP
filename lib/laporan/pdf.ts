import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { formatTarikhMs } from "./dpd-options";
import { pssDimensiLabel } from "./pss-options";

const WIDTH = 595.28;
const HEIGHT = 841.89;
const LEFT = 40;
const RIGHT = WIDTH - LEFT;
const CONTENT_W = RIGHT - LEFT;
const BOTTOM = 44;
const SIZE = 8.5;
const LINE = 12;
const BORDER = rgb(0.75, 0.77, 0.8);
const HEADER_BG = rgb(0.95, 0.96, 0.98);
const INK = rgb(0.1, 0.1, 0.1);
const MUTED = rgb(0.39, 0.39, 0.39);

/** Bersihkan aksara luar WinAnsi supaya StandardFonts.Helvetica tidak gagal. */
function pdfSafeText(value: string): string {
  return (value || "")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, "  ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00a0/g, " ")
    // Buang aksara bukan Latin-1/WinAnsi yang tidak disokong font standard.
    .replace(/[^\x0A\x20-\x7E\xA0-\xFF]/g, "");
}

function wrapText(font: PDFFont, value: string, maxWidth: number, size = SIZE): string[] {
  const lines: string[] = [];
  for (const paragraph of pdfSafeText(value).split("\n")) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of trimmed.split(/\s+/)) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) {
        lines.push(current);
        current = "";
      }
      for (const ch of word) {
        if (current && font.widthOfTextAtSize(current + ch, size) > maxWidth) {
          lines.push(current);
          current = "";
        }
        current += ch;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : ["-"];
}

async function embedHeaderBanner(pdf: PDFDocument, page: PDFPage, startY: number): Promise<number> {
  try {
    const headerBytes = await readFile(
      path.join(process.cwd(), "public/templates/laporan-ustp-header.jpg"),
    );
    const img = await pdf.embedJpg(headerBytes);
    const scaled = img.scaleToFit(CONTENT_W, 92);
    page.drawImage(img, {
      x: LEFT + (CONTENT_W - scaled.width) / 2,
      y: startY - scaled.height,
      width: scaled.width,
      height: scaled.height,
    });
    return startY - scaled.height - 12;
  } catch {
    return startY;
  }
}

async function embedImageBytes(pdf: PDFDocument, bytes: Uint8Array): Promise<PDFImage> {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return pdf.embedJpg(bytes);
  return pdf.embedPng(bytes);
}

/** Susun 1–4 gambar landskap secara seimbang pada bahagian gambar laporan OPR. */
async function drawPhotoGrid(
  pdf: PDFDocument,
  page: PDFPage,
  font: PDFFont,
  photos: Uint8Array[],
  topY: number,
  ensureSpace: (needed: number) => { page: PDFPage; y: number },
): Promise<{ page: PDFPage; y: number }> {
  if (photos.length === 0) return { page, y: topY };
  const slice = photos.slice(0, 4);
  const gap = 8;
  const rows = slice.length <= 2 ? 1 : 2;
  const cellH = slice.length === 1 ? 185 : rows === 1 ? 148 : 118;
  const totalH = 22 + rows * cellH + (rows - 1) * gap + 12;

  let curPage = page;
  let y = topY;
  if (y - totalH < BOTTOM) {
    const next = ensureSpace(totalH);
    curPage = next.page;
    y = next.y;
  }

  curPage.drawRectangle({
    x: LEFT,
    y: y - 20,
    width: CONTENT_W,
    height: 20,
    color: HEADER_BG,
    borderColor: BORDER,
    borderWidth: 0.5,
  });
  curPage.drawText("GAMBAR PROGRAM", {
    x: LEFT + 8,
    y: y - 13,
    font,
    size: 8.5,
    color: INK,
  });
  y -= 24;

  const boxTop = y;
  const drawCell = async (bytes: Uint8Array, x: number, cellTop: number, w: number, h: number, idx: number) => {
    curPage.drawRectangle({
      x,
      y: cellTop - h,
      width: w,
      height: h,
      borderColor: BORDER,
      borderWidth: 0.5,
    });
    const img = await embedImageBytes(pdf, bytes);
    const pad = 4;
    const scaled = img.scaleToFit(w - pad * 2, h - 16);
    curPage.drawImage(img, {
      x: x + (w - scaled.width) / 2,
      y: cellTop - h + 13 + (h - 16 - scaled.height) / 2,
      width: scaled.width,
      height: scaled.height,
    });
    curPage.drawText(`Gambar ${idx + 1}`, {
      x: x + 6,
      y: cellTop - h + 4,
      font,
      size: 7.5,
      color: MUTED,
    });
  };

  if (slice.length === 1) {
    await drawCell(slice[0]!, LEFT, boxTop, CONTENT_W, cellH, 0);
  } else if (slice.length === 2) {
    const w = (CONTENT_W - gap) / 2;
    await drawCell(slice[0]!, LEFT, boxTop, w, cellH, 0);
    await drawCell(slice[1]!, LEFT + w + gap, boxTop, w, cellH, 1);
  } else if (slice.length === 3) {
    const w = (CONTENT_W - gap) / 2;
    await drawCell(slice[0]!, LEFT, boxTop, w, cellH, 0);
    await drawCell(slice[1]!, LEFT + w + gap, boxTop, w, cellH, 1);
    const row2Top = boxTop - cellH - gap;
    await drawCell(slice[2]!, LEFT + (CONTENT_W - w) / 2, row2Top, w, cellH, 2);
  } else {
    const w = (CONTENT_W - gap) / 2;
    await drawCell(slice[0]!, LEFT, boxTop, w, cellH, 0);
    await drawCell(slice[1]!, LEFT + w + gap, boxTop, w, cellH, 1);
    const row2Top = boxTop - cellH - gap;
    await drawCell(slice[2]!, LEFT, row2Top, w, cellH, 2);
    await drawCell(slice[3]!, LEFT + w + gap, row2Top, w, cellH, 3);
  }

  return { page: curPage, y: boxTop - rows * cellH - (rows - 1) * gap - 10 };
}

function addFooters(pdf: PDFDocument, font: PDFFont, label: string) {
  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    p.drawText(pdfSafeText(`${label}  |  Muka surat ${i + 1} daripada ${pages.length}`), {
      x: LEFT,
      y: 22,
      font,
      size: 7.5,
      color: MUTED,
    });
  });
}

function createTableWriter(
  pdf: PDFDocument,
  font: PDFFont,
  bold: PDFFont,
  titleOnNextPage: string,
  firstPage: PDFPage,
  startY: number,
) {
  let page = firstPage;
  let y = startY;
  const labelW = 148;
  const valueW = CONTENT_W - labelW - 16;

  function nextPage() {
    page = pdf.addPage([WIDTH, HEIGHT]);
    y = HEIGHT - 36;
    page.drawText(pdfSafeText(titleOnNextPage), { x: LEFT, y, font: bold, size: 10.5, color: INK });
    y -= 16;
  }

  function ensureSpace(needed: number) {
    if (y - needed < BOTTOM) nextPage();
    return { page, y };
  }

  function row(label: string, value: string) {
    const valLines = wrapText(font, value || "-", valueW);
    const lblLines = wrapText(bold, label, labelW - 12);
    let offset = 0;
    let firstChunk = true;
    while (offset < valLines.length) {
      const remaining = valLines.length - offset;
      let capacity = Math.floor((y - BOTTOM - 10) / LINE);
      if (capacity < 2) {
        nextPage();
        capacity = Math.floor((y - BOTTOM - 10) / LINE);
      }
      const take = Math.min(remaining, capacity);
      const lineCount = Math.max(take, firstChunk ? lblLines.length : 1);
      const h = lineCount * LINE + 10;
      page.drawRectangle({
        x: LEFT,
        y: y - h,
        width: CONTENT_W,
        height: h,
        borderColor: BORDER,
        borderWidth: 0.5,
      });
      page.drawRectangle({
        x: LEFT,
        y: y - h,
        width: labelW,
        height: h,
        color: HEADER_BG,
        borderColor: BORDER,
        borderWidth: 0.5,
      });
      const activeLbl = firstChunk ? lblLines : wrapText(bold, `${label} (samb.)`, labelW - 12);
      activeLbl.forEach((line, idx) => {
        page.drawText(line, { x: LEFT + 6, y: y - 13 - idx * LINE, font: bold, size: SIZE, color: INK });
      });
      valLines.slice(offset, offset + take).forEach((line, idx) => {
        page.drawText(line, { x: LEFT + labelW + 8, y: y - 13 - idx * LINE, font, size: SIZE, color: INK });
      });
      y -= h;
      offset += take;
      firstChunk = false;
    }
  }

  return {
    getState: () => ({ page, y }),
    setState: (next: { page: PDFPage; y: number }) => {
      page = next.page;
      y = next.y;
    },
    ensureSpace,
    row,
  };
}

export type DpdPdfInput = {
  id: number;
  tarikh: string;
  zon: string;
  organisasi: string;
  namaProgram: string;
  lokasi: string;
  jenisProgram: string;
  bilMurid: number;
  bilGuru: number;
  bilPentadbir: number;
  bilSwasta: number;
  teras: string;
  strategi: string;
  inisiatif: string;
  namaPelapor: string;
  jawatanPelapor: string;
};

export async function generateDpdPdf(laporan: DpdPdfInput, photos: Uint8Array[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  pdf.setTitle(pdfSafeText(`Laporan DPD-${laporan.id} - ${laporan.namaProgram}`));
  if (laporan.namaPelapor) pdf.setAuthor(pdfSafeText(laporan.namaPelapor));

  const first = pdf.addPage([WIDTH, HEIGHT]);
  let y = await embedHeaderBanner(pdf, first, HEIGHT - 32);
  first.drawText("LAPORAN PROGRAM PENDIGITALAN SEKOLAH (DPD)", {
    x: LEFT,
    y,
    font: bold,
    size: 11.5,
    color: INK,
  });
  y -= 13;
  first.drawText(
    pdfSafeText(`No. Rujukan: DPD-${laporan.id}  |  Tarikh: ${formatTarikhMs(laporan.tarikh)}  |  Zon: ${laporan.zon || "-"}`),
    { x: LEFT, y, font, size: 8, color: MUTED },
  );
  y -= 12;

  const w = createTableWriter(pdf, font, bold, "LAPORAN DPD (SAMBUNGAN)", first, y);
  w.row("SEKOLAH / ORGANISASI", laporan.organisasi);
  w.row("NAMA PROGRAM", laporan.namaProgram);
  w.row("TEMPAT / LOKASI", laporan.lokasi);
  w.row("JENIS PROGRAM", laporan.jenisProgram);
  w.row(
    "PENGLIBATAN",
    `Murid: ${laporan.bilMurid.toLocaleString("ms-MY")}   |   Guru: ${laporan.bilGuru.toLocaleString("ms-MY")}   |   Pentadbir: ${laporan.bilPentadbir.toLocaleString("ms-MY")}   |   Sektor Swasta: ${laporan.bilSwasta.toLocaleString("ms-MY")}`,
  );
  w.row("TERAS DPD", laporan.teras);
  w.row("STRATEGI", laporan.strategi);
  w.row("INISIATIF", laporan.inisiatif);
  w.row("DISEDIAKAN OLEH", `${laporan.namaPelapor || "-"} (${laporan.jawatanPelapor || "GPICT"})`);

  const cur = w.getState();
  const afterPhotos = await drawPhotoGrid(pdf, cur.page, bold, photos, cur.y - 10, w.ensureSpace);
  w.setState(afterPhotos);

  addFooters(pdf, font, "Dijana melalui NEXa Manjung | Unit Sumber Teknologi Pendidikan, PPD Manjung");
  return pdf.save();
}

export type PssPdfInput = {
  id: number;
  schoolCode: string;
  schoolName: string;
  zon: string;
  dimensi: string;
  namaProgram: string;
  tarikhMula: string;
  tarikhTamat: string | null;
  tempoh: string;
  pelapor: string;
  jawatan: string;
  bilGuru: number;
  bilMurid: number;
  objektif: string;
  ringkasan: string;
  impak: string;
};

export async function generatePssPdf(laporan: PssPdfInput, photos: Uint8Array[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  pdf.setTitle(pdfSafeText(`Laporan PSS-${laporan.id} - ${laporan.namaProgram}`));
  if (laporan.pelapor) pdf.setAuthor(pdfSafeText(laporan.pelapor));

  const first = pdf.addPage([WIDTH, HEIGHT]);
  let y = await embedHeaderBanner(pdf, first, HEIGHT - 32);
  first.drawText("LAPORAN AKTIVITI PUSAT SUMBER SEKOLAH (OPR PSS)", {
    x: LEFT,
    y,
    font: bold,
    size: 11.5,
    color: INK,
  });
  y -= 13;
  const tarikhStr = laporan.tarikhTamat && laporan.tarikhTamat !== laporan.tarikhMula
    ? `${formatTarikhMs(laporan.tarikhMula)} - ${formatTarikhMs(laporan.tarikhTamat)}`
    : formatTarikhMs(laporan.tarikhMula);
  first.drawText(
    pdfSafeText(`No. Rujukan: PSS-${laporan.id}  |  Tarikh: ${tarikhStr}  |  Zon: ${laporan.zon || "-"}`),
    { x: LEFT, y, font, size: 8, color: MUTED },
  );
  y -= 12;

  const w = createTableWriter(pdf, font, bold, "LAPORAN PSS (SAMBUNGAN)", first, y);
  w.row("SEKOLAH", `${laporan.schoolCode} - ${laporan.schoolName}`);
  w.row("DIMENSI", pssDimensiLabel(laporan.dimensi));
  w.row("NAMA PROGRAM", laporan.namaProgram);
  w.row("TARIKH / TEMPOH", `${tarikhStr}${laporan.tempoh ? ` (${laporan.tempoh})` : ""}`);
  w.row(
    "PENYERTAAN",
    `Pegawai/Guru: ${laporan.bilGuru.toLocaleString("ms-MY")}   |   Murid: ${laporan.bilMurid.toLocaleString("ms-MY")}   |   Jumlah: ${(laporan.bilGuru + laporan.bilMurid).toLocaleString("ms-MY")}`,
  );
  w.row("OBJEKTIF PROGRAM", laporan.objektif);
  w.row("RINGKASAN PROGRAM", laporan.ringkasan);
  w.row("IMPAK KEPADA KEMENJADIAN MURID", laporan.impak);
  w.row("DISEDIAKAN OLEH", `${laporan.pelapor || "-"} (${laporan.jawatan || "GPM"})`);

  const cur = w.getState();
  const afterPhotos = await drawPhotoGrid(pdf, cur.page, bold, photos, cur.y - 10, w.ensureSpace);
  w.setState(afterPhotos);

  addFooters(pdf, font, "Dijana melalui NEXa Manjung | Unit Sumber Teknologi Pendidikan, PPD Manjung");
  return pdf.save();
}
