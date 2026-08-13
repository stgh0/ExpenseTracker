import Papa from "papaparse";
import { PDFParse } from "pdf-parse";

/**
 * Statement / UPI-app import pipeline.
 *
 * Supports text-based formats commonly exported or downloaded in India:
 *  - Generic CSV/TSV: first row headers; detects amount + debit/credit columns
 *  - SBI / HDFC / ICICI / Axis CSV exports (comma-separated)
 *  - Paytm / Google Pay / PhonePe UPI transaction CSV exports
 *  - Plain text extraction from text-based bank PDF statements
 *
 * All amounts are parsed positive; direction inferred from a "Dr/Cr" column or
 * sign, or from credit-vs-debit column pairs.
 */

export type PaymentMethodHint = "upi" | "bank_transfer" | "card" | "cash" | "other";

export interface ParsedEntry {
  /** ISO date YYYY-MM-DD (best-effort) */
  date: string;
  amount: string;
  type: "debit" | "credit";
  description: string;
  source: string;
  paymentHint: PaymentMethodHint;
  /** Whether this row was parsed with confidence (user can still review) */
  confident: boolean;
}

export interface ParseResult {
  sourceName: string;
  entries: ParsedEntry[];
  skipped: number;
  notes: string[];
}

const YYYY_MM_DD = /^\d{4}-\d{2}-\d{2}$/;
const DD_MM_YYYY = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/;
const DD_MMM_YYYY = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{2,4})$/;

export function parseDate(raw: string): string | null {
  const s = (raw ?? "").trim().replace(/\s+/g, " ");
  if (!s) return null;
  if (YYYY_MM_DD.test(s)) return s;
  // For longer lines (e.g. PDF text rows), find the first date-like token
  const isoToken = /\b(\d{4}-\d{2}-\d{2})\b/.exec(s);
  if (isoToken) return isoToken[1];
  const firstToken = s.split(/\s+/)[0] ?? s;
  if (firstToken !== s) return parseDate(firstToken);
  const d = DD_MM_YYYY.exec(s);
  if (d) {
    const [, day, month, year] = d;
    const y = year.length === 2 ? `20${year}` : year;
    return `${y}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  const w = DD_MMM_YYYY.exec(s);
  if (w) {
    const months: Record<string, string> = {
      jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
      jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
    };
    const mon = months[w[2].toLowerCase().slice(0, 3)];
    if (mon) {
      const y = w[3].length === 2 ? `20${w[3]}` : w[3];
      return `${y}-${mon}-${w[1].padStart(2, "0")}`;
    }
  }
  return null;
}

/** Parse an amount string (handles ₹, commas, negative sign, (Cr) style) to a positive decimal string or null. */
export function parseAmount(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s || s === "-") return null;
  const clean = s.replace(/₹|Rs|INR|,| /g, "");
  const m = /^(-?\d+(?:\.\d{1,2})?)$/.exec(clean);
  if (!m) return null;
  const num = Number(m[1]);
  if (Number.isNaN(num) || num === 0) return null;
  return num.toFixed(2);
}

/** Is the raw value describing a credit (inflow)? */
export function isCredit(raw: string): boolean {
  const u = raw.toUpperCase();
  return u.includes("CR") || u.includes("CREDIT") || u.includes("RECEIVED") || u.includes("REFUND") || u.startsWith("+");
}

/** Detect which column headers map to date / amount / description / credit / debit. */
interface ColMap {
  date: number | null;
  amount: number | null;
  debit: number | null;
  credit: number | null;
  typeCol: number | null;
  description: number[];
}

function classifyCols(headers: string[]): ColMap {
  const lower = headers.map((h, i) => [h.toLowerCase(), i] as const);
  const find = (re: RegExp, exclude: RegExp | null = null) =>
    lower.find(([h, i]) => re.test(h) && (!exclude || !exclude.test(h)))?.[1] ?? null;

  const date = find(/\bdate\b|\btxn|transact/);
  const amount = find(/^(amount|amt)\b/);
  const debit = find(/\bdebit\b|\bwithdraw|^\-|expense/);
  const credit = find(/\bcredit\b|deposit|income|\+/, debit === null ? null : /debit/);
  const typeCol = find(/^(type|txn type|nature)\b|transaction type/);
  const description = lower
    .filter(([h]) => /desc|particular|narration|remark|title|detail|counterparty|beneficiar|merchant|store|upi|mode/i.test(h))
    .map(([, i]) => i);
  return { date, amount, debit, credit, typeCol, description };
}

const UPI_HINTS: RegExp = /upi|paytm|gpay|phonepe|googl|razorpay|pay|cashfree|imps|neft|rtgs/i;
const BANK_HINTS: RegExp = /neft|rtgs|imps|cheque|check|bank transfer|wire/i;

function describeJoin(cells: string[], descCols: number[]): string {
  if (descCols.length) {
    const parts = descCols.map(i => (cells[i] ?? "").trim()).filter(Boolean);
    if (parts.length) return parts.join(" · ");
  }
  return cells.filter((c, i) => {
    const t = c.trim().toLowerCase();
    return t && t !== "-" && t.length > 1;
  }).join(" · ");
}

/** Guess payment hint from the row text. */
function hintFromRow(cells: string[]): PaymentMethodHint {
  const joined = cells.join(" ");
  if (UPI_HINTS.test(joined)) return "upi";
  if (BANK_HINTS.test(joined)) return "bank_transfer";
  if (/visa|mastercard|credit card|debit card|card payment/i.test(joined)) return "card";
  if (/cash withdrawal|atm/i.test(joined)) return "cash";
  return "other";
}

export function parseCsvText(text: string, fileName = "statement.csv"): ParseResult {
  const notes: string[] = [];
  const entries: ParsedEntry[] = [];
  let skipped = 0;

  const result = Papa.parse(text, {
    skipEmptyLines: true,
    delimitersToGuess: [",", "\t", ";", "|"],
  });
  const rows = result.data as string[][];
  if (!rows.length) return { sourceName: "CSV", entries: [], skipped: 0, notes: ["File appears to be empty."] };

  // Find the header row (first row with several distinct text cells)
  let headerIdx = 0;
  for (let i = 0; i < Math.min(rows.length, 8); i++) {
    const nonEmpty = rows[i].filter(c => String(c).trim()).length;
    if (nonEmpty >= 3) {
      headerIdx = i;
      break;
    }
  }
  const headers = rows[headerIdx].map(h => String(h));
  const cols = classifyCols(headers);
  if (cols.date === null && cols.amount === null && cols.debit === null) {
    return {
      sourceName: "CSV",
      entries: [],
      skipped: rows.length,
      notes: ["Could not detect date or amount columns. Expected columns like Date, Amount, Debit/Credit, Description, Narration, or UPI fields."],
    };
  }

  const sourceName = detectSourceName(fileName, headers);
  notes.push(`Detected format: ${sourceName}. Review each row before posting.`);

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const cells = rows[i].map(c => String(c ?? ""));
    // Skip totals/footer rows
    const joined = cells.join(" ").toLowerCase();
    if (/opening balance|closing balance|total|cr\b.{0,6}\bdr\b/i.test(joined)) {
      skipped++;
      continue;
    }

    const date = cols.date !== null ? parseDate(cells[cols.date] ?? "") : null;
    const amountCell = cols.amount !== null ? cells[cols.amount] : "";
    const debitCell = cols.debit !== null ? cells[cols.debit] : "";
    const creditCell = cols.credit !== null ? cells[cols.credit] : "";

    let amount: string | null = null;
    let type: "debit" | "credit" = "debit";

    if (cols.amount !== null) {
      const raw = String(amountCell).trim();
      if (/^-/.test(raw)) {
        // Signed column: negative = outflow (debit)
        type = "debit";
        const m = /^(-?\d+(?:\.\d{1,2})?)$/.exec(raw.replace(/₹|Rs|INR|,| /g, ""));
        if (m && Number(m[1]) !== 0) amount = Math.abs(Number(m[1])).toFixed(2);
        else { skipped++; continue; }
      } else {
        const signed = /^(-?\d+(?:\.\d{1,2})?)$/.exec(raw.replace(/₹|Rs|INR|,| /g, ""));
        if (signed && Number(signed[1]) !== 0) {
          const val = Number(signed[1]);
          amount = Math.abs(val).toFixed(2);
          // Signed single-column convention: negative = outflow (debit), positive = inflow (credit)
          type = val < 0 ? "debit" : "credit";
        } else {
          amount = parseAmount(amountCell);
          if (amount === null) {
            if (/^\(|\(.*cr.*\)/i.test(raw)) type = "debit";
            else if (cols.debit !== null) {
              amount = parseAmount(debitCell) ?? parseAmount(creditCell);
            } else if (cols.credit !== null) {
              amount = parseAmount(creditCell);
            } else {
              skipped++; continue;
            }
          }
          if (isCredit(raw)) type = "credit";
        }
      }
      if (cols.typeCol !== null) {
        const tv = (cells[cols.typeCol] ?? "").trim().toLowerCase();
        if (/^(credit|cr|inflow|received)\b/i.test(tv)) type = "credit";
        else if (/^(debit|dr|outflow|paid)\b/i.test(tv)) type = "debit";
      }
    } else if (cols.debit !== null && cols.credit !== null) {
      amount = parseAmount(debitCell) ?? parseAmount(creditCell);
      if (amount === null) {
        const neg = parseAmount(cells[cols.debit]!.startsWith("-") ? cells[cols.debit] : `-${cells[cols.debit]}`);
        if (neg) {
          amount = neg;
          type = "credit";
        } else {
          skipped++;
          continue;
        }
      } else {
        type = debitCell ? "debit" : "credit";
      }
    } else {
      skipped++;
      continue;
    }

    if (amount === null) {
      skipped++;
      continue;
    }

    let description = describeJoin(cells, cols.description);
    // Drop the date and amount themselves from the description if they appear verbatim
    description = description
      .replace(/\b\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}\b/g, "")
      .replace(/\b\d{4}[/\-]\d{2}[/\-]\d{2}\b/g, "")
      .replace(new RegExp(`\\b${amount}\\b`, "g"), "")
      .replace(/\s{2,}/g, " ")
      .trim()
      .slice(0, 255) || "Imported entry";

    const confident = date !== null && amount !== null;
    entries.push({
      date: date ?? todayISO(),
      amount,
      type,
      description,
      source: sourceName,
      paymentHint: hintFromRow(cells),
      confident,
    });
  }

  return { sourceName, entries, skipped, notes };
}

function detectSourceName(fileName: string, headers: string[]): string {
  const f = fileName.toLowerCase();
  if (/sbi|state bank/i.test(f) || /sbi/i.test(headers.join(" "))) return "SBI Bank";
  if (/hdfc/i.test(f)) return "HDFC Bank";
  if (/icici/i.test(f)) return "ICICI Bank";
  if (/axis/i.test(f)) return "Axis Bank";
  if (/kotak/i.test(f)) return "Kotak Bank";
  if (/paytm/i.test(f) || /upi.*paytm/i.test(headers.join(" "))) return "Paytm UPI";
  if (/gpay|google pay|googlepay/i.test(f) || /google pay/i.test(headers.join(" "))) return "Google Pay UPI";
  if (/phonepe/i.test(f) || /phonepe/i.test(headers.join(" "))) return "PhonePe UPI";
  if (/upi/i.test(headers.join(" "))) return "UPI App";
  return "Bank / UPI Statement";
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Extract text from a text-based PDF using pdf-parse v2 (no temp file needed). */
export async function extractPdfText(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    return result.text ?? "";
  } finally {
    try { await parser.destroy(); } catch { /* ignore */ }
  }
}

/** Map a PDF statement's extracted text into candidate entries via simple line parsing. */
export function parsePdfStatement(text: string, fileName = "statement.pdf"): ParseResult {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const entries: ParsedEntry[] = [];
  let skipped = 0;

  for (const line of lines) {
    // Keep lines that look transactional: contain a parseable date AND a money amount
    const date = parseDate(line) ?? null;
    if (date === null) { skipped++; continue; }

    const m = line.match(/-?\d[\d,]*(?:\.\d{1,2})?/g);
    if (!m || !m.length) { skipped++; continue; }
    // Token candidates: real money values have decimals; year tokens (2026) also match
    // the magnitude filter, so prefer decimal tokens whenever present.
    const decimals = m.filter(v => v.includes(".")).filter(v => !Number.isNaN(Number(v.replace(/,/g, ""))));
    const numeric = decimals.length ? decimals : m.filter(v => {
      const n = Number(v.replace(/,/g, ""));
      return !Number.isNaN(n) && Math.abs(n) >= 10;
    });
    if (!numeric.length) { skipped++; continue; }

    // Signed amounts: negative value = outflow (debit); unsigned with Cr = inflow (credit)
    const negative = numeric.find(v => v.startsWith("-"));
    const amount: string = negative
      ? Math.abs(Number(negative.replace(/,/g, ""))).toFixed(2)
      : numeric.length >= 2
        ? Number(numeric[0].replace(/,/g, "")).toFixed(2) // first amount = transaction, later = running balance
        : Math.abs(Number(numeric[0].replace(/,/g, ""))).toFixed(2);
    const hasDr = /\bdr\.?\b|debit/i.test(line);
    const hasCr = /\bcr\.?\b|credit/i.test(line);
    const type: "debit" | "credit" = negative
      ? "debit"
      : hasCr && !hasDr
        ? "credit"
        : hasDr && !hasCr
          ? "debit"
          : "debit";

    let description = line.replace(/\b\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}\b/g, "").replace(/\b\d{4}[/\-]\d{2}[/\-]\d{2}\b/g, "").replace(new RegExp(`\\b${amount.replace(/\.\d+$/, "").replace(/,/g, "")}\\b`, "g"), "").replace(/₹|Rs\.?/g, "").replace(/\s{2,}/g, " ").trim().slice(0, 255);
    if (!description) description = "Imported entry";

    entries.push({
      date,
      amount,
      type,
      description,
      source: fileName.toLowerCase().includes("sbi") ? "SBI Bank" : fileName.toLowerCase().includes("hdfc") ? "HDFC Bank" : "Bank PDF",
      paymentHint: hintFromRow([line]),
      confident: true,
    });
  }

  return {
    sourceName: fileName.toLowerCase().includes("sbi") ? "SBI Bank" : fileName.toLowerCase().includes("hdfc") ? "HDFC Bank" : "Bank PDF",
    entries,
    skipped,
    notes: entries.length
      ? ["Parsed entries from the PDF. Please review each row before posting."]
      : ["No transaction lines were detected in this PDF. PDF import works best with text-based statements (most Indian banks). Scanned/image-based PDFs are not supported."],
  };
}
