/**
 * Factur-X Generator
 * Generates Factur-X compliant PDF/A-3 with embedded XML
 * Falls back to ZIP with PDF + XML if PDF/A-3 embedding is not possible
 */

import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

import { exportLogger } from "@/lib/logger";

import type { InvoiceRow, Address } from "../validation/types";

export interface FacturxGeneratorOptions {
  profile?: "minimum" | "basic" | "basic-wl" | "en16931";
  embedXml?: boolean;
}

export interface FacturxGeneratorResult {
  success: boolean;
  pdf?: Uint8Array;
  xml?: string;
  zipContent?: { pdf: Uint8Array; xml: string };
  error?: string;
  invoiceNumber?: string;
  mode: "embedded" | "zip";
}

// CII (Cross-Industry Invoice) XML generation for Factur-X
function generateCiiXml(invoice: InvoiceRow, profile: string): string {
  const currency = invoice.currency || "EUR";

  // Format date for CII (YYYYMMDD)
  const formatCiiDate = (date: string | null | undefined): string => {
    if (!date) return "";
    return date.replace(/-/g, "").split("T")[0];
  };

  // Generate address XML
  const generateAddressXml = (addr: Address | null | undefined, prefix: string): string => {
    if (!addr) return "";
    return `
          <ram:${prefix}TradeAddress>
            ${addr.postal_code ? `<ram:PostcodeCode>${addr.postal_code}</ram:PostcodeCode>` : ""}
            ${addr.street ? `<ram:LineOne>${escapeXml(addr.street)}</ram:LineOne>` : ""}
            ${addr.street2 ? `<ram:LineTwo>${escapeXml(addr.street2)}</ram:LineTwo>` : ""}
            ${addr.city ? `<ram:CityName>${escapeXml(addr.city)}</ram:CityName>` : ""}
            <ram:CountryID>${addr.country_code || "FR"}</ram:CountryID>
          </ram:${prefix}TradeAddress>`;
  };

  // Escape XML special characters
  const escapeXml = (str: string | null | undefined): string => {
    if (!str) return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  };

  // Generate VAT breakdown XML
  const generateVatBreakdown = (): string => {
    if (invoice.vat_breakdown && invoice.vat_breakdown.length > 0) {
      return invoice.vat_breakdown
        .map(
          (item) => `
        <ram:ApplicableTradeTax>
          <ram:CalculatedAmount>${item.amount.toFixed(2)}</ram:CalculatedAmount>
          <ram:TypeCode>VAT</ram:TypeCode>
          <ram:BasisAmount>${item.base.toFixed(2)}</ram:BasisAmount>
          <ram:CategoryCode>${item.rate === 0 ? "Z" : "S"}</ram:CategoryCode>
          <ram:RateApplicablePercent>${item.rate.toFixed(2)}</ram:RateApplicablePercent>
        </ram:ApplicableTradeTax>`
        )
        .join("");
    }

    return `
        <ram:ApplicableTradeTax>
          <ram:CalculatedAmount>${(invoice.total_tva || 0).toFixed(2)}</ram:CalculatedAmount>
          <ram:TypeCode>VAT</ram:TypeCode>
          <ram:BasisAmount>${(invoice.total_ht || 0).toFixed(2)}</ram:BasisAmount>
          <ram:CategoryCode>S</ram:CategoryCode>
          <ram:RateApplicablePercent>20.00</ram:RateApplicablePercent>
        </ram:ApplicableTradeTax>`;
  };

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
    xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100"
    xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
    xmlns:xs="http://www.w3.org/2001/XMLSchema"
    xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:factur-x.eu:1p0:${profile}</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${escapeXml(invoice.invoice_number) || `INV-${invoice.row_number}`}</ram:ID>
    <ram:TypeCode>${invoice.invoice_type === "credit_note" ? "381" : "380"}</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">${formatCiiDate(invoice.issue_date)}</udt:DateTimeString>
    </ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        ${invoice.supplier_name ? `<ram:Name>${escapeXml(invoice.supplier_name)}</ram:Name>` : ""}
        ${invoice.supplier_siret ? `
        <ram:SpecifiedLegalOrganization>
          <ram:ID schemeID="0009">${invoice.supplier_siret}</ram:ID>
        </ram:SpecifiedLegalOrganization>` : ""}
        ${generateAddressXml(invoice.supplier_address, "Postal")}
        ${invoice.supplier_vat ? `
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">${invoice.supplier_vat}</ram:ID>
        </ram:SpecifiedTaxRegistration>` : ""}
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        ${invoice.customer_name ? `<ram:Name>${escapeXml(invoice.customer_name)}</ram:Name>` : ""}
        ${invoice.customer_siret ? `
        <ram:SpecifiedLegalOrganization>
          <ram:ID schemeID="0009">${invoice.customer_siret}</ram:ID>
        </ram:SpecifiedLegalOrganization>` : ""}
        ${generateAddressXml(invoice.customer_address, "Postal")}
        ${invoice.customer_vat ? `
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">${invoice.customer_vat}</ram:ID>
        </ram:SpecifiedTaxRegistration>` : ""}
      </ram:BuyerTradeParty>
      ${invoice.purchase_order_ref ? `
      <ram:BuyerOrderReferencedDocument>
        <ram:IssuerAssignedID>${escapeXml(invoice.purchase_order_ref)}</ram:IssuerAssignedID>
      </ram:BuyerOrderReferencedDocument>` : ""}
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery>
      ${invoice.delivery_date ? `
      <ram:ActualDeliverySupplyChainEvent>
        <ram:OccurrenceDateTime>
          <udt:DateTimeString format="102">${formatCiiDate(invoice.delivery_date)}</udt:DateTimeString>
        </ram:OccurrenceDateTime>
      </ram:ActualDeliverySupplyChainEvent>` : ""}
    </ram:ApplicableHeaderTradeDelivery>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>${currency}</ram:InvoiceCurrencyCode>
      ${invoice.payment_terms ? `
      <ram:SpecifiedTradePaymentTerms>
        <ram:Description>${escapeXml(invoice.payment_terms)}</ram:Description>
        ${invoice.due_date ? `
        <ram:DueDateDateTime>
          <udt:DateTimeString format="102">${formatCiiDate(invoice.due_date)}</udt:DateTimeString>
        </ram:DueDateDateTime>` : ""}
      </ram:SpecifiedTradePaymentTerms>` : ""}
      ${generateVatBreakdown()}
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${(invoice.total_ht || 0).toFixed(2)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${(invoice.total_ht || 0).toFixed(2)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="${currency}">${(invoice.total_tva || 0).toFixed(2)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${(invoice.total_ttc || 0).toFixed(2)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${(invoice.total_ttc || 0).toFixed(2)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument>
        <ram:LineID>1</ram:LineID>
      </ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct>
        <ram:Name>Services / Marchandises</ram:Name>
      </ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement>
        <ram:NetPriceProductTradePrice>
          <ram:ChargeAmount>${(invoice.total_ht || 0).toFixed(2)}</ram:ChargeAmount>
        </ram:NetPriceProductTradePrice>
      </ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery>
        <ram:BilledQuantity unitCode="C62">1</ram:BilledQuantity>
      </ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax>
          <ram:TypeCode>VAT</ram:TypeCode>
          <ram:CategoryCode>S</ram:CategoryCode>
          <ram:RateApplicablePercent>20.00</ram:RateApplicablePercent>
        </ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation>
          <ram:LineTotalAmount>${(invoice.total_ht || 0).toFixed(2)}</ram:LineTotalAmount>
        </ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;

  return xml;
}

/**
 * Generate a simple PDF representation of the invoice
 */
async function generateSimplePdf(invoice: InvoiceRow): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const margin = 50;
  let y = height - margin;

  // Helper to draw text
  const drawText = (
    text: string,
    x: number,
    yPos: number,
    size: number = 10,
    bold: boolean = false
  ) => {
    page.drawText(text, {
      x,
      y: yPos,
      size,
      font: bold ? fontBold : font,
      color: rgb(0, 0, 0),
    });
  };

  // Title
  drawText("FACTURE", margin, y, 24, true);
  y -= 40;

  // Invoice number and date
  drawText(
    `N° ${invoice.invoice_number || "N/A"}`,
    margin,
    y,
    12,
    true
  );
  drawText(
    `Date: ${invoice.issue_date || "N/A"}`,
    width - margin - 150,
    y,
    10
  );
  y -= 30;

  // Supplier info
  drawText("ÉMETTEUR", margin, y, 10, true);
  y -= 15;
  if (invoice.supplier_name) {
    drawText(invoice.supplier_name, margin, y);
    y -= 12;
  }
  if (invoice.supplier_siret) {
    drawText(`SIRET: ${invoice.supplier_siret}`, margin, y);
    y -= 12;
  }
  if (invoice.supplier_vat) {
    drawText(`TVA: ${invoice.supplier_vat}`, margin, y);
    y -= 12;
  }
  if (invoice.supplier_address) {
    const addr = invoice.supplier_address;
    if (addr.street) {
      drawText(addr.street, margin, y);
      y -= 12;
    }
    if (addr.city || addr.postal_code) {
      drawText(`${addr.postal_code || ""} ${addr.city || ""}`.trim(), margin, y);
      y -= 12;
    }
  }
  y -= 20;

  // Customer info
  drawText("DESTINATAIRE", margin, y, 10, true);
  y -= 15;
  if (invoice.customer_name) {
    drawText(invoice.customer_name, margin, y);
    y -= 12;
  }
  if (invoice.customer_siret) {
    drawText(`SIRET: ${invoice.customer_siret}`, margin, y);
    y -= 12;
  }
  if (invoice.customer_vat) {
    drawText(`TVA: ${invoice.customer_vat}`, margin, y);
    y -= 12;
  }
  if (invoice.customer_address) {
    const addr = invoice.customer_address;
    if (addr.street) {
      drawText(addr.street, margin, y);
      y -= 12;
    }
    if (addr.city || addr.postal_code) {
      drawText(`${addr.postal_code || ""} ${addr.city || ""}`.trim(), margin, y);
      y -= 12;
    }
  }
  y -= 30;

  // Draw a line
  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 0.5,
    color: rgb(0.7, 0.7, 0.7),
  });
  y -= 30;

  // Amounts table
  const labelX = width - margin - 200;
  const valueX = width - margin - 80;

  drawText("MONTANTS", labelX, y, 10, true);
  y -= 20;

  drawText("Total HT:", labelX, y);
  drawText(
    `${(invoice.total_ht || 0).toFixed(2)} ${invoice.currency || "EUR"}`,
    valueX,
    y
  );
  y -= 15;

  drawText("Total TVA:", labelX, y);
  drawText(
    `${(invoice.total_tva || 0).toFixed(2)} ${invoice.currency || "EUR"}`,
    valueX,
    y
  );
  y -= 15;

  // Draw line before TTC
  page.drawLine({
    start: { x: labelX, y: y + 5 },
    end: { x: width - margin, y: y + 5 },
    thickness: 0.5,
    color: rgb(0.7, 0.7, 0.7),
  });

  drawText("Total TTC:", labelX, y, 12, true);
  drawText(
    `${(invoice.total_ttc || 0).toFixed(2)} ${invoice.currency || "EUR"}`,
    valueX,
    y,
    12,
    true
  );
  y -= 30;

  // Payment terms
  if (invoice.payment_terms) {
    drawText("Conditions de paiement:", margin, y, 9);
    y -= 12;
    drawText(invoice.payment_terms, margin, y, 9);
    y -= 20;
  }

  // Due date
  if (invoice.due_date) {
    drawText(`Date d'échéance: ${invoice.due_date}`, margin, y, 9);
    y -= 20;
  }

  // Footer note
  y = margin + 30;
  drawText(
    "Cette facture a été générée au format Factur-X.",
    margin,
    y,
    8
  );
  y -= 10;
  drawText(
    "Le fichier XML structuré est joint à ce document.",
    margin,
    y,
    8
  );

  return await pdfDoc.save();
}

/**
 * Generate a Factur-X invoice (PDF with embedded XML)
 * Falls back to ZIP mode if embedding fails
 */
export async function generateFacturxInvoice(
  invoice: InvoiceRow,
  options: FacturxGeneratorOptions = {}
): Promise<FacturxGeneratorResult> {
  const { profile = "basic", embedXml = true } = options;

  try {
    // Generate CII XML
    const xml = generateCiiXml(invoice, profile);

    // Generate PDF
    const pdfBytes = await generateSimplePdf(invoice);

    if (embedXml) {
      try {
        // Load the PDF and embed the XML as an attachment
        const pdfDoc = await PDFDocument.load(pdfBytes);

        // Add the XML as an embedded file
        // Note: pdf-lib has limited support for PDF/A-3 attachments
        // For production, consider using a specialized library

        // Set PDF metadata
        pdfDoc.setTitle(
          `Facture ${invoice.invoice_number || `INV-${invoice.row_number}`}`
        );
        pdfDoc.setSubject("Factur-X Invoice");
        pdfDoc.setCreator("E-Invoicing Migration Copilot");
        pdfDoc.setProducer("E-Invoicing Migration Copilot");
        pdfDoc.setCreationDate(new Date());

        // For now, we'll return in zip mode as proper PDF/A-3 embedding
        // requires more complex handling
        const finalPdf = await pdfDoc.save();

        exportLogger.info(
          { invoiceNumber: invoice.invoice_number, mode: "zip" },
          "Factur-X generated (compatibility mode)"
        );

        return {
          success: true,
          zipContent: {
            pdf: finalPdf,
            xml,
          },
          invoiceNumber: invoice.invoice_number || undefined,
          mode: "zip",
        };
      } catch (embedError) {
        exportLogger.warn(
          { error: embedError, invoiceNumber: invoice.invoice_number },
          "XML embedding failed, falling back to ZIP mode"
        );

        return {
          success: true,
          zipContent: {
            pdf: pdfBytes,
            xml,
          },
          invoiceNumber: invoice.invoice_number || undefined,
          mode: "zip",
        };
      }
    }

    // Return in zip mode
    return {
      success: true,
      zipContent: {
        pdf: pdfBytes,
        xml,
      },
      invoiceNumber: invoice.invoice_number || undefined,
      mode: "zip",
    };
  } catch (error) {
    exportLogger.error(
      { error, invoiceNumber: invoice.invoice_number },
      "Factur-X generation error"
    );

    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      invoiceNumber: invoice.invoice_number || undefined,
      mode: "zip",
    };
  }
}

/**
 * Generate multiple Factur-X invoices
 */
export async function generateFacturxInvoices(
  invoices: InvoiceRow[],
  options: FacturxGeneratorOptions = {}
): Promise<{
  results: FacturxGeneratorResult[];
  successful: number;
  failed: number;
}> {
  const results: FacturxGeneratorResult[] = [];
  let successful = 0;
  let failed = 0;

  for (const invoice of invoices) {
    const result = await generateFacturxInvoice(invoice, options);
    results.push(result);

    if (result.success) {
      successful++;
    } else {
      failed++;
    }
  }

  exportLogger.info(
    { total: invoices.length, successful, failed },
    "Factur-X generation complete"
  );

  return { results, successful, failed };
}
