/**
 * Validation Engine
 * Runs validation rules against invoice data
 */

import { FRENCH_VAT_RATES, SUPPORTED_CURRENCIES } from "@/lib/config";
import { validationLogger } from "@/lib/logger";

import { ALL_RULES, getEnabledRules } from "./rules";
import type {
  InvoiceRow,
  ValidationContext,
  ValidationResult,
  ValidationRule,
  ValidationSummary,
} from "./types";

export interface ValidationEngineOptions {
  locale?: "fr" | "en";
  disabledRules?: string[];
  allowedVatRates?: number[];
  allowedCurrencies?: string[];
  toleranceAmount?: number;
}

export interface ValidationEngineResult {
  results: ValidationResult[];
  summary: ValidationSummary;
  rowResults: Map<number, ValidationResult[]>;
}

/**
 * Validate a batch of invoice rows
 */
export async function validateInvoices(
  rows: InvoiceRow[],
  importId: string,
  options: ValidationEngineOptions = {}
): Promise<ValidationEngineResult> {
  const {
    locale = "fr",
    disabledRules = [],
    allowedVatRates = FRENCH_VAT_RATES,
    allowedCurrencies = SUPPORTED_CURRENCIES,
    toleranceAmount = 0.01,
  } = options;

  const rules = getEnabledRules(disabledRules);
  const existingInvoiceNumbers = new Set<string>();
  const allResults: ValidationResult[] = [];
  const rowResults = new Map<number, ValidationResult[]>();

  validationLogger.info(
    {
      importId,
      rowCount: rows.length,
      enabledRules: rules.length,
    },
    "Starting validation"
  );

  // First pass: collect invoice numbers for uniqueness check
  for (const row of rows) {
    if (row.invoice_number) {
      // Track duplicates for second pass
      if (existingInvoiceNumbers.has(row.invoice_number)) {
        // Mark as duplicate
      }
      existingInvoiceNumbers.add(row.invoice_number);
    }
  }

  // Reset for actual validation
  const seenNumbers = new Set<string>();

  // Second pass: validate each row
  for (const row of rows) {
    const context: ValidationContext = {
      locale,
      importId,
      existingInvoiceNumbers: seenNumbers,
      allowedVatRates,
      allowedCurrencies,
      toleranceAmount,
    };

    const rowValidations: ValidationResult[] = [];

    for (const rule of rules) {
      try {
        const result = rule.validate(row, context);

        if (result) {
          const results = Array.isArray(result) ? result : [result];
          for (const r of results) {
            const enrichedResult = {
              ...r,
              row_number: row.row_number,
            };
            rowValidations.push(enrichedResult);
            allResults.push(enrichedResult);
          }
        }
      } catch (error) {
        validationLogger.error(
          { error, ruleKey: rule.key, rowNumber: row.row_number },
          "Rule execution error"
        );
      }
    }

    rowResults.set(row.row_number, rowValidations);

    // Add to seen numbers after validation
    if (row.invoice_number) {
      seenNumbers.add(row.invoice_number);
    }
  }

  // Calculate summary
  const summary: ValidationSummary = {
    total: rows.length,
    valid: 0,
    errors: 0,
    warnings: 0,
    infos: 0,
  };

  // Count by severity
  for (const result of allResults) {
    switch (result.severity) {
      case "error":
        summary.errors++;
        break;
      case "warn":
        summary.warnings++;
        break;
      case "info":
        summary.infos++;
        break;
    }
  }

  // Count valid rows (no errors)
  for (const [, results] of rowResults) {
    const hasErrors = results.some((r) => r.severity === "error");
    if (!hasErrors) {
      summary.valid++;
    }
  }

  validationLogger.info(
    {
      importId,
      summary,
    },
    "Validation completed"
  );

  return {
    results: allResults,
    summary,
    rowResults,
  };
}

/**
 * Validate a single invoice row
 */
export function validateSingleInvoice(
  row: InvoiceRow,
  options: ValidationEngineOptions = {}
): ValidationResult[] {
  const {
    locale = "fr",
    disabledRules = [],
    allowedVatRates = FRENCH_VAT_RATES,
    allowedCurrencies = SUPPORTED_CURRENCIES,
    toleranceAmount = 0.01,
  } = options;

  const rules = getEnabledRules(disabledRules);
  const results: ValidationResult[] = [];

  const context: ValidationContext = {
    locale,
    importId: "single",
    existingInvoiceNumbers: new Set(),
    allowedVatRates,
    allowedCurrencies,
    toleranceAmount,
  };

  for (const rule of rules) {
    try {
      const result = rule.validate(row, context);

      if (result) {
        const resultArray = Array.isArray(result) ? result : [result];
        for (const r of resultArray) {
          results.push({
            ...r,
            row_number: row.row_number,
          });
        }
      }
    } catch (error) {
      validationLogger.error(
        { error, ruleKey: rule.key },
        "Rule execution error"
      );
    }
  }

  return results;
}

/**
 * Get all available rules with their descriptions
 */
export function getAvailableRules(): Array<{
  key: string;
  name: { fr: string; en: string };
  description: { fr: string; en: string };
  severity: "info" | "warn" | "error";
  category: string;
  enabled: boolean;
}> {
  return ALL_RULES.map((rule) => ({
    key: rule.key,
    name: rule.name,
    description: rule.description,
    severity: rule.severity,
    category: rule.category,
    enabled: rule.enabled,
  }));
}

/**
 * Get validation summary for display
 */
export function formatValidationSummary(
  summary: ValidationSummary,
  locale: "fr" | "en" = "fr"
): {
  status: "success" | "warning" | "error";
  title: string;
  description: string;
} {
  if (summary.errors > 0) {
    return {
      status: "error",
      title: locale === "fr" ? "Erreurs détectées" : "Errors detected",
      description:
        locale === "fr"
          ? `${summary.errors} erreur(s), ${summary.warnings} avertissement(s) sur ${summary.total} facture(s)`
          : `${summary.errors} error(s), ${summary.warnings} warning(s) on ${summary.total} invoice(s)`,
    };
  }

  if (summary.warnings > 0) {
    return {
      status: "warning",
      title:
        locale === "fr" ? "Avertissements détectés" : "Warnings detected",
      description:
        locale === "fr"
          ? `${summary.warnings} avertissement(s) sur ${summary.total} facture(s)`
          : `${summary.warnings} warning(s) on ${summary.total} invoice(s)`,
    };
  }

  return {
    status: "success",
    title: locale === "fr" ? "Validation réussie" : "Validation successful",
    description:
      locale === "fr"
        ? `${summary.total} facture(s) validée(s)`
        : `${summary.total} invoice(s) validated`,
  };
}

/**
 * Filter results by severity
 */
export function filterResultsBySeverity(
  results: ValidationResult[],
  severities: Array<"info" | "warn" | "error">
): ValidationResult[] {
  return results.filter((r) => severities.includes(r.severity));
}

/**
 * Group results by row number
 */
export function groupResultsByRow(
  results: ValidationResult[]
): Map<number, ValidationResult[]> {
  const grouped = new Map<number, ValidationResult[]>();

  for (const result of results) {
    const rowNum = result.row_number ?? 0;
    if (!grouped.has(rowNum)) {
      grouped.set(rowNum, []);
    }
    grouped.get(rowNum)!.push(result);
  }

  return grouped;
}

/**
 * Group results by rule
 */
export function groupResultsByRule(
  results: ValidationResult[]
): Map<string, ValidationResult[]> {
  const grouped = new Map<string, ValidationResult[]>();

  for (const result of results) {
    if (!grouped.has(result.rule_key)) {
      grouped.set(result.rule_key, []);
    }
    grouped.get(result.rule_key)!.push(result);
  }

  return grouped;
}

// Alias for backward compatibility
export const validateInvoiceBatch = validateInvoices;
