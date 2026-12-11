import { jsPDF } from "jspdf";
import type { BusinessProfile } from "@/lib/api";
import logoLockup from "@/assets/logo-lockup.png";
import logoLockupWhite from "@/assets/logo-lockup-white.png";
import defaultSignature from "@/assets/default-signature.png";

// jsPDF's bundled fonts (Helvetica) don't include a Rupee glyph, so amounts
// are printed as "INR 1,234.00" -- the same convention used in formal Indian
// quotations and invoices.
function formatAmount(value: number) {
  return `INR ${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatLongDate(value: Date) {
  return value.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

// ---------------------------------------------------------------------------
// Document numbering: AG-QT-DDMMYYYY-01 / AG-INV-DDMMYYYY-01 (sequence
// resets per calendar day, based on creation order among same-day records).
// ---------------------------------------------------------------------------

export function formatDocNumber(prefix: "QT" | "INV", date: Date, sequence: number): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `AG-${prefix}-${dd}${mm}${yyyy}-${String(sequence).padStart(2, "0")}`;
}

export function computeDailySequence<T extends { id: number; created_at: string }>(
  records: T[],
  targetId: number,
): number {
  const target = records.find((r) => r.id === targetId);
  if (!target) return 1;
  const targetDay = target.created_at.slice(0, 10);
  const sameDay = records
    .filter((r) => r.created_at.slice(0, 10) === targetDay)
    .sort((a, b) => a.id - b.id);
  const idx = sameDay.findIndex((r) => r.id === targetId);
  return idx + 1;
}

// ---------------------------------------------------------------------------
// Amount in words (Indian numbering: lakh/crore)
// ---------------------------------------------------------------------------

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return TENS[tens] + (ones ? ` ${ONES[ones]}` : "");
}

function threeDigitWords(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  let result = "";
  if (hundreds) result += `${ONES[hundreds]} Hundred`;
  if (rest) result += (result ? " " : "") + twoDigitWords(rest);
  return result;
}

export function numberToIndianWords(amount: number): string {
  const whole = Math.round(amount);
  if (whole === 0) return "Zero";

  let n = whole;
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  const hundred = n;

  const parts: string[] = [];
  if (crore) parts.push(`${threeDigitWords(crore)} Crore`);
  if (lakh) parts.push(`${threeDigitWords(lakh)} Lakh`);
  if (thousand) parts.push(`${threeDigitWords(thousand)} Thousand`);
  if (hundred) parts.push(threeDigitWords(hundred));

  return parts.join(" ");
}

// ---------------------------------------------------------------------------
// Image loading -- Vite imports the logo (and the backend serves the
// uploaded signature) as a URL; jsPDF needs a data URL, so fetch each
// through an <img>/canvas round trip once and cache the result by URL.
// ---------------------------------------------------------------------------

interface LoadedImage {
  dataUrl: string;
  aspectRatio: number;
}

const imageCache = new Map<string, Promise<LoadedImage>>();

function loadImage(url: string): Promise<LoadedImage> {
  let promise = imageCache.get(url);
  if (!promise) {
    promise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve({ dataUrl: canvas.toDataURL("image/png"), aspectRatio: img.naturalWidth / img.naturalHeight });
      };
      img.onerror = () => reject(new Error(`Could not load image: ${url}`));
      img.src = url;
    });
    imageCache.set(url, promise);
  }
  return promise;
}

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8001";

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

const MARGIN = 14;
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM_LIMIT = PAGE_HEIGHT - 20;

type RGB = [number, number, number];
const INK: RGB = [28, 40, 33];
const MUTED: RGB = [100, 114, 106];
const FOREST_DARK: RGB = [15, 44, 26];
const FOREST: RGB = [26, 77, 46];
const TABLE_HEAD: RGB = [42, 110, 72];
const ACCENT: RGB = [224, 122, 95];
const ACCENT_SOFT: RGB = [244, 178, 152];
const PANEL: RGB = [238, 245, 239];
const ZEBRA: RGB = [247, 250, 247];
const RULE: RGB = [208, 220, 210];

type Line = { text: string; bold?: boolean; size?: number; color?: RGB };

function lh(size: number) {
  return size * 0.47;
}

function measure(doc: jsPDF, lines: Line[], width: number): number {
  let h = 0;
  for (const l of lines) {
    if (!l.text) continue;
    const size = l.size ?? 9;
    doc.setFont("helvetica", l.bold ? "bold" : "normal");
    doc.setFontSize(size);
    h += doc.splitTextToSize(l.text, width).length * lh(size);
  }
  return h;
}

/** Draws lines starting with their first baseline at y; returns the next y. */
function draw(doc: jsPDF, x: number, y: number, width: number, lines: Line[]): number {
  let cy = y;
  for (const l of lines) {
    if (!l.text) continue;
    const size = l.size ?? 9;
    doc.setFont("helvetica", l.bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...(l.color ?? INK));
    const wrapped = doc.splitTextToSize(l.text, width);
    doc.text(wrapped, x, cy);
    cy += wrapped.length * lh(size);
  }
  doc.setTextColor(...INK);
  return cy;
}

function label(doc: jsPDF, text: string, x: number, y: number, color: RGB = TABLE_HEAD) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...color);
  doc.text(text.toUpperCase(), x, y, { charSpace: 0.25 });
  doc.setTextColor(...INK);
}

// ---------------------------------------------------------------------------
// Public document-building API
// ---------------------------------------------------------------------------

export interface InvoiceItem {
  name: string;
  description?: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  /** Whether tax applies to this line (default true) -- lets a flat tax
   * rate apply only to taxable items, e.g. GST on physical kits but not a
   * facilitation/service fee within the same document. */
  taxable?: boolean;
}

export interface InvoiceBillTo {
  name: string;
  companyName?: string;
  attn?: string;
  address?: string;
  phone?: string;
  email?: string;
  gstin?: string;
}

export interface InvoiceActivity {
  name?: string;
  participants?: string;
  date?: Date;
  timing?: string;
}

export interface InvoiceDocumentOptions {
  documentType: "INVOICE" | "QUOTATION";
  documentNumber: string;
  date: Date;
  validUntil?: Date;
  /** Invoices: payment due date, printed in the details panel. */
  dueDate?: Date;
  /** Invoices: amount already received -- the total bar then shows the balance due. */
  amountPaid?: number;
  paymentMethod?: string;
  statusLabel?: string;
  billTo: InvoiceBillTo;
  activity?: InvoiceActivity;
  items: InvoiceItem[];
  taxRate: number;
  taxLabel?: string;
  roundingAdjustment?: number;
  notes?: string;
  /** "What's included" panel under the totals: a heading plus one bullet per line. */
  inclusionsTitle?: string;
  inclusions?: string;
  preparedBy?: string;
  preparedByTitle?: string;
  /** Per-document Terms & Conditions override. Falls back to the business
   * profile's default terms (Admin > Settings) when not given. */
  terms?: string;
}

export async function buildInvoicePdf(
  business: BusinessProfile,
  opts: InvoiceDocumentOptions,
): Promise<jsPDF> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const company = business.company_name || "Arka Greens";
  const isInvoice = opts.documentType === "INVOICE";
  doc.setProperties({ title: `${opts.documentType} ${opts.documentNumber}`, author: company });

  const [whiteLogo, colourLogo] = await Promise.all([
    loadImage(logoLockupWhite).catch(() => null),
    loadImage(logoLockup).catch(() => null),
  ]);

  let y = 0;

  // --- Header band -------------------------------------------------------------
  doc.setFillColor(...FOREST_DARK);
  doc.rect(0, 0, PAGE_WIDTH, 42, "F");
  doc.setFillColor(...ACCENT);
  doc.rect(0, 42, PAGE_WIDTH, 1.3, "F");

  if (whiteLogo) {
    const h = 21;
    doc.addImage(whiteLogo.dataUrl, "PNG", MARGIN - 2, 10.5, h * whiteLogo.aspectRatio, h);
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(252, 250, 248);
    doc.text(company.toUpperCase(), MARGIN, 24);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(252, 250, 248);
  doc.text(opts.documentType, PAGE_WIDTH - MARGIN, 19, { align: "right", charSpace: 0.6 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(205, 222, 210);
  doc.text(opts.documentNumber, PAGE_WIDTH - MARGIN, 26, { align: "right" });
  doc.text(formatLongDate(opts.date), PAGE_WIDTH - MARGIN, 31, { align: "right" });
  if (opts.statusLabel) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...ACCENT_SOFT);
    doc.text(opts.statusLabel.toUpperCase(), PAGE_WIDTH - MARGIN, 37, { align: "right", charSpace: 0.4 });
  }
  doc.setTextColor(...INK);

  // --- Business details strip ---------------------------------------------------
  y = 51;
  const strip = [
    business.address,
    [business.gstin ? `GSTIN: ${business.gstin}` : "", business.phone, business.email]
      .filter(Boolean)
      .join("   |   "),
  ].filter(Boolean);
  strip.forEach((t) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    const w = doc.splitTextToSize(t, CONTENT_WIDTH);
    doc.text(w, MARGIN, y);
    y += w.length * 3.8;
  });
  doc.setTextColor(...INK);
  y += strip.length ? 4 : 0;

  function newPage() {
    doc.addPage();
    doc.setFillColor(...FOREST_DARK);
    doc.rect(0, 0, PAGE_WIDTH, 11, "F");
    doc.setFillColor(...ACCENT);
    doc.rect(0, 11, PAGE_WIDTH, 0.8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(252, 250, 248);
    doc.text(company.toUpperCase(), MARGIN, 7, { charSpace: 0.3 });
    doc.setFont("helvetica", "normal");
    doc.text(`${opts.documentType}  ${opts.documentNumber}`, PAGE_WIDTH - MARGIN, 7, { align: "right" });
    doc.setTextColor(...INK);
    y = 20;
  }
  function ensure(height: number) {
    if (y + height > BOTTOM_LIMIT) newPage();
  }

  // --- Two info panels -------------------------------------------------------------
  const panelGap = 4;
  const panelW = (CONTENT_WIDTH - panelGap) / 2;
  const pad = 5;
  const innerW = panelW - pad * 2 - 1;

  const b = opts.billTo;
  const leftLines: Line[] = [
    { text: b.name, bold: true, size: 11 },
    ...(b.companyName ? [{ text: b.companyName, size: 9 }] : []),
    ...(b.attn ? [{ text: `Attn: ${b.attn}`, size: 9 }] : []),
    ...(b.address ? [{ text: b.address, size: 9 }] : []),
    ...(b.phone ? [{ text: `Mobile: ${b.phone}`, size: 9 }] : []),
    ...(b.email ? [{ text: b.email, size: 9 }] : []),
    ...(b.gstin ? [{ text: `GSTIN: ${b.gstin}`, size: 9 }] : []),
  ];

  const act = opts.activity;
  const hasActivity = Boolean(act && (act.name || act.participants || act.date || act.timing));
  const rightLines: Line[] = hasActivity
    ? [
        ...(act!.name ? [{ text: act!.name, bold: true, size: 11 } as Line] : []),
        ...(act!.participants ? [{ text: act!.participants, size: 9 } as Line] : []),
        ...(act!.date ? [{ text: `Date: ${formatLongDate(act!.date)}`, size: 9 } as Line] : []),
        ...(act!.timing ? [{ text: `Timing: ${act!.timing}`, size: 9 } as Line] : []),
      ]
    : [
        { text: `${isInvoice ? "Issued" : "Date"}: ${formatLongDate(opts.date)}`, size: 9 },
        ...(opts.statusLabel ? [{ text: `Status: ${opts.statusLabel}`, size: 9 }] : []),
      ];
  if (opts.validUntil) {
    rightLines.push({ text: `Valid until: ${formatLongDate(opts.validUntil)}`, size: 9 });
  }
  if (opts.dueDate) {
    rightLines.push({ text: `Due date: ${formatLongDate(opts.dueDate)}`, size: 9, bold: true });
  }

  const labelH = 8;
  const panelH = Math.max(measure(doc, leftLines, innerW), measure(doc, rightLines, innerW)) + labelH + pad + 1;
  const panels: [number, string, Line[]][] = [
    [MARGIN, isInvoice ? "Bill to" : "Prepared for", leftLines],
    [MARGIN + panelW + panelGap, hasActivity ? "Activity" : isInvoice ? "Invoice details" : "Quotation details", rightLines],
  ];
  panels.forEach(([x, title, lines]) => {
    doc.setFillColor(...PANEL);
    doc.rect(x, y, panelW, panelH, "F");
    doc.setFillColor(...FOREST);
    doc.rect(x, y, 1.1, panelH, "F");
    label(doc, title, x + pad + 1, y + 6);
    draw(doc, x + pad + 1, y + labelH + 3, innerW, lines);
  });
  y += panelH + 7;

  // --- Items table ----------------------------------------------------------------
  const cw = [90, 30, 30, 32];
  const cx = [MARGIN, MARGIN + cw[0], MARGIN + cw[0] + cw[1], MARGIN + cw[0] + cw[1] + cw[2]];
  const heads = ["Service / Product", "Qty", "Rate", "Amount"];

  function tableHead() {
    doc.setFillColor(...TABLE_HEAD);
    doc.rect(MARGIN, y, CONTENT_WIDTH, 9, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    heads.forEach((h, i) => {
      const right = i === 3;
      doc.text(h.toUpperCase(), right ? cx[i] + cw[i] - 4 : cx[i] + 4, y + 6, {
        align: right ? "right" : "left",
        charSpace: 0.25,
      });
    });
    doc.setTextColor(...INK);
    y += 9;
  }
  tableHead();

  opts.items.forEach((item, i) => {
    const descLines: Line[] = [
      { text: item.name, bold: true, size: 9.5 },
      ...(item.description ? [{ text: item.description, size: 8.5, color: MUTED }] : []),
    ];
    const qtyLines: Line[] = [{ text: `${item.quantity} ${item.unit}`.trim(), size: 9 }];
    const rateLines: Line[] = [
      { text: formatAmount(item.unitPrice), size: 9 },
      ...(item.unit && item.quantity !== 1 ? [{ text: `per ${item.unit}`, size: 7.5, color: MUTED }] : []),
    ];
    const rowH =
      Math.max(
        measure(doc, descLines, cw[0] - 8),
        measure(doc, qtyLines, cw[1] - 6),
        measure(doc, rateLines, cw[2] - 6),
      ) + 7;

    if (y + rowH > BOTTOM_LIMIT - 10) {
      newPage();
      tableHead();
    }
    if (i % 2 === 1) {
      doc.setFillColor(...ZEBRA);
      doc.rect(MARGIN, y, CONTENT_WIDTH, rowH, "F");
    }
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, y + rowH, MARGIN + CONTENT_WIDTH, y + rowH);

    draw(doc, cx[0] + 4, y + 6, cw[0] - 8, descLines);
    draw(doc, cx[1] + 4, y + 6, cw[1] - 6, qtyLines);
    draw(doc, cx[2] + 4, y + 6, cw[2] - 6, rateLines);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text(formatAmount(item.unitPrice * item.quantity), cx[3] + cw[3] - 4, y + 6, { align: "right" });
    y += rowH;
  });
  y += 6;

  // --- Totals -----------------------------------------------------------------------
  const subtotal = opts.items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
  const taxable = opts.items
    .filter((it) => it.taxable !== false)
    .reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
  const tax = taxable * (opts.taxRate / 100);
  const rounding = opts.roundingAdjustment ?? 0;
  const total = subtotal + tax + rounding;

  const paid = isInvoice ? Math.min(Math.max(opts.amountPaid ?? 0, 0), total) : 0;
  const balance = total - paid;
  const sumRows: [string, string][] = [["Subtotal", formatAmount(subtotal)]];
  if (opts.taxRate > 0) sumRows.push([opts.taxLabel ?? `GST @ ${opts.taxRate}%`, formatAmount(tax)]);
  if (rounding !== 0) {
    sumRows.push(["Rounding adjustment", `${rounding < 0 ? "(-) " : ""}${formatAmount(Math.abs(rounding))}`]);
  }

  if (paid > 0) {
    sumRows.push(["Invoice total", formatAmount(total)]);
    sumRows.push([
      opts.paymentMethod ? `Amount paid (${opts.paymentMethod})` : "Amount paid",
      `(-) ${formatAmount(paid)}`,
    ]);
  }

  ensure(sumRows.length * 6.5 + 40);
  const sumW = 86;
  const sumX = MARGIN + CONTENT_WIDTH - sumW;
  sumRows.forEach(([k, v]) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(k, sumX, y + 4);
    doc.setTextColor(...INK);
    doc.text(v, sumX + sumW, y + 4, { align: "right" });
    y += 6.5;
  });
  y += 2;

  doc.setFillColor(...FOREST_DARK);
  doc.rect(MARGIN, y, CONTENT_WIDTH, 16, "F");
  doc.setFillColor(...ACCENT);
  doc.rect(MARGIN, y, 1.6, 16, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(252, 250, 248);
  doc.text(
    isInvoice ? (paid > 0 ? "BALANCE DUE" : "TOTAL AMOUNT DUE") : "TOTAL PAYABLE",
    MARGIN + 7,
    y + 9.8,
    { charSpace: 0.4 },
  );
  doc.setFontSize(17);
  doc.text(formatAmount(isInvoice ? balance : total), MARGIN + CONTENT_WIDTH - 6, y + 10.5, { align: "right" });
  doc.setTextColor(...INK);
  y += 16 + 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  const inWords = "Amount in words:";
  doc.text(inWords, MARGIN, y);
  const inWordsW = doc.getTextWidth(inWords) + 2;
  doc.setFont("helvetica", "normal");
  const words = doc.splitTextToSize(`Rupees ${numberToIndianWords(total)} Only.`, CONTENT_WIDTH - inWordsW);
  doc.text(words, MARGIN + inWordsW, y);
  doc.setTextColor(...INK);
  y += words.length * 4.2 + 6;

  // --- What's included (e.g. contents of a kit, scope of a session) ---------------
  const bullets = (opts.inclusions ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (bullets.length > 0) {
    const colTextW = (CONTENT_WIDTH - 10 - 8) / 2 - 5;
    const half = Math.ceil(bullets.length / 2);
    const columns = [bullets.slice(0, half), bullets.slice(half)];
    const colHeights = columns.map((col) =>
      col.reduce((h, t) => h + measure(doc, [{ text: t, size: 9 }], colTextW) + 1.4, 0),
    );
    const panelHeight = 17 + Math.max(...colHeights) + 2;
    ensure(panelHeight + 4);
    doc.setFillColor(...PANEL);
    doc.rect(MARGIN, y, CONTENT_WIDTH, panelHeight, "F");
    doc.setFillColor(...ACCENT);
    doc.rect(MARGIN, y, 1.1, panelHeight, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...FOREST);
    doc.text(opts.inclusionsTitle || "What is included", MARGIN + 7, y + 8);
    doc.setTextColor(...INK);
    columns.forEach((col, ci) => {
      let cy = y + 15;
      const x = MARGIN + 7 + ci * (colTextW + 13);
      col.forEach((t) => {
        doc.setFillColor(...ACCENT);
        doc.circle(x + 0.8, cy - 1.1, 0.7, "F");
        cy = draw(doc, x + 4, cy, colTextW, [{ text: t, size: 9 }]) + 1.4;
      });
    });
    y += panelHeight + 8;
  }

  // --- Notes / Payment / Terms (two per row) --------------------------------------
  const blocks: { title: string; text: string }[] = [];
  if (opts.notes) blocks.push({ title: isInvoice ? "Notes" : "Quote notes", text: opts.notes });
  if (!isInvoice && opts.taxRate > 0) {
    blocks.push({
      title: "GST",
      text: `GST at ${opts.taxRate}% is added on the taxable items as shown in the totals. The applicable tax breakup will appear on the invoice.`,
    });
  }
  if (opts.preparedBy) {
    blocks.push({
      title: "Prepared by",
      text: [opts.preparedBy, opts.preparedByTitle].filter(Boolean).join("\n"),
    });
  }
  if (isInvoice && (business.bank_name || business.bank_account_number)) {
    blocks.push({
      title: "Payment details",
      text: [
        business.bank_name && `Bank: ${business.bank_name}`,
        business.bank_account_number && `Account no: ${business.bank_account_number}`,
        business.bank_ifsc && `IFSC: ${business.bank_ifsc}`,
      ]
        .filter(Boolean)
        .join("\n"),
    });
  }
  const terms = opts.terms || business.terms;
  if (terms) blocks.push({ title: "Terms & conditions", text: terms });

  const signature = await loadImage(
    business.signature_url ? `${API_URL}${business.signature_url}` : defaultSignature,
  ).catch(() => null);
  const sigRight = PAGE_WIDTH - MARGIN;
  const SIG_HEIGHT = 33;

  function drawSignature(top: number) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    doc.text(`For ${company}`, sigRight, top + 3, { align: "right" });
    if (signature) {
      const w = 34;
      doc.addImage(signature.dataUrl, "PNG", sigRight - w, top + 5, w, w / signature.aspectRatio);
    }
    doc.setDrawColor(...INK);
    doc.setLineWidth(0.3);
    doc.line(sigRight - 55, top + 27, sigRight, top + 27);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text("Authorized Signatory", sigRight, top + 32, { align: "right" });
    doc.setTextColor(...INK);
  }

  const colW = (CONTENT_WIDTH - 8) / 2;
  let signed = false;
  for (let i = 0; i < blocks.length; i += 2) {
    const row = blocks.slice(i, i + 2);
    const heights = row.map((bl) => measure(doc, [{ text: bl.text, size: 8.5 }], colW));
    // A last row with one block leaves the right column free for the signature.
    const withSignature = i + 2 >= blocks.length && row.length === 1;
    const rowHeight = Math.max(Math.max(...heights) + 9, withSignature ? SIG_HEIGHT + 2 : 0);
    ensure(rowHeight);
    row.forEach((bl, j) => {
      const x = MARGIN + j * (colW + 8);
      label(doc, bl.title, x, y, MUTED);
      draw(doc, x, y + 5, colW, [{ text: bl.text, size: 8.5, color: MUTED }]);
    });
    if (withSignature) {
      drawSignature(y - 2);
      signed = true;
    }
    y += rowHeight;
  }

  if (!signed) {
    if (y + 4 + SIG_HEIGHT > PAGE_HEIGHT - 16) newPage();
    drawSignature(Math.max(y + 2, PAGE_HEIGHT - 62));
  }

  // --- Watermark + footer on every page -------------------------------------------
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    if (colourLogo) {
      const w = 150;
      const h = w / colourLogo.aspectRatio;
      doc.saveGraphicsState();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const GState = (doc as any).GState;
      doc.setGState(new GState({ opacity: 0.05 }));
      doc.addImage(colourLogo.dataUrl, "PNG", (PAGE_WIDTH - w) / 2, (PAGE_HEIGHT - h) / 2 + 12, w, h);
      doc.restoreGraphicsState();
    }
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, PAGE_HEIGHT - 13, MARGIN + CONTENT_WIDTH, PAGE_HEIGHT - 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(
      [company, business.phone, business.email, "arkagreens.com"].filter(Boolean).join("   |   "),
      MARGIN,
      PAGE_HEIGHT - 8,
    );
    doc.text(`Page ${p} of ${pages}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 8, { align: "right" });
  }
  doc.setTextColor(...INK);

  return doc;
}
