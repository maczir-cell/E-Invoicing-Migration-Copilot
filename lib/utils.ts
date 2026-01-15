/**
 * Utility Functions
 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind CSS classes with clsx
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Sanitize string to prevent XSS
 */
export function sanitizeString(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
}

/**
 * Strip HTML tags from string
 */
export function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, "");
}

/**
 * Validate SIREN number (9 digits with Luhn checksum)
 */
export function validateSiren(siren: string): boolean {
  if (!/^\d{9}$/.test(siren)) {
    return false;
  }

  // Luhn algorithm for SIREN
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let digit = parseInt(siren[i], 10);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
  }

  return sum % 10 === 0;
}

/**
 * Validate SIRET number (14 digits, SIREN + NIC)
 */
export function validateSiret(siret: string): boolean {
  if (!/^\d{14}$/.test(siret)) {
    return false;
  }

  // First 9 digits must be valid SIREN
  const siren = siret.substring(0, 9);
  if (!validateSiren(siren)) {
    return false;
  }

  // Full SIRET Luhn check
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let digit = parseInt(siret[i], 10);
    if (i % 2 === 0) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
  }

  return sum % 10 === 0;
}

/**
 * Validate French VAT number (FR + 2 check digits + SIREN)
 */
export function validateFrenchVat(vat: string): boolean {
  const cleaned = vat.replace(/\s/g, "").toUpperCase();

  // Must start with FR and be 13 characters total
  if (!/^FR\d{11}$/.test(cleaned)) {
    // Also allow 2-letter check key variant
    if (!/^FR[0-9A-Z]{2}\d{9}$/.test(cleaned)) {
      return false;
    }
  }

  const siren = cleaned.slice(-9);
  if (!validateSiren(siren)) {
    return false;
  }

  // Validate check key (simplified - accepts both digit and letter formats)
  const checkKey = cleaned.slice(2, 4);
  const sirenNum = parseInt(siren, 10);

  // Standard formula: (12 + 3 * (SIREN mod 97)) mod 97
  const expectedKey = (12 + 3 * (sirenNum % 97)) % 97;

  // If check key is purely numeric, validate it
  if (/^\d{2}$/.test(checkKey)) {
    return parseInt(checkKey, 10) === expectedKey;
  }

  // For alphanumeric keys, just ensure SIREN is valid
  return true;
}

/**
 * Validate EU VAT number format (basic format check only)
 */
export function validateEuVat(vat: string): boolean {
  const cleaned = vat.replace(/\s/g, "").toUpperCase();

  // EU VAT format patterns by country
  const patterns: Record<string, RegExp> = {
    AT: /^ATU\d{8}$/,
    BE: /^BE[01]\d{9}$/,
    BG: /^BG\d{9,10}$/,
    CY: /^CY\d{8}[A-Z]$/,
    CZ: /^CZ\d{8,10}$/,
    DE: /^DE\d{9}$/,
    DK: /^DK\d{8}$/,
    EE: /^EE\d{9}$/,
    EL: /^EL\d{9}$/,
    ES: /^ES[A-Z0-9]\d{7}[A-Z0-9]$/,
    FI: /^FI\d{8}$/,
    FR: /^FR[A-Z0-9]{2}\d{9}$/,
    HR: /^HR\d{11}$/,
    HU: /^HU\d{8}$/,
    IE: /^IE\d[A-Z0-9+*]\d{5}[A-Z]$/,
    IT: /^IT\d{11}$/,
    LT: /^LT(\d{9}|\d{12})$/,
    LU: /^LU\d{8}$/,
    LV: /^LV\d{11}$/,
    MT: /^MT\d{8}$/,
    NL: /^NL\d{9}B\d{2}$/,
    PL: /^PL\d{10}$/,
    PT: /^PT\d{9}$/,
    RO: /^RO\d{2,10}$/,
    SE: /^SE\d{12}$/,
    SI: /^SI\d{8}$/,
    SK: /^SK\d{10}$/,
  };

  const countryCode = cleaned.slice(0, 2);
  const pattern = patterns[countryCode];

  if (!pattern) {
    return false;
  }

  return pattern.test(cleaned);
}

/**
 * Format currency amount
 */
export function formatCurrency(
  amount: number,
  currency: string = "EUR",
  locale: string = "fr-FR"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

/**
 * Format date
 */
export function formatDate(
  date: Date | string,
  locale: string = "fr-FR",
  options?: Intl.DateTimeFormatOptions
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    ...options,
  }).format(d);
}

/**
 * Format date for display in a specific timezone
 */
export function formatDateInTimezone(
  date: Date | string,
  timezone: string = "Europe/Paris",
  locale: string = "fr-FR"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(d);
}

/**
 * Generate a hash for invoice deduplication
 */
export function generateInvoiceHash(invoice: {
  invoice_number: string | null;
  issue_date: string | null;
  total_ttc: number | null;
  supplier_siret?: string | null;
}): string {
  const parts = [
    invoice.invoice_number || "",
    invoice.issue_date || "",
    invoice.total_ttc?.toFixed(2) || "",
    invoice.supplier_siret || "",
  ];
  return parts.join("|");
}

/**
 * Parse period string (YYYY-MM) to start and end dates
 */
export function parsePeriod(period: string): { start: Date; end: Date } | null {
  const match = period.match(/^(\d{4})-(\d{2})$/);
  if (!match) {
    return null;
  }

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10) - 1; // 0-indexed

  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0); // Last day of month

  return { start, end };
}

/**
 * Get current period string (YYYY-MM)
 */
export function getCurrentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Calculate VAT breakdown consistency
 */
export function validateVatBreakdown(
  totalHt: number,
  totalTva: number,
  totalTtc: number,
  breakdown: Array<{ rate: number; base: number; amount: number }>,
  tolerance: number = 0.01
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check total calculation
  const calculatedTtc = totalHt + totalTva;
  if (Math.abs(calculatedTtc - totalTtc) > tolerance) {
    errors.push(
      `Total TTC (${totalTtc}) ne correspond pas à HT + TVA (${calculatedTtc})`
    );
  }

  // Check breakdown totals
  if (breakdown && breakdown.length > 0) {
    const breakdownBase = breakdown.reduce((sum, b) => sum + b.base, 0);
    const breakdownTva = breakdown.reduce((sum, b) => sum + b.amount, 0);

    if (Math.abs(breakdownBase - totalHt) > tolerance) {
      errors.push(
        `Total HT (${totalHt}) ne correspond pas à la somme des bases TVA (${breakdownBase})`
      );
    }

    if (Math.abs(breakdownTva - totalTva) > tolerance) {
      errors.push(
        `Total TVA (${totalTva}) ne correspond pas à la somme des TVA (${breakdownTva})`
      );
    }

    // Check each rate calculation
    for (const item of breakdown) {
      const expectedAmount = item.base * (item.rate / 100);
      if (Math.abs(expectedAmount - item.amount) > tolerance) {
        errors.push(
          `TVA à ${item.rate}% : montant (${item.amount}) ne correspond pas au calcul (${expectedAmount.toFixed(2)})`
        );
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Slugify a string
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Truncate text with ellipsis
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + "...";
}

/**
 * Sleep for a given number of milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: {
    maxAttempts?: number;
    initialDelayMs?: number;
    maxDelayMs?: number;
    factor?: number;
  } = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    initialDelayMs = 1000,
    maxDelayMs = 30000,
    factor = 2,
  } = options;

  let lastError: Error | null = null;
  let delay = initialDelayMs;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < maxAttempts) {
        await sleep(Math.min(delay, maxDelayMs));
        delay *= factor;
      }
    }
  }

  throw lastError;
}

/**
 * Parse a CSV row respecting quoted fields
 */
export function parseCsvRow(row: string, delimiter: string = ","): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < row.length; i++) {
    const char = row[i];

    if (char === '"') {
      if (inQuotes && row[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

/**
 * Generate a random token
 */
export function generateToken(length: number = 32): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);

  for (let i = 0; i < length; i++) {
    result += chars[randomValues[i] % chars.length];
  }

  return result;
}

/**
 * Check if a value is empty (null, undefined, empty string, empty array)
 */
export function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

/**
 * Deep clone an object
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Group an array by a key
 */
export function groupBy<T>(
  array: T[],
  key: keyof T | ((item: T) => string)
): Record<string, T[]> {
  return array.reduce(
    (groups, item) => {
      const groupKey =
        typeof key === "function" ? key(item) : String(item[key]);
      groups[groupKey] = groups[groupKey] || [];
      groups[groupKey].push(item);
      return groups;
    },
    {} as Record<string, T[]>
  );
}

/**
 * Calculate readiness score from checklist items
 */
export function calculateReadinessScore(
  items: Array<{ status: string; evidence_required: boolean }>
): { score: number; status: "green" | "amber" | "red" } {
  if (items.length === 0) {
    return { score: 0, status: "red" };
  }

  const done = items.filter((i) => i.status === "done").length;
  const blocked = items.filter((i) => i.status === "blocked").length;
  const score = Math.round((done / items.length) * 100);

  let status: "green" | "amber" | "red" = "red";
  if (blocked > 0 || score < 30) {
    status = "red";
  } else if (score < 70) {
    status = "amber";
  } else {
    status = "green";
  }

  return { score, status };
}
