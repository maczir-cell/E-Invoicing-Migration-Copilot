/**
 * Unit Tests for Utility Functions
 */

import { describe, it, expect } from "vitest";

import {
  validateSiren,
  validateSiret,
  validateFrenchVat,
  validateEuVat,
  formatCurrency,
  generateInvoiceHash,
  validateVatBreakdown,
  slugify,
  truncate,
} from "@/lib/utils";

describe("SIREN validation", () => {
  it("should validate correct SIREN numbers", () => {
    // These are examples - real SIRENs should be validated
    expect(validateSiren("732829320")).toBe(true); // Luhn valid
    expect(validateSiren("443061841")).toBe(true);
  });

  it("should reject invalid SIREN numbers", () => {
    expect(validateSiren("123456789")).toBe(false); // Invalid checksum
    expect(validateSiren("12345678")).toBe(false); // Too short
    expect(validateSiren("1234567890")).toBe(false); // Too long
    expect(validateSiren("12345678a")).toBe(false); // Contains letter
    expect(validateSiren("")).toBe(false); // Empty
  });
});

describe("SIRET validation", () => {
  it("should validate correct SIRET numbers", () => {
    expect(validateSiret("73282932000074")).toBe(true);
  });

  it("should reject invalid SIRET numbers", () => {
    expect(validateSiret("12345678901234")).toBe(false); // Invalid checksum
    expect(validateSiret("1234567890123")).toBe(false); // Too short
    expect(validateSiret("123456789012345")).toBe(false); // Too long
  });
});

describe("French VAT validation", () => {
  it("should validate correct French VAT numbers", () => {
    expect(validateFrenchVat("FR32732829320")).toBe(true);
  });

  it("should reject invalid French VAT numbers", () => {
    expect(validateFrenchVat("FR00123456789")).toBe(false);
    expect(validateFrenchVat("DE123456789")).toBe(false);
    expect(validateFrenchVat("")).toBe(false);
  });
});

describe("EU VAT validation", () => {
  it("should validate various EU VAT formats", () => {
    // These are format validations only
    expect(validateEuVat("DE123456789")).toBe(true);
    expect(validateEuVat("BE0123456789")).toBe(true);
    expect(validateEuVat("IT12345678901")).toBe(true);
  });

  it("should reject invalid EU VAT numbers", () => {
    expect(validateEuVat("XX123456789")).toBe(false);
    expect(validateEuVat("")).toBe(false);
    expect(validateEuVat("12345")).toBe(false);
  });
});

describe("Currency formatting", () => {
  it("should format EUR correctly", () => {
    const result = formatCurrency(1234.56, "EUR", "fr-FR");
    expect(result).toContain("1");
    expect(result).toContain("234");
    expect(result).toContain("56");
  });

  it("should handle different currencies", () => {
    const usd = formatCurrency(100, "USD", "en-US");
    expect(usd).toContain("$");
    expect(usd).toContain("100");
  });
});

describe("Invoice hash generation", () => {
  it("should generate consistent hashes", () => {
    const invoice = {
      invoice_number: "FAC-001",
      issue_date: "2024-01-15",
      total_ttc: 1200.00,
      supplier_siret: "12345678901234",
    };

    const hash1 = generateInvoiceHash(invoice);
    const hash2 = generateInvoiceHash(invoice);

    expect(hash1).toBe(hash2);
  });

  it("should generate different hashes for different invoices", () => {
    const invoice1 = {
      invoice_number: "FAC-001",
      issue_date: "2024-01-15",
      total_ttc: 1200.00,
    };

    const invoice2 = {
      invoice_number: "FAC-002",
      issue_date: "2024-01-15",
      total_ttc: 1200.00,
    };

    expect(generateInvoiceHash(invoice1)).not.toBe(generateInvoiceHash(invoice2));
  });
});

describe("VAT breakdown validation", () => {
  it("should validate correct VAT breakdown", () => {
    const result = validateVatBreakdown(
      1000,
      200,
      1200,
      [{ rate: 20, base: 1000, amount: 200 }]
    );

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("should detect total mismatch", () => {
    const result = validateVatBreakdown(
      1000,
      200,
      1300, // Wrong TTC
      [{ rate: 20, base: 1000, amount: 200 }]
    );

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("should detect VAT calculation errors", () => {
    const result = validateVatBreakdown(
      1000,
      250, // Wrong TVA
      1200,
      [{ rate: 20, base: 1000, amount: 250 }] // Wrong amount
    );

    expect(result.valid).toBe(false);
  });
});

describe("String utilities", () => {
  it("should slugify text correctly", () => {
    expect(slugify("Hello World")).toBe("hello-world");
    expect(slugify("Café Résumé")).toBe("cafe-resume");
    expect(slugify("Test  Multiple   Spaces")).toBe("test-multiple-spaces");
  });

  it("should truncate text correctly", () => {
    expect(truncate("Hello World", 5)).toBe("He...");
    expect(truncate("Hi", 10)).toBe("Hi");
    expect(truncate("Hello World", 11)).toBe("Hello World");
  });
});
