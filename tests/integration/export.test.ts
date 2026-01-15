/**
 * Integration Tests - Export Generators
 */

import { describe, expect, it } from "vitest";

import { generateUblInvoice } from "@/server/export/ubl-generator";
import { generateFacturXXml } from "@/server/export/facturx-generator";

describe("Export Integration", () => {
  const sampleInvoice = {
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
    paymentTerms: "Net 30",
  };

  describe("UBL Generator", () => {
    it("generates valid UBL 2.1 XML", () => {
      const result = generateUblInvoice(sampleInvoice);

      expect(result.success).toBe(true);
      expect(result.xml).toBeDefined();
      expect(result.xml).toContain('xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"');
    });

    it("includes invoice number", () => {
      const result = generateUblInvoice(sampleInvoice);

      expect(result.xml).toContain("<cbc:ID>INV-2024-001</cbc:ID>");
    });

    it("includes supplier information", () => {
      const result = generateUblInvoice(sampleInvoice);

      expect(result.xml).toContain("ACME Corporation");
      expect(result.xml).toContain("FR32732829320");
    });

    it("includes customer information", () => {
      const result = generateUblInvoice(sampleInvoice);

      expect(result.xml).toContain("Client Corp");
      expect(result.xml).toContain("FR40442118559");
    });

    it("includes monetary totals", () => {
      const result = generateUblInvoice(sampleInvoice);

      expect(result.xml).toContain("<cbc:PayableAmount");
      expect(result.xml).toContain("1200");
    });

    it("includes tax information", () => {
      const result = generateUblInvoice(sampleInvoice);

      expect(result.xml).toContain("<cac:TaxTotal>");
      expect(result.xml).toContain("<cbc:TaxAmount");
    });

    it("uses EUR as default currency", () => {
      const result = generateUblInvoice(sampleInvoice);

      expect(result.xml).toContain('currencyID="EUR"');
    });

    it("handles missing optional fields", () => {
      const minimalInvoice = {
        invoiceNumber: "MIN-001",
        invoiceDate: "2024-01-01",
        supplierName: "Supplier",
        customerName: "Customer",
        totalHT: 100,
        totalTVA: 20,
        totalTTC: 120,
      };

      const result = generateUblInvoice(minimalInvoice);

      expect(result.success).toBe(true);
      expect(result.xml).toBeDefined();
    });
  });

  describe("Factur-X Generator", () => {
    it("generates valid CII XML", () => {
      const result = generateFacturXXml(sampleInvoice);

      expect(result.success).toBe(true);
      expect(result.xml).toBeDefined();
      expect(result.xml).toContain("CrossIndustryInvoice");
    });

    it("includes header exchange document", () => {
      const result = generateFacturXXml(sampleInvoice);

      expect(result.xml).toContain("<ram:ExchangedDocument>");
      expect(result.xml).toContain("<ram:ID>INV-2024-001</ram:ID>");
    });

    it("includes supplier trade party", () => {
      const result = generateFacturXXml(sampleInvoice);

      expect(result.xml).toContain("<ram:SellerTradeParty>");
      expect(result.xml).toContain("ACME Corporation");
    });

    it("includes buyer trade party", () => {
      const result = generateFacturXXml(sampleInvoice);

      expect(result.xml).toContain("<ram:BuyerTradeParty>");
      expect(result.xml).toContain("Client Corp");
    });

    it("includes settlement monetary summation", () => {
      const result = generateFacturXXml(sampleInvoice);

      expect(result.xml).toContain("<ram:SpecifiedTradeSettlementHeaderMonetarySummation>");
      expect(result.xml).toContain("<ram:TaxBasisTotalAmount>");
    });

    it("generates with EN16931 profile by default", () => {
      const result = generateFacturXXml(sampleInvoice);

      expect(result.xml).toContain("urn:factur-x.eu");
    });
  });

  describe("Export Error Handling", () => {
    it("handles empty invoice number", () => {
      const invalidInvoice = {
        ...sampleInvoice,
        invoiceNumber: "",
      };

      const result = generateUblInvoice(invalidInvoice);

      // Should still generate (generator doesn't validate)
      expect(result.xml).toBeDefined();
    });

    it("handles zero amounts", () => {
      const zeroInvoice = {
        ...sampleInvoice,
        totalHT: 0,
        totalTVA: 0,
        totalTTC: 0,
      };

      const result = generateUblInvoice(zeroInvoice);

      expect(result.success).toBe(true);
      expect(result.xml).toContain("0");
    });

    it("handles special characters in names", () => {
      const specialInvoice = {
        ...sampleInvoice,
        supplierName: "Test & Co <Special>",
        customerName: 'Client "Test"',
      };

      const result = generateUblInvoice(specialInvoice);

      expect(result.success).toBe(true);
      // XML should escape special characters
      expect(result.xml).not.toContain("<Special>");
    });
  });
});
