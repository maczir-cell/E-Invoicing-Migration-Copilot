/**
 * CSV Parser
 * Parse CSV files and map columns to invoice schema
 */

import Papa from "papaparse";

import { FILE_LIMITS } from "@/lib/config";
import logger from "@/lib/logger";

import type { InvoiceRow } from "../validation/types";

const importLogger = logger.child({ module: "import" });

// Standard column mappings (common names -> schema fields)
export const STANDARD_COLUMN_MAPPINGS: Record<string, string> = {
  // Invoice number
  invoice_number: "invoice_number",
  numero_facture: "invoice_number",
  num_facture: "invoice_number",
  facture_numero: "invoice_number",
  invoice_no: "invoice_number",
  "n° facture": "invoice_number",

  // Invoice type
  invoice_type: "invoice_type",
  type_facture: "invoice_type",
  type: "invoice_type",

  // Issue date
  issue_date: "issue_date",
  date_emission: "issue_date",
  date_facture: "issue_date",
  date: "issue_date",
  invoice_date: "issue_date",

  // Due date
  due_date: "due_date",
  date_echeance: "due_date",
  echeance: "due_date",

  // Supplier fields
  supplier_name: "supplier_name",
  fournisseur: "supplier_name",
  nom_fournisseur: "supplier_name",
  raison_sociale_fournisseur: "supplier_name",
  supplier: "supplier_name",

  supplier_siren: "supplier_siren",
  fournisseur_siren: "supplier_siren",
  siren_fournisseur: "supplier_siren",

  supplier_siret: "supplier_siret",
  fournisseur_siret: "supplier_siret",
  siret_fournisseur: "supplier_siret",

  supplier_vat: "supplier_vat",
  tva_fournisseur: "supplier_vat",
  fournisseur_tva: "supplier_vat",
  num_tva_fournisseur: "supplier_vat",

  // Customer fields
  customer_name: "customer_name",
  client: "customer_name",
  nom_client: "customer_name",
  raison_sociale_client: "customer_name",

  customer_siren: "customer_siren",
  client_siren: "customer_siren",
  siren_client: "customer_siren",

  customer_siret: "customer_siret",
  client_siret: "customer_siret",
  siret_client: "customer_siret",

  customer_vat: "customer_vat",
  tva_client: "customer_vat",
  client_tva: "customer_vat",
  num_tva_client: "customer_vat",

  // Amounts
  total_ht: "total_ht",
  montant_ht: "total_ht",
  ht: "total_ht",
  net_amount: "total_ht",

  total_tva: "total_tva",
  montant_tva: "total_tva",
  tva: "total_tva",
  vat_amount: "total_tva",

  total_ttc: "total_ttc",
  montant_ttc: "total_ttc",
  ttc: "total_ttc",
  gross_amount: "total_ttc",

  // Currency
  currency: "currency",
  devise: "currency",

  // Payment
  payment_terms: "payment_terms",
  conditions_paiement: "payment_terms",
  delai_paiement: "payment_terms",

  // Addresses (flattened)
  supplier_street: "supplier_address.street",
  fournisseur_adresse: "supplier_address.street",
  supplier_city: "supplier_address.city",
  fournisseur_ville: "supplier_address.city",
  supplier_postal_code: "supplier_address.postal_code",
  fournisseur_cp: "supplier_address.postal_code",
  supplier_country: "supplier_address.country",
  fournisseur_pays: "supplier_address.country",

  customer_street: "customer_address.street",
  client_adresse: "customer_address.street",
  customer_city: "customer_address.city",
  client_ville: "customer_address.city",
  customer_postal_code: "customer_address.postal_code",
  client_cp: "customer_address.postal_code",
  customer_country: "customer_address.country",
  client_pays: "customer_address.country",
};

export interface CsvParseResult {
  success: boolean;
  rows: InvoiceRow[];
  headers: string[];
  mapping: Record<string, string>;
  unmappedColumns: string[];
  errors: string[];
  warnings: string[];
}

export interface ColumnMapping {
  sourceColumn: string;
  targetField: string;
}

/**
 * Detect delimiter from CSV content
 */
function detectDelimiter(content: string): string {
  const firstLine = content.split("\n")[0];
  const delimiters = [",", ";", "\t", "|"];
  let maxCount = 0;
  let detectedDelimiter = ",";

  for (const delimiter of delimiters) {
    const count = (firstLine.match(new RegExp(`\\${delimiter}`, "g")) || [])
      .length;
    if (count > maxCount) {
      maxCount = count;
      detectedDelimiter = delimiter;
    }
  }

  return detectedDelimiter;
}

/**
 * Normalize column name for matching
 */
function normalizeColumnName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove diacritics
    .replace(/[^a-z0-9]/g, "_") // Replace non-alphanumeric with underscore
    .replace(/_+/g, "_") // Collapse multiple underscores
    .replace(/^_|_$/g, ""); // Remove leading/trailing underscores
}

/**
 * Auto-map columns based on standard mappings
 */
function autoMapColumns(
  headers: string[]
): { mapping: Record<string, string>; unmapped: string[] } {
  const mapping: Record<string, string> = {};
  const unmapped: string[] = [];

  for (const header of headers) {
    const normalized = normalizeColumnName(header);
    const targetField = STANDARD_COLUMN_MAPPINGS[normalized];

    if (targetField) {
      mapping[header] = targetField;
    } else {
      // Try partial matching
      let found = false;
      for (const [key, field] of Object.entries(STANDARD_COLUMN_MAPPINGS)) {
        if (normalized.includes(key) || key.includes(normalized)) {
          mapping[header] = field;
          found = true;
          break;
        }
      }
      if (!found) {
        unmapped.push(header);
      }
    }
  }

  return { mapping, unmapped };
}

/**
 * Parse a date string to ISO format
 */
function parseDate(value: string): string | null {
  if (!value || value.trim() === "") return null;

  // Try various date formats
  const formats = [
    // ISO
    /^(\d{4})-(\d{2})-(\d{2})$/,
    // European (DD/MM/YYYY or DD-MM-YYYY)
    /^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/,
    // US (MM/DD/YYYY)
    /^(\d{2})\/(\d{2})\/(\d{4})$/,
  ];

  // Try ISO format first
  const isoMatch = value.match(formats[0]);
  if (isoMatch) {
    return value;
  }

  // Try European format
  const euMatch = value.match(formats[1]);
  if (euMatch) {
    return `${euMatch[3]}-${euMatch[2]}-${euMatch[1]}`;
  }

  // Try to parse with Date constructor
  try {
    const date = new Date(value);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split("T")[0];
    }
  } catch {
    // Ignore parse errors
  }

  return null;
}

/**
 * Parse a number from string
 */
function parseNumber(value: string): number | null {
  if (!value || value.trim() === "") return null;

  // Remove currency symbols and spaces
  let cleaned = value
    .replace(/[€$£¥]/g, "")
    .replace(/\s/g, "")
    .trim();

  // Handle European number format (1.234,56 -> 1234.56)
  if (cleaned.includes(",") && cleaned.includes(".")) {
    // Check if comma is decimal separator (European)
    if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
      cleaned = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  } else if (cleaned.includes(",") && !cleaned.includes(".")) {
    // Only comma - could be decimal or thousands separator
    // If single comma and position suggests decimal, treat as decimal
    const commaPos = cleaned.indexOf(",");
    const afterComma = cleaned.length - commaPos - 1;
    if (afterComma <= 2) {
      cleaned = cleaned.replace(",", ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  }

  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

/**
 * Set nested value in object using dot notation
 */
function setNestedValue(obj: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split(".");
  let current = obj;

  for (let i = 0; i < parts.length - 1; i++) {
    if (!(parts[i] in current)) {
      current[parts[i]] = {};
    }
    current = current[parts[i]] as Record<string, unknown>;
  }

  current[parts[parts.length - 1]] = value;
}

/**
 * Transform raw row data to InvoiceRow
 */
function transformRow(
  rawRow: Record<string, string>,
  mapping: Record<string, string>,
  rowNumber: number
): InvoiceRow {
  const result: Record<string, unknown> = {
    row_number: rowNumber,
    raw: rawRow,
  };

  for (const [sourceColumn, targetField] of Object.entries(mapping)) {
    const value = rawRow[sourceColumn];
    if (value === undefined || value === null || value.trim() === "") {
      continue;
    }

    // Handle nested fields (addresses)
    if (targetField.includes(".")) {
      setNestedValue(result, targetField, value.trim());
      continue;
    }

    // Parse based on field type
    switch (targetField) {
      case "issue_date":
      case "due_date":
      case "delivery_date":
        result[targetField] = parseDate(value);
        break;

      case "total_ht":
      case "total_tva":
      case "total_ttc":
        result[targetField] = parseNumber(value);
        break;

      case "invoice_type":
        // Normalize invoice type
        const typeLower = value.toLowerCase().trim();
        if (
          typeLower.includes("avoir") ||
          typeLower.includes("credit")
        ) {
          result[targetField] = "credit_note";
        } else if (typeLower.includes("acompte") || typeLower.includes("advance")) {
          result[targetField] = "advance";
        } else {
          result[targetField] = "invoice";
        }
        break;

      case "currency":
        result[targetField] = value.toUpperCase().trim();
        break;

      default:
        result[targetField] = value.trim();
    }
  }

  return result as unknown as InvoiceRow;
}

/**
 * Parse CSV content
 */
export function parseCsv(
  content: string,
  customMapping?: Record<string, string>
): CsvParseResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Detect delimiter
  const delimiter = detectDelimiter(content);
  importLogger.debug({ delimiter }, "Detected CSV delimiter");

  // Parse CSV
  const parseResult = Papa.parse<Record<string, string>>(content, {
    header: true,
    delimiter,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });

  if (parseResult.errors.length > 0) {
    for (const error of parseResult.errors) {
      if (error.type === "FieldMismatch") {
        warnings.push(
          `Line ${error.row}: Column count mismatch`
        );
      } else {
        errors.push(`Parse error: ${error.message}`);
      }
    }
  }

  const headers = parseResult.meta.fields || [];

  // Check row limit
  if (parseResult.data.length > FILE_LIMITS.maxRowsPerImport) {
    errors.push(
      `Too many rows: ${parseResult.data.length} (max: ${FILE_LIMITS.maxRowsPerImport})`
    );
    return {
      success: false,
      rows: [],
      headers,
      mapping: {},
      unmappedColumns: headers,
      errors,
      warnings,
    };
  }

  // Auto-map columns or use custom mapping
  const { mapping, unmapped } = customMapping
    ? { mapping: customMapping, unmapped: [] }
    : autoMapColumns(headers);

  importLogger.info(
    {
      headerCount: headers.length,
      mappedCount: Object.keys(mapping).length,
      unmappedCount: unmapped.length,
    },
    "Column mapping complete"
  );

  // Transform rows
  const rows: InvoiceRow[] = [];
  let rowNumber = 1;

  for (const rawRow of parseResult.data) {
    try {
      const row = transformRow(rawRow, mapping, rowNumber);
      rows.push(row);
    } catch (error) {
      warnings.push(
        `Row ${rowNumber}: Transform error - ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
    rowNumber++;
  }

  return {
    success: errors.length === 0,
    rows,
    headers,
    mapping,
    unmappedColumns: unmapped,
    errors,
    warnings,
  };
}

/**
 * Generate CSV template
 */
export function generateCsvTemplate(): string {
  const headers = [
    "invoice_number",
    "invoice_type",
    "issue_date",
    "due_date",
    "supplier_name",
    "supplier_siren",
    "supplier_siret",
    "supplier_vat",
    "supplier_street",
    "supplier_city",
    "supplier_postal_code",
    "supplier_country",
    "customer_name",
    "customer_siren",
    "customer_siret",
    "customer_vat",
    "customer_street",
    "customer_city",
    "customer_postal_code",
    "customer_country",
    "total_ht",
    "total_tva",
    "total_ttc",
    "currency",
    "payment_terms",
  ];

  const exampleRow = [
    "FAC-2024-001",
    "invoice",
    "2024-01-15",
    "2024-02-15",
    "Ma Société SAS",
    "123456789",
    "12345678901234",
    "FR12123456789",
    "1 rue de la Paix",
    "Paris",
    "75001",
    "France",
    "Client SARL",
    "987654321",
    "98765432109876",
    "FR21987654321",
    "10 avenue des Champs",
    "Lyon",
    "69001",
    "France",
    "1000.00",
    "200.00",
    "1200.00",
    "EUR",
    "30 jours",
  ];

  return headers.join(";") + "\n" + exampleRow.join(";");
}

/**
 * Get available target fields for mapping UI
 */
export function getTargetFields(): Array<{
  key: string;
  label: { fr: string; en: string };
  required: boolean;
  type: "string" | "number" | "date";
}> {
  return [
    {
      key: "invoice_number",
      label: { fr: "Numéro de facture", en: "Invoice number" },
      required: true,
      type: "string",
    },
    {
      key: "invoice_type",
      label: { fr: "Type de facture", en: "Invoice type" },
      required: false,
      type: "string",
    },
    {
      key: "issue_date",
      label: { fr: "Date d'émission", en: "Issue date" },
      required: true,
      type: "date",
    },
    {
      key: "due_date",
      label: { fr: "Date d'échéance", en: "Due date" },
      required: false,
      type: "date",
    },
    {
      key: "supplier_name",
      label: { fr: "Nom fournisseur", en: "Supplier name" },
      required: true,
      type: "string",
    },
    {
      key: "supplier_siren",
      label: { fr: "SIREN fournisseur", en: "Supplier SIREN" },
      required: true,
      type: "string",
    },
    {
      key: "supplier_siret",
      label: { fr: "SIRET fournisseur", en: "Supplier SIRET" },
      required: false,
      type: "string",
    },
    {
      key: "supplier_vat",
      label: { fr: "TVA fournisseur", en: "Supplier VAT" },
      required: true,
      type: "string",
    },
    {
      key: "customer_name",
      label: { fr: "Nom client", en: "Customer name" },
      required: true,
      type: "string",
    },
    {
      key: "customer_siren",
      label: { fr: "SIREN client", en: "Customer SIREN" },
      required: false,
      type: "string",
    },
    {
      key: "customer_siret",
      label: { fr: "SIRET client", en: "Customer SIRET" },
      required: false,
      type: "string",
    },
    {
      key: "customer_vat",
      label: { fr: "TVA client", en: "Customer VAT" },
      required: false,
      type: "string",
    },
    {
      key: "total_ht",
      label: { fr: "Total HT", en: "Total before tax" },
      required: true,
      type: "number",
    },
    {
      key: "total_tva",
      label: { fr: "Total TVA", en: "Total VAT" },
      required: true,
      type: "number",
    },
    {
      key: "total_ttc",
      label: { fr: "Total TTC", en: "Total including tax" },
      required: true,
      type: "number",
    },
    {
      key: "currency",
      label: { fr: "Devise", en: "Currency" },
      required: false,
      type: "string",
    },
    {
      key: "payment_terms",
      label: { fr: "Conditions de paiement", en: "Payment terms" },
      required: false,
      type: "string",
    },
  ];
}

// Alias for backward compatibility
export const parseCSV = parseCsv;
