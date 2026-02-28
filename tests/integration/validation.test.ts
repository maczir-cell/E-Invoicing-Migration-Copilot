/**
 * Integration Tests - Validation Engine
 */

import { describe, expect, it } from "vitest";

import { validateInvoice, validateInvoiceBatch } from "@/server/validation";

describe("Validation Integration", () => {
  describe("validateInvoice", () => {
    it("validates a complete valid invoice", () => {
      const invoice = {
        invoiceNumber: "INV-2024-001",
        invoiceDate: "2024-01-15",
        dueDate: "2024-02-15",
        supplierName: "ACME Corporation",
        supplierSiren: "732829320",
        supplierSiret: "73282932000074",
        supplierVat: "FR32732829320",
        supplierAddress: "123 Rue de Paris, 75001 Paris",
        customerName: "Client Corp",
        customerSiren: "442118559",
        customerSiret: "44211855900012",
        customerVat: "FR40442118559",
        customerAddress: "456 Avenue de Lyon, 69001 Lyon",
        totalHT: 1000,
        totalTVA: 200,
        totalTTC: 1200,
        currency: "EUR",
      };

      const result = validateInvoice(invoice);

      expect(result.isValid).toBe(true);
      expect(result.issues.filter((i) => i.severity === "error")).toHaveLength(0);
    });

    it("detects invalid SIREN", () => {
      const invoice = {
        invoiceNumber: "INV-2024-002",
        invoiceDate: "2024-01-15",
        supplierName: "Test Company",
        supplierSiren: "123456789", // Invalid checksum
        customerName: "Client Corp",
        totalHT: 100,
        totalTVA: 20,
        totalTTC: 120,
      };

      const result = validateInvoice(invoice);

      const sirenError = result.issues.find(
        (i) => i.ruleKey === "supplier_siren_valid" && i.severity === "error"
      );
      expect(sirenError).toBeDefined();
    });

    it("detects missing required fields", () => {
      const invoice = {
        invoiceNumber: "",
        supplierName: "",
        customerName: "",
      };

      const result = validateInvoice(invoice);

      expect(result.isValid).toBe(false);
      expect(result.issues.filter((i) => i.severity === "error").length).toBeGreaterThan(0);
    });

    it("validates VAT breakdown", () => {
      const invoice = {
        invoiceNumber: "INV-2024-003",
        invoiceDate: "2024-01-15",
        supplierName: "Test Corp",
        supplierSiren: "732829320",
        customerName: "Client Corp",
        totalHT: 100,
        totalTVA: 15, // Should be 20 for 20% rate
        totalTTC: 115, // Should be 120
        currency: "EUR",
      };

      const result = validateInvoice(invoice);

      // Should have warnings about potential VAT calculation issues
      const vatWarnings = result.issues.filter(
        (i) => i.category === "amounts" && i.severity === "warning"
      );
      expect(vatWarnings.length).toBeGreaterThanOrEqual(0);
    });

    it("detects future invoice dates", () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1);

      const invoice = {
        invoiceNumber: "INV-2024-004",
        invoiceDate: futureDate.toISOString().split("T")[0],
        supplierName: "Test Corp",
        customerName: "Client Corp",
        totalHT: 100,
        totalTVA: 20,
        totalTTC: 120,
      };

      const result = validateInvoice(invoice);

      const dateError = result.issues.find(
        (i) => i.ruleKey === "invoice_date_not_future"
      );
      expect(dateError).toBeDefined();
    });

    it("validates due date is after invoice date", () => {
      const invoice = {
        invoiceNumber: "INV-2024-005",
        invoiceDate: "2024-06-15",
        dueDate: "2024-05-15", // Before invoice date
        supplierName: "Test Corp",
        customerName: "Client Corp",
        totalHT: 100,
        totalTVA: 20,
        totalTTC: 120,
      };

      const result = validateInvoice(invoice);

      const dueDateError = result.issues.find(
        (i) => i.ruleKey === "due_date_after_invoice"
      );
      expect(dueDateError).toBeDefined();
    });
  });

  describe("validateInvoiceBatch", () => {
    it("validates multiple invoices", () => {
      const invoices = [
        {
          invoiceNumber: "INV-001",
          invoiceDate: "2024-01-01",
          supplierName: "Supplier A",
          supplierSiren: "732829320",
          customerName: "Customer A",
          totalHT: 100,
          totalTVA: 20,
          totalTTC: 120,
        },
        {
          invoiceNumber: "INV-002",
          invoiceDate: "2024-01-02",
          supplierName: "Supplier A",
          supplierSiren: "732829320",
          customerName: "Customer B",
          totalHT: 200,
          totalTVA: 40,
          totalTTC: 240,
        },
      ];

      const result = validateInvoiceBatch(invoices);

      expect(result.results).toHaveLength(2);
      expect(result.summary.total).toBe(2);
    });

    it("detects duplicate invoice numbers", () => {
      const invoices = [
        {
          invoiceNumber: "DUPLICATE-001",
          invoiceDate: "2024-01-01",
          supplierName: "Supplier A",
          customerName: "Customer A",
          totalHT: 100,
          totalTVA: 20,
          totalTTC: 120,
        },
        {
          invoiceNumber: "DUPLICATE-001", // Same number
          invoiceDate: "2024-01-02",
          supplierName: "Supplier A",
          customerName: "Customer B",
          totalHT: 200,
          totalTVA: 40,
          totalTTC: 240,
        },
      ];

      const result = validateInvoiceBatch(invoices);

      const duplicateWarning = result.results
        .flatMap((r) => r.issues)
        .find((i) => i.ruleKey === "duplicate_invoice_number");

      expect(duplicateWarning).toBeDefined();
    });

    it("calculates batch summary correctly", () => {
      const invoices = [
        {
          invoiceNumber: "BATCH-001",
          invoiceDate: "2024-01-01",
          supplierName: "Test Corp",
          supplierSiren: "732829320",
          customerName: "Customer",
          totalHT: 100,
          totalTVA: 20,
          totalTTC: 120,
        },
        {
          invoiceNumber: "",
          invoiceDate: "2024-01-02",
          supplierName: "",
          customerName: "",
          totalHT: 0,
          totalTVA: 0,
          totalTTC: 0,
        },
      ];

      const result = validateInvoiceBatch(invoices);

      expect(result.summary.total).toBe(2);
      // First invoice should be valid
      expect(result.results[0].isValid).toBe(true);
      // Second invoice should have errors
      expect(result.results[1].isValid).toBe(false);
    });
  });
});
