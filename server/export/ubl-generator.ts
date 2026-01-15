/**
 * UBL 2.1 Invoice Generator
 * Generates UBL 2.1 compliant XML for French e-invoicing
 */

import { create } from "js2xmlparser";

import { exportLogger } from "@/lib/logger";

import type { InvoiceRow, Address } from "../validation/types";

export interface UblGeneratorOptions {
  customizationId?: string;
  profileId?: string;
  includeExtensions?: boolean;
}

export interface UblGeneratorResult {
  success: boolean;
  xml?: string;
  error?: string;
  invoiceNumber?: string;
}

// UBL 2.1 namespace declarations
const UBL_NAMESPACES = {
  "@": {
    xmlns: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
    "xmlns:cac":
      "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
    "xmlns:cbc":
      "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
  },
};

/**
 * Format date for UBL (YYYY-MM-DD)
 */
function formatUblDate(date: string | null | undefined): string | undefined {
  if (!date) return undefined;
  return date.split("T")[0];
}

/**
 * Generate UBL party structure
 */
function generateParty(
  name: string | null | undefined,
  siren: string | null | undefined,
  siret: string | null | undefined,
  vat: string | null | undefined,
  address: Address | null | undefined,
  isSupplier: boolean
): Record<string, unknown> {
  const party: Record<string, unknown> = {};

  // Party identification
  const partyIdentifications: Array<Record<string, unknown>> = [];

  if (siret) {
    partyIdentifications.push({
      "cbc:ID": {
        "@": { schemeID: "0009" }, // SIRET scheme
        "#": siret,
      },
    });
  } else if (siren) {
    partyIdentifications.push({
      "cbc:ID": {
        "@": { schemeID: "0002" }, // SIREN scheme
        "#": siren,
      },
    });
  }

  if (partyIdentifications.length > 0) {
    party["cac:PartyIdentification"] = partyIdentifications;
  }

  // Party name
  if (name) {
    party["cac:PartyName"] = {
      "cbc:Name": name,
    };
  }

  // Postal address
  if (address) {
    const postalAddress: Record<string, unknown> = {};

    if (address.street) {
      postalAddress["cbc:StreetName"] = address.street;
    }
    if (address.street2) {
      postalAddress["cbc:AdditionalStreetName"] = address.street2;
    }
    if (address.city) {
      postalAddress["cbc:CityName"] = address.city;
    }
    if (address.postal_code) {
      postalAddress["cbc:PostalZone"] = address.postal_code;
    }
    if (address.country_code || address.country) {
      postalAddress["cac:Country"] = {
        "cbc:IdentificationCode": address.country_code || "FR",
      };
    }

    if (Object.keys(postalAddress).length > 0) {
      party["cac:PostalAddress"] = postalAddress;
    }
  }

  // VAT registration
  if (vat) {
    party["cac:PartyTaxScheme"] = {
      "cbc:CompanyID": vat,
      "cac:TaxScheme": {
        "cbc:ID": "VAT",
      },
    };
  }

  // Legal entity
  if (name) {
    const legalEntity: Record<string, unknown> = {
      "cbc:RegistrationName": name,
    };

    if (siret) {
      legalEntity["cbc:CompanyID"] = {
        "@": { schemeID: "0009" },
        "#": siret,
      };
    } else if (siren) {
      legalEntity["cbc:CompanyID"] = {
        "@": { schemeID: "0002" },
        "#": siren,
      };
    }

    party["cac:PartyLegalEntity"] = legalEntity;
  }

  return party;
}

/**
 * Generate VAT breakdown (TaxTotal)
 */
function generateTaxTotal(
  totalTva: number | null | undefined,
  vatBreakdown: Array<{ rate: number; base: number; amount: number }> | null | undefined,
  currency: string
): Record<string, unknown> {
  const taxTotal: Record<string, unknown> = {
    "cbc:TaxAmount": {
      "@": { currencyID: currency },
      "#": (totalTva || 0).toFixed(2),
    },
  };

  if (vatBreakdown && vatBreakdown.length > 0) {
    taxTotal["cac:TaxSubtotal"] = vatBreakdown.map((item) => ({
      "cbc:TaxableAmount": {
        "@": { currencyID: currency },
        "#": item.base.toFixed(2),
      },
      "cbc:TaxAmount": {
        "@": { currencyID: currency },
        "#": item.amount.toFixed(2),
      },
      "cac:TaxCategory": {
        "cbc:ID": item.rate === 0 ? "Z" : "S", // Z = Zero rate, S = Standard
        "cbc:Percent": item.rate.toFixed(2),
        "cac:TaxScheme": {
          "cbc:ID": "VAT",
        },
      },
    }));
  } else {
    // Single tax subtotal when no breakdown provided
    taxTotal["cac:TaxSubtotal"] = {
      "cbc:TaxableAmount": {
        "@": { currencyID: currency },
        "#": "0.00",
      },
      "cbc:TaxAmount": {
        "@": { currencyID: currency },
        "#": (totalTva || 0).toFixed(2),
      },
      "cac:TaxCategory": {
        "cbc:ID": "S",
        "cbc:Percent": "20.00",
        "cac:TaxScheme": {
          "cbc:ID": "VAT",
        },
      },
    };
  }

  return taxTotal;
}

/**
 * Generate a single UBL invoice
 */
export function generateUblInvoice(
  invoice: InvoiceRow,
  options: UblGeneratorOptions = {}
): UblGeneratorResult {
  const {
    customizationId = "urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:basic",
    profileId = "urn:fdc:peppol.eu:2017:poacc:billing:01:1.0",
  } = options;

  try {
    const currency = invoice.currency || "EUR";

    // Build invoice structure
    const invoiceData: Record<string, unknown> = {
      ...UBL_NAMESPACES,
      "cbc:CustomizationID": customizationId,
      "cbc:ProfileID": profileId,
      "cbc:ID": invoice.invoice_number || `INV-${invoice.row_number}`,
      "cbc:IssueDate": formatUblDate(invoice.issue_date),
      "cbc:InvoiceTypeCode":
        invoice.invoice_type === "credit_note" ? "381" : "380",
      "cbc:DocumentCurrencyCode": currency,
    };

    // Due date
    if (invoice.due_date) {
      invoiceData["cbc:DueDate"] = formatUblDate(invoice.due_date);
    }

    // Purchase order reference
    if (invoice.purchase_order_ref) {
      invoiceData["cac:OrderReference"] = {
        "cbc:ID": invoice.purchase_order_ref,
      };
    }

    // Contract reference
    if (invoice.contract_ref) {
      invoiceData["cac:ContractDocumentReference"] = {
        "cbc:ID": invoice.contract_ref,
      };
    }

    // Supplier party (AccountingSupplierParty)
    invoiceData["cac:AccountingSupplierParty"] = {
      "cac:Party": generateParty(
        invoice.supplier_name,
        invoice.supplier_siren,
        invoice.supplier_siret,
        invoice.supplier_vat,
        invoice.supplier_address,
        true
      ),
    };

    // Customer party (AccountingCustomerParty)
    invoiceData["cac:AccountingCustomerParty"] = {
      "cac:Party": generateParty(
        invoice.customer_name,
        invoice.customer_siren,
        invoice.customer_siret,
        invoice.customer_vat,
        invoice.customer_address,
        false
      ),
    };

    // Delivery (if delivery date or address provided)
    if (invoice.delivery_date || invoice.delivery_address) {
      const delivery: Record<string, unknown> = {};

      if (invoice.delivery_date) {
        delivery["cbc:ActualDeliveryDate"] = formatUblDate(invoice.delivery_date);
      }

      if (invoice.delivery_address) {
        const addr = invoice.delivery_address;
        delivery["cac:DeliveryLocation"] = {
          "cac:Address": {
            "cbc:StreetName": addr.street,
            "cbc:CityName": addr.city,
            "cbc:PostalZone": addr.postal_code,
            "cac:Country": {
              "cbc:IdentificationCode": addr.country_code || "FR",
            },
          },
        };
      }

      invoiceData["cac:Delivery"] = delivery;
    }

    // Payment means
    if (invoice.payment_means || invoice.bank_account) {
      const paymentMeans: Record<string, unknown> = {
        "cbc:PaymentMeansCode": "30", // Credit transfer
      };

      if (invoice.bank_account?.iban) {
        paymentMeans["cac:PayeeFinancialAccount"] = {
          "cbc:ID": invoice.bank_account.iban,
        };

        if (invoice.bank_account.bic) {
          paymentMeans["cac:PayeeFinancialAccount"]["cac:FinancialInstitutionBranch"] = {
            "cbc:ID": invoice.bank_account.bic,
          };
        }
      }

      invoiceData["cac:PaymentMeans"] = paymentMeans;
    }

    // Payment terms
    if (invoice.payment_terms) {
      invoiceData["cac:PaymentTerms"] = {
        "cbc:Note": invoice.payment_terms,
      };
    }

    // Tax total
    invoiceData["cac:TaxTotal"] = generateTaxTotal(
      invoice.total_tva,
      invoice.vat_breakdown,
      currency
    );

    // Legal monetary total
    invoiceData["cac:LegalMonetaryTotal"] = {
      "cbc:LineExtensionAmount": {
        "@": { currencyID: currency },
        "#": (invoice.total_ht || 0).toFixed(2),
      },
      "cbc:TaxExclusiveAmount": {
        "@": { currencyID: currency },
        "#": (invoice.total_ht || 0).toFixed(2),
      },
      "cbc:TaxInclusiveAmount": {
        "@": { currencyID: currency },
        "#": (invoice.total_ttc || 0).toFixed(2),
      },
      "cbc:PayableAmount": {
        "@": { currencyID: currency },
        "#": (invoice.total_ttc || 0).toFixed(2),
      },
    };

    // Invoice lines
    if (invoice.line_items && invoice.line_items.length > 0) {
      invoiceData["cac:InvoiceLine"] = invoice.line_items.map((item, index) => ({
        "cbc:ID": String(index + 1),
        "cbc:InvoicedQuantity": {
          "@": { unitCode: item.unit || "C62" }, // C62 = unit
          "#": String(item.quantity || 1),
        },
        "cbc:LineExtensionAmount": {
          "@": { currencyID: currency },
          "#": (item.total_ht || 0).toFixed(2),
        },
        "cac:Item": {
          "cbc:Name": item.description,
          "cac:ClassifiedTaxCategory": {
            "cbc:ID": "S",
            "cbc:Percent": (item.vat_rate || 20).toFixed(2),
            "cac:TaxScheme": {
              "cbc:ID": "VAT",
            },
          },
        },
        "cac:Price": {
          "cbc:PriceAmount": {
            "@": { currencyID: currency },
            "#": (item.unit_price || 0).toFixed(2),
          },
        },
      }));
    } else {
      // Minimum required invoice line
      invoiceData["cac:InvoiceLine"] = {
        "cbc:ID": "1",
        "cbc:InvoicedQuantity": {
          "@": { unitCode: "C62" },
          "#": "1",
        },
        "cbc:LineExtensionAmount": {
          "@": { currencyID: currency },
          "#": (invoice.total_ht || 0).toFixed(2),
        },
        "cac:Item": {
          "cbc:Name": "Services / Marchandises",
          "cac:ClassifiedTaxCategory": {
            "cbc:ID": "S",
            "cbc:Percent": "20.00",
            "cac:TaxScheme": {
              "cbc:ID": "VAT",
            },
          },
        },
        "cac:Price": {
          "cbc:PriceAmount": {
            "@": { currencyID: currency },
            "#": (invoice.total_ht || 0).toFixed(2),
          },
        },
      };
    }

    // Generate XML
    const xml = create("Invoice", invoiceData, {
      declaration: {
        include: true,
        encoding: "UTF-8",
      },
      format: {
        pretty: true,
        indent: "  ",
      },
    });

    return {
      success: true,
      xml,
      invoiceNumber: invoice.invoice_number || undefined,
    };
  } catch (error) {
    exportLogger.error(
      { error, invoiceNumber: invoice.invoice_number },
      "UBL generation error"
    );

    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      invoiceNumber: invoice.invoice_number || undefined,
    };
  }
}

/**
 * Generate multiple UBL invoices
 */
export function generateUblInvoices(
  invoices: InvoiceRow[],
  options: UblGeneratorOptions = {}
): {
  results: UblGeneratorResult[];
  successful: number;
  failed: number;
} {
  const results: UblGeneratorResult[] = [];
  let successful = 0;
  let failed = 0;

  for (const invoice of invoices) {
    const result = generateUblInvoice(invoice, options);
    results.push(result);

    if (result.success) {
      successful++;
    } else {
      failed++;
    }
  }

  exportLogger.info(
    { total: invoices.length, successful, failed },
    "UBL generation complete"
  );

  return { results, successful, failed };
}
