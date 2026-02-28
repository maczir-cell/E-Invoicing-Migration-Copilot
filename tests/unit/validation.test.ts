/**
 * Unit Tests for Validation Engine
 */

import { describe, it, expect } from "vitest";

import {
  validateInvoices,
  validateSingleInvoice,
  getAvailableRules,
} from "@/server/validation/engine";
import type { InvoiceRow } from "@/server/validation/types";

describe("Validation Engine", () => {
  describe("validateSingleInvoice", () => {
    it("should validate a complete valid invoice", () => {
      const invoice: InvoiceRow = {
        row_number: 1,
        invoice_number: "FAC-2024-001",
        invoice_type: "invoice",
        issue_date: "2024-01-15",
        due_date: "2024-02-15",
        supplier_name: "Ma Société SAS",
        supplier_siren: "732829320",
        supplier_siret: "73282932000074",
        supplier_vat: "FR32732829320",
        supplier_address: {
          street: "1 rue de la Paix",
          city: "Paris",
          postal_code: "75001",
          country_code: "FR",
        },
        customer_name: "Client SARL",
        customer_siren: "443061841",
        customer_address: {
          city: "Lyon",
          postal_code: "69001",
          country_code: "FR",
        },
        total_ht: 1000,
        total_tva: 200,
        total_ttc: 1200,
        vat_breakdown: [{ rate: 20, base: 1000, amount: 200 }],
        currency: "EUR",
      };

      const results = validateSingleInvoice(invoice, { locale: "fr" });
      const errors = results.filter((r) => r.severity === "error");

      // A complete invoice should have no errors
      expect(errors.length).toBe(0);
    });

    it("should detect missing invoice number", () => {
      const invoice: InvoiceRow = {
        row_number: 1,
        invoice_number: null,
        total_ht: 1000,
        total_tva: 200,
        total_ttc: 1200,
      };

      const results = validateSingleInvoice(invoice);
      const invoiceNumberError = results.find(
        (r) => r.rule_key === "invoice_number_present"
      );

      expect(invoiceNumberError).toBeDefined();
      expect(invoiceNumberError?.severity).toBe("error");
    });

    it("should detect missing supplier SIREN", () => {
      const invoice: InvoiceRow = {
        row_number: 1,
        invoice_number: "FAC-001",
        supplier_name: "Test Company",
        supplier_siren: null,
      };

      const results = validateSingleInvoice(invoice);
      const sirenError = results.find(
        (r) => r.rule_key === "supplier_siren_valid"
      );

      expect(sirenError).toBeDefined();
      expect(sirenError?.severity).toBe("error");
    });

    it("should detect invalid SIREN", () => {
      const invoice: InvoiceRow = {
        row_number: 1,
        invoice_number: "FAC-001",
        supplier_name: "Test Company",
        supplier_siren: "123456789", // Invalid checksum
      };

      const results = validateSingleInvoice(invoice);
      const sirenError = results.find(
        (r) =>
          r.rule_key === "supplier_siren_valid" && r.severity === "error"
      );

      expect(sirenError).toBeDefined();
    });

    it("should detect total calculation mismatch", () => {
      const invoice: InvoiceRow = {
        row_number: 1,
        invoice_number: "FAC-001",
        total_ht: 1000,
        total_tva: 200,
        total_ttc: 1300, // Should be 1200
      };

      const results = validateSingleInvoice(invoice);
      const totalError = results.find(
        (r) => r.rule_key === "totals_coherence"
      );

      expect(totalError).toBeDefined();
      expect(totalError?.severity).toBe("error");
    });

    it("should detect future issue date", () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const invoice: InvoiceRow = {
        row_number: 1,
        invoice_number: "FAC-001",
        issue_date: futureDate.toISOString().split("T")[0],
      };

      const results = validateSingleInvoice(invoice);
      const dateError = results.find(
        (r) => r.rule_key === "issue_date_valid"
      );

      expect(dateError).toBeDefined();
      expect(dateError?.severity).toBe("error");
    });

    it("should detect due date before issue date", () => {
      const invoice: InvoiceRow = {
        row_number: 1,
        invoice_number: "FAC-001",
        issue_date: "2024-02-15",
        due_date: "2024-01-15", // Before issue date
      };

      const results = validateSingleInvoice(invoice);
      const dateError = results.find(
        (r) => r.rule_key === "due_date_coherence"
      );

      expect(dateError).toBeDefined();
    });

    it("should detect unusual VAT rates", () => {
      const invoice: InvoiceRow = {
        row_number: 1,
        invoice_number: "FAC-001",
        vat_breakdown: [{ rate: 15, base: 1000, amount: 150 }], // 15% is unusual
      };

      const results = validateSingleInvoice(invoice);
      const vatRateWarning = results.find(
        (r) => r.rule_key === "vat_rates_valid"
      );

      expect(vatRateWarning).toBeDefined();
      expect(vatRateWarning?.severity).toBe("warn");
    });

    it("should detect potential credit notes", () => {
      const invoice: InvoiceRow = {
        row_number: 1,
        invoice_number: "FAC-001",
        invoice_type: "invoice",
        total_ttc: -1200, // Negative amount
      };

      const results = validateSingleInvoice(invoice);
      const creditNoteInfo = results.find(
        (r) => r.rule_key === "credit_note_detection"
      );

      expect(creditNoteInfo).toBeDefined();
      expect(creditNoteInfo?.severity).toBe("info");
    });
  });

  describe("validateInvoices batch", () => {
    it("should detect duplicate invoice numbers", async () => {
      const invoices: InvoiceRow[] = [
        { row_number: 1, invoice_number: "FAC-001" },
        { row_number: 2, invoice_number: "FAC-001" }, // Duplicate
        { row_number: 3, invoice_number: "FAC-002" },
      ];

      const { results } = await validateInvoices(invoices, "test-import");
      const duplicateErrors = results.filter(
        (r) => r.rule_key === "invoice_number_unique"
      );

      expect(duplicateErrors.length).toBe(1);
      expect(duplicateErrors[0].row_number).toBe(2);
    });

    it("should calculate correct summary", async () => {
      const invoices: InvoiceRow[] = [
        {
          row_number: 1,
          invoice_number: "FAC-001",
          supplier_siren: "732829320",
          supplier_name: "Test",
          supplier_vat: "FR32732829320",
          supplier_address: { city: "Paris", postal_code: "75001", country_code: "FR" },
          customer_name: "Client",
          total_ht: 1000,
          total_tva: 200,
          total_ttc: 1200,
          issue_date: "2024-01-15",
        },
        {
          row_number: 2,
          invoice_number: null, // Missing - will have error
        },
      ];

      const { summary } = await validateInvoices(invoices, "test-import");

      expect(summary.total).toBe(2);
      expect(summary.errors).toBeGreaterThan(0);
    });
  });

  describe("getAvailableRules", () => {
    it("should return all available rules", () => {
      const rules = getAvailableRules();

      expect(rules.length).toBeGreaterThan(0);
      expect(rules.every((r) => r.key && r.name && r.description)).toBe(true);
    });

    it("should have rules for all categories", () => {
      const rules = getAvailableRules();
      const categories = new Set(rules.map((r) => r.category));

      expect(categories.has("identifiers")).toBe(true);
      expect(categories.has("dates")).toBe(true);
      expect(categories.has("amounts")).toBe(true);
      expect(categories.has("addresses")).toBe(true);
      expect(categories.has("general")).toBe(true);
    });
  });
});
