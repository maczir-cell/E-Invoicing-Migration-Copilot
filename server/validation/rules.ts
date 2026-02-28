/**
 * Validation Rules
 * Extensible rules engine for invoice pre-validation
 */

import {
  validateSiren,
  validateSiret,
  validateFrenchVat,
  validateEuVat,
} from "@/lib/utils";

import type {
  InvoiceRow,
  ValidationContext,
  ValidationResult,
  ValidationRule,
} from "./types";

// Helper to create a validation result
function result(
  rule: ValidationRule,
  message: { fr: string; en: string },
  context: ValidationContext,
  field?: string,
  suggestion?: { fr: string; en: string }
): ValidationResult {
  return {
    severity: rule.severity,
    rule_key: rule.key,
    message: message[context.locale],
    field_path: field,
    suggestion: suggestion?.[context.locale],
  };
}

// ============================================
// IDENTIFIER RULES
// ============================================

export const supplierSirenRule: ValidationRule = {
  key: "supplier_siren_valid",
  name: {
    fr: "SIREN fournisseur valide",
    en: "Valid supplier SIREN",
  },
  description: {
    fr: "Vérifie que le SIREN du fournisseur est présent et valide",
    en: "Checks that the supplier SIREN is present and valid",
  },
  severity: "error",
  category: "identifiers",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.supplier_siren) {
      return result(
        supplierSirenRule,
        {
          fr: "SIREN fournisseur manquant",
          en: "Supplier SIREN missing",
        },
        ctx,
        "supplier_siren",
        {
          fr: "Ajoutez le SIREN du fournisseur (9 chiffres)",
          en: "Add the supplier SIREN (9 digits)",
        }
      );
    }

    if (!validateSiren(row.supplier_siren)) {
      return result(
        supplierSirenRule,
        {
          fr: `SIREN fournisseur invalide: ${row.supplier_siren}`,
          en: `Invalid supplier SIREN: ${row.supplier_siren}`,
        },
        ctx,
        "supplier_siren",
        {
          fr: "Vérifiez le numéro SIREN (9 chiffres, clé de contrôle Luhn)",
          en: "Check the SIREN number (9 digits, Luhn checksum)",
        }
      );
    }

    return null;
  },
};

export const supplierSiretRule: ValidationRule = {
  key: "supplier_siret_valid",
  name: {
    fr: "SIRET fournisseur valide",
    en: "Valid supplier SIRET",
  },
  description: {
    fr: "Vérifie que le SIRET du fournisseur est présent et valide",
    en: "Checks that the supplier SIRET is present and valid",
  },
  severity: "warn",
  category: "identifiers",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.supplier_siret) {
      return result(
        supplierSiretRule,
        {
          fr: "SIRET fournisseur manquant (optionnel mais recommandé)",
          en: "Supplier SIRET missing (optional but recommended)",
        },
        ctx,
        "supplier_siret",
        {
          fr: "Ajoutez le SIRET du fournisseur (14 chiffres)",
          en: "Add the supplier SIRET (14 digits)",
        }
      );
    }

    if (!validateSiret(row.supplier_siret)) {
      return result(
        supplierSiretRule,
        {
          fr: `SIRET fournisseur invalide: ${row.supplier_siret}`,
          en: `Invalid supplier SIRET: ${row.supplier_siret}`,
        },
        ctx,
        "supplier_siret",
        {
          fr: "Vérifiez le numéro SIRET (14 chiffres, clé de contrôle Luhn)",
          en: "Check the SIRET number (14 digits, Luhn checksum)",
        }
      );
    }

    return null;
  },
};

export const customerSirenRule: ValidationRule = {
  key: "customer_siren_valid",
  name: {
    fr: "SIREN client valide",
    en: "Valid customer SIREN",
  },
  description: {
    fr: "Vérifie que le SIREN du client est présent et valide pour les clients B2B",
    en: "Checks that the customer SIREN is present and valid for B2B customers",
  },
  severity: "warn",
  category: "identifiers",
  enabled: true,
  validate: (row, ctx) => {
    // Only validate if customer appears to be a business (has any business identifier)
    const isB2b =
      row.customer_siren || row.customer_siret || row.customer_vat;
    if (!isB2b) {
      return result(
        customerSirenRule,
        {
          fr: "Aucun identifiant client B2B (SIREN/SIRET/TVA). Client particulier ?",
          en: "No B2B customer identifier (SIREN/SIRET/VAT). Individual customer?",
        },
        ctx,
        "customer_siren"
      );
    }

    if (row.customer_siren && !validateSiren(row.customer_siren)) {
      return result(
        customerSirenRule,
        {
          fr: `SIREN client invalide: ${row.customer_siren}`,
          en: `Invalid customer SIREN: ${row.customer_siren}`,
        },
        ctx,
        "customer_siren",
        {
          fr: "Vérifiez le numéro SIREN du client",
          en: "Check the customer SIREN number",
        }
      );
    }

    return null;
  },
};

export const supplierVatRule: ValidationRule = {
  key: "supplier_vat_valid",
  name: {
    fr: "TVA fournisseur valide",
    en: "Valid supplier VAT",
  },
  description: {
    fr: "Vérifie le format du numéro de TVA du fournisseur",
    en: "Checks the supplier VAT number format",
  },
  severity: "error",
  category: "identifiers",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.supplier_vat) {
      return result(
        supplierVatRule,
        {
          fr: "N° TVA fournisseur manquant",
          en: "Supplier VAT number missing",
        },
        ctx,
        "supplier_vat",
        {
          fr: "Ajoutez le n° TVA intracommunautaire du fournisseur",
          en: "Add the supplier intra-community VAT number",
        }
      );
    }

    const vat = row.supplier_vat.toUpperCase().replace(/\s/g, "");

    // Check if French VAT
    if (vat.startsWith("FR")) {
      if (!validateFrenchVat(vat)) {
        return result(
          supplierVatRule,
          {
            fr: `N° TVA français invalide: ${row.supplier_vat}`,
            en: `Invalid French VAT number: ${row.supplier_vat}`,
          },
          ctx,
          "supplier_vat",
          {
            fr: "Format: FR + 2 caractères clé + SIREN",
            en: "Format: FR + 2 key characters + SIREN",
          }
        );
      }
    } else if (!validateEuVat(vat)) {
      return result(
        supplierVatRule,
        {
          fr: `N° TVA invalide: ${row.supplier_vat}`,
          en: `Invalid VAT number: ${row.supplier_vat}`,
        },
        ctx,
        "supplier_vat",
        {
          fr: "Vérifiez le format du numéro de TVA",
          en: "Check the VAT number format",
        }
      );
    }

    return null;
  },
};

// ============================================
// DATE RULES
// ============================================

export const issueDatePresentRule: ValidationRule = {
  key: "issue_date_present",
  name: {
    fr: "Date d'émission présente",
    en: "Issue date present",
  },
  description: {
    fr: "Vérifie que la date d'émission est présente",
    en: "Checks that the issue date is present",
  },
  severity: "error",
  category: "dates",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.issue_date) {
      return result(
        issueDatePresentRule,
        {
          fr: "Date d'émission manquante",
          en: "Issue date missing",
        },
        ctx,
        "issue_date",
        {
          fr: "Ajoutez la date d'émission de la facture",
          en: "Add the invoice issue date",
        }
      );
    }

    return null;
  },
};

export const issueDateValidRule: ValidationRule = {
  key: "issue_date_valid",
  name: {
    fr: "Date d'émission valide",
    en: "Valid issue date",
  },
  description: {
    fr: "Vérifie que la date d'émission n'est pas dans le futur",
    en: "Checks that the issue date is not in the future",
  },
  severity: "error",
  category: "dates",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.issue_date) return null;

    const issueDate = new Date(row.issue_date);
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    if (issueDate > today) {
      return result(
        issueDateValidRule,
        {
          fr: `Date d'émission dans le futur: ${row.issue_date}`,
          en: `Issue date in the future: ${row.issue_date}`,
        },
        ctx,
        "issue_date",
        {
          fr: "La date d'émission ne peut pas être postérieure à aujourd'hui",
          en: "Issue date cannot be later than today",
        }
      );
    }

    // Warn if date is very old (> 2 years)
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

    if (issueDate < twoYearsAgo) {
      return {
        severity: "warn",
        rule_key: "issue_date_old",
        message:
          ctx.locale === "fr"
            ? `Date d'émission ancienne: ${row.issue_date}`
            : `Old issue date: ${row.issue_date}`,
        field_path: "issue_date",
      };
    }

    return null;
  },
};

export const dueDateCoherenceRule: ValidationRule = {
  key: "due_date_coherence",
  name: {
    fr: "Cohérence date d'échéance",
    en: "Due date coherence",
  },
  description: {
    fr: "Vérifie que la date d'échéance est postérieure à la date d'émission",
    en: "Checks that the due date is after the issue date",
  },
  severity: "warn",
  category: "dates",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.issue_date || !row.due_date) return null;

    const issueDate = new Date(row.issue_date);
    const dueDate = new Date(row.due_date);

    if (dueDate < issueDate) {
      return result(
        dueDateCoherenceRule,
        {
          fr: `Date d'échéance (${row.due_date}) antérieure à la date d'émission (${row.issue_date})`,
          en: `Due date (${row.due_date}) before issue date (${row.issue_date})`,
        },
        ctx,
        "due_date",
        {
          fr: "La date d'échéance doit être postérieure à la date d'émission",
          en: "Due date must be after issue date",
        }
      );
    }

    return null;
  },
};

// ============================================
// AMOUNT RULES
// ============================================

export const totalsPresentRule: ValidationRule = {
  key: "totals_present",
  name: {
    fr: "Totaux présents",
    en: "Totals present",
  },
  description: {
    fr: "Vérifie que les totaux HT, TVA et TTC sont présents",
    en: "Checks that HT, VAT and TTC totals are present",
  },
  severity: "error",
  category: "amounts",
  enabled: true,
  validate: (row, ctx) => {
    const errors: ValidationResult[] = [];

    if (row.total_ht === null || row.total_ht === undefined) {
      errors.push(
        result(
          totalsPresentRule,
          {
            fr: "Total HT manquant",
            en: "Total before tax (HT) missing",
          },
          ctx,
          "total_ht"
        )
      );
    }

    if (row.total_tva === null || row.total_tva === undefined) {
      errors.push(
        result(
          totalsPresentRule,
          {
            fr: "Total TVA manquant",
            en: "Total VAT missing",
          },
          ctx,
          "total_tva"
        )
      );
    }

    if (row.total_ttc === null || row.total_ttc === undefined) {
      errors.push(
        result(
          totalsPresentRule,
          {
            fr: "Total TTC manquant",
            en: "Total including tax (TTC) missing",
          },
          ctx,
          "total_ttc"
        )
      );
    }

    return errors.length > 0 ? errors : null;
  },
};

export const totalsCoherenceRule: ValidationRule = {
  key: "totals_coherence",
  name: {
    fr: "Cohérence des totaux",
    en: "Totals coherence",
  },
  description: {
    fr: "Vérifie que HT + TVA = TTC",
    en: "Checks that HT + VAT = TTC",
  },
  severity: "error",
  category: "amounts",
  enabled: true,
  validate: (row, ctx) => {
    if (
      row.total_ht === null ||
      row.total_ht === undefined ||
      row.total_tva === null ||
      row.total_tva === undefined ||
      row.total_ttc === null ||
      row.total_ttc === undefined
    ) {
      return null;
    }

    const calculated = row.total_ht + row.total_tva;
    const diff = Math.abs(calculated - row.total_ttc);

    if (diff > ctx.toleranceAmount) {
      return result(
        totalsCoherenceRule,
        {
          fr: `Total TTC (${row.total_ttc}) incohérent avec HT + TVA (${calculated.toFixed(2)})`,
          en: `Total TTC (${row.total_ttc}) inconsistent with HT + VAT (${calculated.toFixed(2)})`,
        },
        ctx,
        "total_ttc",
        {
          fr: `Vérifiez les montants. Différence: ${diff.toFixed(2)}`,
          en: `Check the amounts. Difference: ${diff.toFixed(2)}`,
        }
      );
    }

    return null;
  },
};

export const vatRatesRule: ValidationRule = {
  key: "vat_rates_valid",
  name: {
    fr: "Taux de TVA valides",
    en: "Valid VAT rates",
  },
  description: {
    fr: "Vérifie que les taux de TVA sont autorisés en France",
    en: "Checks that VAT rates are authorized in France",
  },
  severity: "warn",
  category: "amounts",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.vat_breakdown || row.vat_breakdown.length === 0) {
      return null;
    }

    const errors: ValidationResult[] = [];

    for (const item of row.vat_breakdown) {
      if (!ctx.allowedVatRates.includes(item.rate)) {
        errors.push({
          severity: "warn",
          rule_key: "vat_rates_valid",
          message:
            ctx.locale === "fr"
              ? `Taux de TVA inhabituel: ${item.rate}% (taux autorisés: ${ctx.allowedVatRates.join(", ")}%)`
              : `Unusual VAT rate: ${item.rate}% (allowed rates: ${ctx.allowedVatRates.join(", ")}%)`,
          field_path: "vat_breakdown",
          suggestion:
            ctx.locale === "fr"
              ? "Vérifiez le taux de TVA ou acceptez cette alerte si correct"
              : "Check the VAT rate or accept this warning if correct",
        });
      }
    }

    return errors.length > 0 ? errors : null;
  },
};

export const vatBreakdownCoherenceRule: ValidationRule = {
  key: "vat_breakdown_coherence",
  name: {
    fr: "Cohérence ventilation TVA",
    en: "VAT breakdown coherence",
  },
  description: {
    fr: "Vérifie que la ventilation TVA correspond aux totaux",
    en: "Checks that the VAT breakdown matches the totals",
  },
  severity: "warn",
  category: "amounts",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.vat_breakdown || row.vat_breakdown.length === 0) {
      return null;
    }

    const errors: ValidationResult[] = [];

    // Sum of bases should equal total_ht
    if (row.total_ht !== null && row.total_ht !== undefined) {
      const sumBases = row.vat_breakdown.reduce((sum, item) => sum + item.base, 0);
      if (Math.abs(sumBases - row.total_ht) > ctx.toleranceAmount) {
        errors.push({
          severity: "warn",
          rule_key: "vat_breakdown_coherence",
          message:
            ctx.locale === "fr"
              ? `Somme des bases TVA (${sumBases.toFixed(2)}) différente du total HT (${row.total_ht})`
              : `Sum of VAT bases (${sumBases.toFixed(2)}) differs from total HT (${row.total_ht})`,
          field_path: "vat_breakdown",
        });
      }
    }

    // Sum of amounts should equal total_tva
    if (row.total_tva !== null && row.total_tva !== undefined) {
      const sumAmounts = row.vat_breakdown.reduce(
        (sum, item) => sum + item.amount,
        0
      );
      if (Math.abs(sumAmounts - row.total_tva) > ctx.toleranceAmount) {
        errors.push({
          severity: "warn",
          rule_key: "vat_breakdown_coherence",
          message:
            ctx.locale === "fr"
              ? `Somme des TVA (${sumAmounts.toFixed(2)}) différente du total TVA (${row.total_tva})`
              : `Sum of VAT amounts (${sumAmounts.toFixed(2)}) differs from total VAT (${row.total_tva})`,
          field_path: "vat_breakdown",
        });
      }
    }

    // Check each rate calculation
    for (const item of row.vat_breakdown) {
      const expected = item.base * (item.rate / 100);
      if (Math.abs(expected - item.amount) > ctx.toleranceAmount) {
        errors.push({
          severity: "warn",
          rule_key: "vat_breakdown_coherence",
          message:
            ctx.locale === "fr"
              ? `TVA à ${item.rate}%: montant (${item.amount}) incorrect (attendu: ${expected.toFixed(2)})`
              : `VAT at ${item.rate}%: amount (${item.amount}) incorrect (expected: ${expected.toFixed(2)})`,
          field_path: "vat_breakdown",
        });
      }
    }

    return errors.length > 0 ? errors : null;
  },
};

export const currencyRule: ValidationRule = {
  key: "currency_valid",
  name: {
    fr: "Devise valide",
    en: "Valid currency",
  },
  description: {
    fr: "Vérifie que la devise est un code ISO valide",
    en: "Checks that the currency is a valid ISO code",
  },
  severity: "error",
  category: "amounts",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.currency) {
      return result(
        currencyRule,
        {
          fr: "Devise manquante (EUR par défaut recommandé)",
          en: "Currency missing (EUR recommended as default)",
        },
        ctx,
        "currency",
        {
          fr: "Ajoutez le code devise ISO (ex: EUR)",
          en: "Add the ISO currency code (e.g., EUR)",
        }
      );
    }

    if (!ctx.allowedCurrencies.includes(row.currency.toUpperCase())) {
      return result(
        currencyRule,
        {
          fr: `Devise non supportée: ${row.currency}`,
          en: `Unsupported currency: ${row.currency}`,
        },
        ctx,
        "currency",
        {
          fr: `Devises supportées: ${ctx.allowedCurrencies.join(", ")}`,
          en: `Supported currencies: ${ctx.allowedCurrencies.join(", ")}`,
        }
      );
    }

    return null;
  },
};

// ============================================
// ADDRESS RULES
// ============================================

export const supplierAddressRule: ValidationRule = {
  key: "supplier_address_present",
  name: {
    fr: "Adresse fournisseur présente",
    en: "Supplier address present",
  },
  description: {
    fr: "Vérifie que l'adresse du fournisseur est présente",
    en: "Checks that the supplier address is present",
  },
  severity: "error",
  category: "addresses",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.supplier_address) {
      return result(
        supplierAddressRule,
        {
          fr: "Adresse fournisseur manquante",
          en: "Supplier address missing",
        },
        ctx,
        "supplier_address",
        {
          fr: "Ajoutez l'adresse complète du fournisseur",
          en: "Add the complete supplier address",
        }
      );
    }

    const addr = row.supplier_address;
    const errors: ValidationResult[] = [];

    if (!addr.city) {
      errors.push({
        severity: "error",
        rule_key: "supplier_address_present",
        message:
          ctx.locale === "fr"
            ? "Ville fournisseur manquante"
            : "Supplier city missing",
        field_path: "supplier_address.city",
      });
    }

    if (!addr.postal_code) {
      errors.push({
        severity: "error",
        rule_key: "supplier_address_present",
        message:
          ctx.locale === "fr"
            ? "Code postal fournisseur manquant"
            : "Supplier postal code missing",
        field_path: "supplier_address.postal_code",
      });
    }

    if (!addr.country && !addr.country_code) {
      errors.push({
        severity: "error",
        rule_key: "supplier_address_present",
        message:
          ctx.locale === "fr"
            ? "Pays fournisseur manquant"
            : "Supplier country missing",
        field_path: "supplier_address.country",
      });
    }

    return errors.length > 0 ? errors : null;
  },
};

export const customerAddressRule: ValidationRule = {
  key: "customer_address_present",
  name: {
    fr: "Adresse client présente",
    en: "Customer address present",
  },
  description: {
    fr: "Vérifie que l'adresse du client est présente",
    en: "Checks that the customer address is present",
  },
  severity: "warn",
  category: "addresses",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.customer_address) {
      return result(
        customerAddressRule,
        {
          fr: "Adresse client manquante",
          en: "Customer address missing",
        },
        ctx,
        "customer_address",
        {
          fr: "Ajoutez l'adresse du client",
          en: "Add the customer address",
        }
      );
    }

    const addr = row.customer_address;
    const errors: ValidationResult[] = [];

    if (!addr.city) {
      errors.push({
        severity: "warn",
        rule_key: "customer_address_present",
        message:
          ctx.locale === "fr"
            ? "Ville client manquante"
            : "Customer city missing",
        field_path: "customer_address.city",
      });
    }

    return errors.length > 0 ? errors : null;
  },
};

// ============================================
// GENERAL RULES
// ============================================

export const invoiceNumberPresentRule: ValidationRule = {
  key: "invoice_number_present",
  name: {
    fr: "Numéro de facture présent",
    en: "Invoice number present",
  },
  description: {
    fr: "Vérifie que le numéro de facture est présent",
    en: "Checks that the invoice number is present",
  },
  severity: "error",
  category: "general",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.invoice_number || row.invoice_number.trim() === "") {
      return result(
        invoiceNumberPresentRule,
        {
          fr: "Numéro de facture manquant",
          en: "Invoice number missing",
        },
        ctx,
        "invoice_number",
        {
          fr: "Ajoutez un numéro de facture unique",
          en: "Add a unique invoice number",
        }
      );
    }

    return null;
  },
};

export const invoiceNumberUniqueRule: ValidationRule = {
  key: "invoice_number_unique",
  name: {
    fr: "Numéro de facture unique",
    en: "Unique invoice number",
  },
  description: {
    fr: "Vérifie que le numéro de facture est unique dans l'import",
    en: "Checks that the invoice number is unique in the import",
  },
  severity: "error",
  category: "general",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.invoice_number) return null;

    if (ctx.existingInvoiceNumbers.has(row.invoice_number)) {
      return result(
        invoiceNumberUniqueRule,
        {
          fr: `Numéro de facture en doublon: ${row.invoice_number}`,
          en: `Duplicate invoice number: ${row.invoice_number}`,
        },
        ctx,
        "invoice_number",
        {
          fr: "Ce numéro de facture existe déjà dans cet import",
          en: "This invoice number already exists in this import",
        }
      );
    }

    return null;
  },
};

export const supplierNameRule: ValidationRule = {
  key: "supplier_name_present",
  name: {
    fr: "Nom fournisseur présent",
    en: "Supplier name present",
  },
  description: {
    fr: "Vérifie que le nom du fournisseur est présent",
    en: "Checks that the supplier name is present",
  },
  severity: "error",
  category: "general",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.supplier_name || row.supplier_name.trim() === "") {
      return result(
        supplierNameRule,
        {
          fr: "Nom ou raison sociale du fournisseur manquant",
          en: "Supplier name or company name missing",
        },
        ctx,
        "supplier_name"
      );
    }

    return null;
  },
};

export const customerNameRule: ValidationRule = {
  key: "customer_name_present",
  name: {
    fr: "Nom client présent",
    en: "Customer name present",
  },
  description: {
    fr: "Vérifie que le nom du client est présent",
    en: "Checks that the customer name is present",
  },
  severity: "error",
  category: "general",
  enabled: true,
  validate: (row, ctx) => {
    if (!row.customer_name || row.customer_name.trim() === "") {
      return result(
        customerNameRule,
        {
          fr: "Nom ou raison sociale du client manquant",
          en: "Customer name or company name missing",
        },
        ctx,
        "customer_name"
      );
    }

    return null;
  },
};

export const creditNoteDetectionRule: ValidationRule = {
  key: "credit_note_detection",
  name: {
    fr: "Détection avoir",
    en: "Credit note detection",
  },
  description: {
    fr: "Détecte les avoirs potentiels (montants négatifs)",
    en: "Detects potential credit notes (negative amounts)",
  },
  severity: "info",
  category: "general",
  enabled: true,
  validate: (row, ctx) => {
    // Check for negative amounts
    const hasNegative =
      (row.total_ttc !== null && row.total_ttc !== undefined && row.total_ttc < 0) ||
      (row.total_ht !== null && row.total_ht !== undefined && row.total_ht < 0);

    if (hasNegative && row.invoice_type !== "credit_note") {
      return result(
        creditNoteDetectionRule,
        {
          fr: "Montants négatifs détectés - Cela pourrait être un avoir",
          en: "Negative amounts detected - This could be a credit note",
        },
        ctx,
        "invoice_type",
        {
          fr: "Vérifiez si cette facture est un avoir et mettez à jour le type",
          en: "Check if this invoice is a credit note and update the type",
        }
      );
    }

    return null;
  },
};

// ============================================
// ALL RULES
// ============================================

export const ALL_RULES: ValidationRule[] = [
  // Identifiers
  supplierSirenRule,
  supplierSiretRule,
  customerSirenRule,
  supplierVatRule,
  // Dates
  issueDatePresentRule,
  issueDateValidRule,
  dueDateCoherenceRule,
  // Amounts
  totalsPresentRule,
  totalsCoherenceRule,
  vatRatesRule,
  vatBreakdownCoherenceRule,
  currencyRule,
  // Addresses
  supplierAddressRule,
  customerAddressRule,
  // General
  invoiceNumberPresentRule,
  invoiceNumberUniqueRule,
  supplierNameRule,
  customerNameRule,
  creditNoteDetectionRule,
];

// Get rules by category
export function getRulesByCategory(category: ValidationRule["category"]): ValidationRule[] {
  return ALL_RULES.filter((rule) => rule.category === category);
}

// Get enabled rules
export function getEnabledRules(
  disabledRuleKeys: string[] = []
): ValidationRule[] {
  return ALL_RULES.filter(
    (rule) => rule.enabled && !disabledRuleKeys.includes(rule.key)
  );
}
