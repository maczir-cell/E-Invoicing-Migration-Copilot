/**
 * Validation Types
 */

import { z } from "zod";

// Address schema
export const addressSchema = z.object({
  street: z.string().optional(),
  street2: z.string().optional(),
  city: z.string().optional(),
  postal_code: z.string().optional(),
  country: z.string().optional(),
  country_code: z.string().length(2).optional(),
});

export type Address = z.infer<typeof addressSchema>;

// VAT breakdown item
export const vatBreakdownItemSchema = z.object({
  rate: z.number().min(0).max(100),
  base: z.number(),
  amount: z.number(),
});

export type VatBreakdownItem = z.infer<typeof vatBreakdownItemSchema>;

// Bank account
export const bankAccountSchema = z.object({
  iban: z.string().optional(),
  bic: z.string().optional(),
  bank_name: z.string().optional(),
  account_name: z.string().optional(),
});

export type BankAccount = z.infer<typeof bankAccountSchema>;

// Line item
export const lineItemSchema = z.object({
  description: z.string(),
  quantity: z.number().optional(),
  unit: z.string().optional(),
  unit_price: z.number().optional(),
  total_ht: z.number().optional(),
  vat_rate: z.number().optional(),
  vat_amount: z.number().optional(),
  total_ttc: z.number().optional(),
  product_code: z.string().optional(),
});

export type LineItem = z.infer<typeof lineItemSchema>;

// Normalized invoice row schema
export const invoiceRowSchema = z.object({
  row_number: z.number(),
  invoice_number: z.string().nullable().optional(),
  invoice_type: z.enum(["invoice", "credit_note", "advance", "other"]).nullable().optional(),
  issue_date: z.string().nullable().optional(),
  due_date: z.string().nullable().optional(),

  // Supplier
  supplier_name: z.string().nullable().optional(),
  supplier_siren: z.string().nullable().optional(),
  supplier_siret: z.string().nullable().optional(),
  supplier_vat: z.string().nullable().optional(),
  supplier_address: addressSchema.nullable().optional(),

  // Customer
  customer_name: z.string().nullable().optional(),
  customer_siren: z.string().nullable().optional(),
  customer_siret: z.string().nullable().optional(),
  customer_vat: z.string().nullable().optional(),
  customer_address: addressSchema.nullable().optional(),

  // Amounts
  total_ht: z.number().nullable().optional(),
  total_tva: z.number().nullable().optional(),
  total_ttc: z.number().nullable().optional(),
  vat_breakdown: z.array(vatBreakdownItemSchema).nullable().optional(),
  currency: z.string().length(3).nullable().optional(),

  // Payment
  payment_terms: z.string().nullable().optional(),
  payment_means: z.string().nullable().optional(),
  bank_account: bankAccountSchema.nullable().optional(),

  // Delivery
  delivery_date: z.string().nullable().optional(),
  delivery_address: addressSchema.nullable().optional(),

  // References
  purchase_order_ref: z.string().nullable().optional(),
  contract_ref: z.string().nullable().optional(),

  // Line items (optional)
  line_items: z.array(lineItemSchema).nullable().optional(),

  // Raw data for debugging
  raw: z.record(z.unknown()).nullable().optional(),
});

export type InvoiceRow = z.infer<typeof invoiceRowSchema>;

// Validation result
export interface ValidationResult {
  severity: "info" | "warn" | "error";
  rule_key: string;
  message: string;
  field_path?: string;
  suggestion?: string;
  invoice_row_id?: string;
  row_number?: number;
}

// Validation rule interface
export interface ValidationRule {
  key: string;
  name: { fr: string; en: string };
  description: { fr: string; en: string };
  severity: "info" | "warn" | "error";
  category: "identifiers" | "dates" | "amounts" | "addresses" | "general";
  enabled: boolean;
  validate: (
    row: InvoiceRow,
    context: ValidationContext
  ) => ValidationResult | ValidationResult[] | null;
}

// Validation context (additional data for validation)
export interface ValidationContext {
  locale: "fr" | "en";
  importId: string;
  existingInvoiceNumbers: Set<string>;
  allowedVatRates: number[];
  allowedCurrencies: string[];
  toleranceAmount: number;
}

// Validation summary
export interface ValidationSummary {
  total: number;
  valid: number;
  errors: number;
  warnings: number;
  infos: number;
}
