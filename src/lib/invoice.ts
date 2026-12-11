import { jsPDF } from "jspdf";
import type { BusinessProfile } from "@/lib/api";
import logoLockup from "@/assets/logo-lockup.png";
import defaultSignature from "@/assets/default-signature.png";

// jsPDF's bundled fonts (Helvetica) don't include a Rupee glyph -- "Rs." avoids
// tofu boxes in the generated PDF. Same convention the backend's email
// notifications already use (see backend/app/routers/orders.py).
function formatAmount(value: number) {
  const isWhole = Math.round(value * 100) % 100 === 0;
  return `Rs. ${value.toLocaleString("en-IN", {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: Date) {
  const dd = String(value.getDate()).padStart(2, "0");
  const mm = String(value.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${value.getFullYear()}`;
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
// Layout constants
// ---------------------------------------------------------------------------

const MARGIN = 15;
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

const BRAND_GREEN: [number, number, number] = [27, 94, 53];
const LABEL_BG: [number, number, number] = [230, 240, 230];
const BORDER_COLOR: [number, number, number] = [190, 205, 190];

type Line = { text: string; bold?: boolean; size?: number; color?: [number, number, number] };

function lineHeightMm(sizePt: number) {
  return sizePt * 0.42;
}

function measureBlock(doc: jsPDF, lines: Line[], maxWidth: number): number {
  let height = 0;
  for (const line of lines) {
    if (!line.text) continue;
    const size = line.size ?? 9;
    doc.setFont("helvetica", line.bold ? "bold" : "normal");
    doc.setFontSize(size);
    const wrapped = doc.splitTextToSize(line.text, maxWidth);
    height += wrapped.length * lineHeightMm(size);
  }
  return height;
}

function drawBlock(doc: jsPDF, x: number, y: number, maxWidth: number, lines: Line[]): number {
  let cursorY = y;
  for (const line of lines) {
    if (!line.text) continue;
    const size = line.size ?? 9;
    doc.setFont("helvetica", line.bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...(line.color ?? [30, 30, 30]));
    const wrapped = doc.splitTextToSize(line.text, maxWidth);
    doc.text(wrapped, x, cursorY);
    cursorY += wrapped.length * lineHeightMm(size);
  }
  doc.setTextColor(30, 30, 30);
  return cursorY;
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
  statusLabel?: string;
  billTo: InvoiceBillTo;
  activity?: InvoiceActivity;
  items: InvoiceItem[];
  taxRate: number;
  taxLabel?: string;
  roundingAdjustment?: number;
  notes?: string;
  /** Per-document Terms & Conditions override. Falls back to the business
   * profile's default terms (Admin > Settings) when not given. */
  terms?: string;
}

export async function buildInvoicePdf(
  business: BusinessProfile,
  opts: InvoiceDocumentOptions,
): Promise<jsPDF> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = MARGIN;

  // --- Header: centered logo + letterhead ---------------------------------
  try {
    const logo = await loadImage(logoLockup);
    const logoWidth = 65;
    const logoHeight = logoWidth / logo.aspectRatio;
    doc.addImage(logo.dataUrl, "PNG", (PAGE_WIDTH - logoWidth) / 2, y, logoWidth, logoHeight);
    y += logoHeight + 4;
  } catch {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(...BRAND_GREEN);
    doc.text(business.company_name || "Business Name", PAGE_WIDTH / 2, y, { align: "center" });
    doc.setTextColor(30, 30, 30);
    y += 8;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const contactLine = [
    business.gstin ? `GSTIN: ${business.gstin}` : "",
    business.phone ? `Mobile: ${business.phone}` : "",
  ]
    .filter(Boolean)
    .join("  |  ");
  if (contactLine) {
    doc.text(contactLine, PAGE_WIDTH / 2, y, { align: "center" });
    y += 4;
  }
  if (business.address) {
    const addressLines = doc.splitTextToSize(business.address, CONTENT_WIDTH);
    doc.text(addressLines, PAGE_WIDTH / 2, y, { align: "center" });
    y += addressLines.length * 3.8;
  }

  y += 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...BRAND_GREEN);
  doc.text(opts.documentType, PAGE_WIDTH / 2, y, { align: "center" });
  doc.setTextColor(30, 30, 30);
  y += 9;

  // --- Info grid: No./Date row + Bill-To/Activity row ----------------------
  const col = [30, 60, 25, 65];
  const colX = [MARGIN, MARGIN + col[0], MARGIN + col[0] + col[1], MARGIN + col[0] + col[1] + col[2]];
  const cellPad = 2.5;

  function drawCell(x: number, cy: number, w: number, h: number, shaded: boolean) {
    doc.setDrawColor(...BORDER_COLOR);
    if (shaded) {
      doc.setFillColor(...LABEL_BG);
      doc.rect(x, cy, w, h, "FD");
    } else {
      doc.rect(x, cy, w, h);
    }
  }

  const row1Height = 9;
  drawCell(colX[0], y, col[0], row1Height, true);
  drawCell(colX[1], y, col[1], row1Height, false);
  drawCell(colX[2], y, col[2], row1Height, true);
  drawCell(colX[3], y, col[3], row1Height, false);
  drawBlock(doc, colX[0] + cellPad, y + 6, col[0] - cellPad * 2, [
    { text: opts.documentType === "INVOICE" ? "Invoice No." : "Quotation No.", bold: true, size: 8.5 },
  ]);
  drawBlock(doc, colX[1] + cellPad, y + 6, col[1] - cellPad * 2, [{ text: opts.documentNumber, size: 8.5 }]);
  drawBlock(doc, colX[2] + cellPad, y + 6, col[2] - cellPad * 2, [{ text: "Date", bold: true, size: 8.5 }]);
  drawBlock(doc, colX[3] + cellPad, y + 6, col[3] - cellPad * 2, [{ text: formatDate(opts.date), size: 8.5 }]);
  y += row1Height;

  const billLines: Line[] = [
    { text: opts.billTo.name, bold: true, size: 9 },
    ...(opts.billTo.attn ? [{ text: `Attn: ${opts.billTo.attn}`, size: 8.5 } as Line] : []),
    ...(opts.billTo.companyName ? [{ text: opts.billTo.companyName, size: 8.5 } as Line] : []),
    ...(opts.billTo.phone ? [{ text: `Mobile: ${opts.billTo.phone}`, size: 8.5 } as Line] : []),
    ...(opts.billTo.email ? [{ text: opts.billTo.email, size: 8.5 } as Line] : []),
    ...(opts.billTo.gstin ? [{ text: `GSTIN: ${opts.billTo.gstin}`, size: 8.5 } as Line] : []),
    ...(opts.billTo.address ? [{ text: opts.billTo.address, size: 8.5 } as Line] : []),
  ];
  const activity = opts.activity;
  const hasActivity = Boolean(
    activity && (activity.name || activity.participants || activity.date || activity.timing),
  );
  const activityLines: Line[] = hasActivity
    ? [
        ...(activity!.name ? [{ text: activity!.name, size: 8.5 } as Line] : []),
        ...(activity!.participants
          ? [{ text: activity!.participants, bold: true, size: 8.5 } as Line]
          : []),
        ...(activity!.date
          ? [{ text: `Activity Date: ${formatDate(activity!.date)}`, size: 8.5 } as Line]
          : []),
        ...(activity!.timing ? [{ text: `Timing: ${activity!.timing}`, size: 8.5 } as Line] : []),
      ]
    : opts.validUntil
      ? [{ text: `Valid Until: ${formatDate(opts.validUntil)}`, size: 8.5 }]
      : [];

  const billHeight = measureBlock(doc, billLines, col[1] - cellPad * 2);
  const activityHeight = measureBlock(doc, activityLines, col[3] - cellPad * 2);
  const row2Height = Math.max(billHeight, activityHeight) + cellPad * 2;

  drawCell(colX[0], y, col[0], row2Height, true);
  drawCell(colX[1], y, col[1], row2Height, false);
  drawCell(colX[2], y, col[2], row2Height, true);
  drawCell(colX[3], y, col[3], row2Height, false);
  drawBlock(doc, colX[0] + cellPad, y + 6, col[0] - cellPad * 2, [
    { text: opts.documentType === "INVOICE" ? "Bill To" : "Quotation To", bold: true, size: 8.5 },
  ]);
  drawBlock(doc, colX[1] + cellPad, y + cellPad + 3.2, col[1] - cellPad * 2, billLines);
  if (activityLines.length > 0) {
    drawBlock(doc, colX[2] + cellPad, y + 6, col[2] - cellPad * 2, [
      { text: hasActivity ? "Activity" : "Validity", bold: true, size: 8.5 },
    ]);
    drawBlock(doc, colX[3] + cellPad, y + cellPad + 3.2, col[3] - cellPad * 2, activityLines);
  }
  y += row2Height + 8;

  if (opts.statusLabel) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...BRAND_GREEN);
    doc.text(opts.statusLabel.toUpperCase(), PAGE_WIDTH - MARGIN, y - 4, { align: "right" });
    doc.setTextColor(30, 30, 30);
  }

  // --- Items table -----------------------------------------------------------
  const itemCol = [14, 76, 22, 32, 36];
  const itemColX = [
    MARGIN,
    MARGIN + itemCol[0],
    MARGIN + itemCol[0] + itemCol[1],
    MARGIN + itemCol[0] + itemCol[1] + itemCol[2],
    MARGIN + itemCol[0] + itemCol[1] + itemCol[2] + itemCol[3],
  ];
  const headers = ["Sl. No.", "Description", "Qty", "Rate", "Amount"];

  doc.setFillColor(...BRAND_GREEN);
  doc.rect(MARGIN, y, CONTENT_WIDTH, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  headers.forEach((h, i) => {
    const align = i >= 2 ? "right" : "left";
    const x = align === "right" ? itemColX[i] + itemCol[i] - 3 : itemColX[i] + 3;
    doc.text(h, x, y + 5.5, { align });
  });
  doc.setTextColor(30, 30, 30);
  y += 8;

  opts.items.forEach((item, i) => {
    const descLines: Line[] = [
      { text: item.name, bold: true, size: 9 },
      ...(item.description ? [{ text: item.description, size: 8, color: [90, 100, 90] as [number, number, number] }] : []),
    ];
    const descHeight = measureBlock(doc, descLines, itemCol[1] - 6);
    const rowHeight = Math.max(descHeight + 5, 9);

    if (y + rowHeight > PAGE_HEIGHT - 25) {
      doc.addPage();
      y = MARGIN;
    }

    doc.setDrawColor(...BORDER_COLOR);
    doc.rect(MARGIN, y, CONTENT_WIDTH, rowHeight);
    for (let c = 1; c < itemColX.length; c++) {
      doc.line(itemColX[c], y, itemColX[c], y + rowHeight);
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(String(i + 1), itemColX[0] + 3, y + 5.5);
    drawBlock(doc, itemColX[1] + 3, y + 5.5, itemCol[1] - 6, descLines);

    const qtyLabel = `${item.quantity} ${item.unit}`.trim();
    const rateLabel =
      item.unit && item.quantity !== 1
        ? `${formatAmount(item.unitPrice)} / ${item.unit}`
        : formatAmount(item.unitPrice);
    const amountLabel = formatAmount(item.unitPrice * item.quantity);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(qtyLabel, itemColX[3] - 3, y + 5.5, { align: "right" });
    doc.text(rateLabel, itemColX[4] - 3, y + 5.5, { align: "right" });
    doc.text(amountLabel, itemColX[4] + itemCol[4] - 3, y + 5.5, { align: "right" });

    y += rowHeight;
  });

  y += 6;

  // --- Totals box (right-aligned) ---------------------------------------------
  const subtotal = opts.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const taxableAmount = opts.items
    .filter((item) => item.taxable !== false)
    .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const taxAmount = taxableAmount * (opts.taxRate / 100);
  const rounding = opts.roundingAdjustment ?? 0;
  const total = subtotal + taxAmount + rounding;

  const totalsRows: { label: string; value: string; bold?: boolean }[] = [
    { label: "Subtotal", value: formatAmount(subtotal) },
  ];
  if (opts.taxRate > 0) {
    totalsRows.push({ label: opts.taxLabel ?? `GST @ ${opts.taxRate}%`, value: formatAmount(taxAmount) });
  }
  if (rounding !== 0) {
    totalsRows.push({
      label: "Rounding adjustment",
      value: `${rounding < 0 ? "(-) " : ""}${formatAmount(Math.abs(rounding))}`,
    });
  }
  totalsRows.push({ label: "Total Amount", value: formatAmount(total), bold: true });

  const totalsWidth = 85;
  const totalsX = MARGIN + CONTENT_WIDTH - totalsWidth;
  const totalsLabelWidth = 50;
  const rowH = 7;

  if (y + totalsRows.length * rowH > PAGE_HEIGHT - 40) {
    doc.addPage();
    y = MARGIN;
  }

  totalsRows.forEach((row) => {
    doc.setDrawColor(...BORDER_COLOR);
    if (row.bold) {
      doc.setFillColor(...LABEL_BG);
      doc.rect(totalsX, y, totalsWidth, rowH, "FD");
    } else {
      doc.rect(totalsX, y, totalsWidth, rowH);
    }
    doc.line(totalsX + totalsLabelWidth, y, totalsX + totalsLabelWidth, y + rowH);
    doc.setFont("helvetica", row.bold ? "bold" : "normal");
    doc.setFontSize(9);
    doc.text(row.label, totalsX + 3, y + 5);
    doc.text(row.value, totalsX + totalsWidth - 3, y + 5, { align: "right" });
    y += rowH;
  });

  y += 7;

  // --- Amount in words -------------------------------------------------------
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Amount in Words:", MARGIN, y);
  const wordsWidth = doc.getTextWidth("Amount in Words: ");
  doc.setFont("helvetica", "normal");
  const amountWords = `Rupees ${numberToIndianWords(total)} Only.`;
  const wrappedWords = doc.splitTextToSize(amountWords, CONTENT_WIDTH - wordsWidth);
  doc.text(wrappedWords, MARGIN + wordsWidth + 1, y);
  y += wrappedWords.length * 4.3 + 6;

  // --- Notes -------------------------------------------------------------------
  if (opts.notes) {
    if (y > PAGE_HEIGHT - 50) {
      doc.addPage();
      y = MARGIN;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("Notes:", MARGIN, y);
    const notesWidth = doc.getTextWidth("Notes: ");
    doc.setFont("helvetica", "normal");
    const wrappedNotes = doc.splitTextToSize(opts.notes, CONTENT_WIDTH - notesWidth);
    doc.text(wrappedNotes, MARGIN + notesWidth + 1, y);
    y += wrappedNotes.length * 4.3 + 6;
  }

  // --- Bank details (invoices only, when configured) --------------------------
  if (opts.documentType === "INVOICE" && (business.bank_name || business.bank_account_number)) {
    if (y > PAGE_HEIGHT - 50) {
      doc.addPage();
      y = MARGIN;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("Payment Details", MARGIN, y);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    if (business.bank_name) {
      doc.text(`Bank: ${business.bank_name}`, MARGIN, y);
      y += 4.3;
    }
    if (business.bank_account_number) {
      doc.text(`Account No: ${business.bank_account_number}`, MARGIN, y);
      y += 4.3;
    }
    if (business.bank_ifsc) {
      doc.text(`IFSC: ${business.bank_ifsc}`, MARGIN, y);
      y += 4.3;
    }
    y += 3;
  }

  // --- Terms & Conditions ---------------------------------------------------------
  const effectiveTerms = opts.terms || business.terms;
  if (effectiveTerms) {
    if (y > PAGE_HEIGHT - 50) {
      doc.addPage();
      y = MARGIN;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("Terms & Conditions", MARGIN, y);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const wrappedTerms = doc.splitTextToSize(effectiveTerms, CONTENT_WIDTH);
    doc.text(wrappedTerms, MARGIN, y);
    y += wrappedTerms.length * 3.8 + 6;
  }

  // --- Signature block ----------------------------------------------------------
  const signatureY = Math.max(y + 10, PAGE_HEIGHT - 55);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(`For ${business.company_name || "Arka Greens"}`, PAGE_WIDTH - MARGIN, signatureY, {
    align: "right",
  });

  // Uploaded signature (Admin > Settings) takes priority; falls back to the
  // bundled default signature so every document has one without requiring
  // an upload first. Admins can still override it anytime.
  try {
    const signatureSrc = business.signature_url
      ? `${API_URL}${business.signature_url}`
      : defaultSignature;
    const signature = await loadImage(signatureSrc);
    const sigWidth = 32;
    const sigHeight = sigWidth / signature.aspectRatio;
    doc.addImage(
      signature.dataUrl,
      "PNG",
      PAGE_WIDTH - MARGIN - sigWidth,
      signatureY + 2,
      sigWidth,
      sigHeight,
    );
  } catch {
    // Fall through to the plain text-only signature block below.
  }

  doc.setFont("helvetica", "normal");
  doc.text("Authorized Signatory", PAGE_WIDTH - MARGIN, signatureY + 18, { align: "right" });

  // --- Footer --------------------------------------------------------------------
  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text(
    "This is a computer-generated document and does not require a signature.",
    MARGIN,
    PAGE_HEIGHT - 10,
  );
  doc.setTextColor(30, 30, 30);

  return doc;
}
