/**
 * UBL Export API Route
 * Generates UBL 2.1 XML exports
 */

import { NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/config";
import logger from "@/lib/logger";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { generateUblInvoice } from "@/server/export/ubl-generator";

const exportLogger = logger.child({ module: "api-export-ubl" });

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse request body
    const body = await request.json();
    const { invoiceIds, dossierId, organisationId } = body;

    if (!invoiceIds?.length || !dossierId || !organisationId) {
      return NextResponse.json(
        { error: "Missing required fields: invoiceIds, dossierId, organisationId" },
        { status: 400 }
      );
    }

    // Verify user has access to organisation
    const { data: membership } = await supabase
      .from("memberships")
      .select("role")
      .eq("user_id", user.id)
      .eq("organisation_id", organisationId)
      .single();

    if (!membership) {
      return NextResponse.json(
        { error: "No access to this organisation" },
        { status: 403 }
      );
    }

    // Check role permissions
    if (!["owner", "admin", "staff"].includes(membership.role)) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    const serviceClient = createServiceClient();

    // Fetch invoice rows
    const { data: invoices, error: fetchError } = await serviceClient
      .from("invoice_rows")
      .select("*")
      .in("id", invoiceIds)
      .eq("organisation_id", organisationId)
      .eq("dossier_id", dossierId);

    if (fetchError || !invoices?.length) {
      return NextResponse.json(
        { error: "Invoices not found" },
        { status: 404 }
      );
    }

    exportLogger.info(
      { dossierId, invoiceCount: invoices.length },
      "Starting UBL export"
    );

    const exports: Array<{
      invoiceNumber: string;
      fileName: string;
      success: boolean;
      error?: string;
    }> = [];

    // Generate UBL for each invoice
    for (const invoice of invoices) {
      try {
        const result = generateUblInvoice({
          invoiceNumber: invoice.invoice_number,
          invoiceDate: invoice.invoice_date,
          dueDate: invoice.due_date,
          supplierName: invoice.supplier_name,
          supplierSiren: invoice.supplier_siren,
          supplierSiret: invoice.supplier_siret,
          supplierVat: invoice.supplier_vat,
          supplierAddress: invoice.supplier_address,
          customerName: invoice.customer_name,
          customerSiren: invoice.customer_siren,
          customerSiret: invoice.customer_siret,
          customerVat: invoice.customer_vat,
          customerAddress: invoice.customer_address,
          totalHT: invoice.total_ht,
          totalTVA: invoice.total_tva,
          totalTTC: invoice.total_ttc,
          currency: invoice.currency || "EUR",
          paymentTerms: invoice.payment_terms,
        });

        if (result.success && result.xml) {
          const fileName = `${invoice.invoice_number.replace(/[^a-zA-Z0-9]/g, "_")}_ubl.xml`;
          const filePath = `${organisationId}/${dossierId}/exports/${Date.now()}-${fileName}`;

          // Upload to storage
          const { error: uploadError } = await serviceClient.storage
            .from(env.STORAGE_BUCKET_EXPORTS)
            .upload(filePath, result.xml, {
              contentType: "application/xml",
            });

          if (uploadError) {
            throw new Error(`Upload failed: ${uploadError.message}`);
          }

          // Create export record
          await serviceClient.from("exports").insert({
            organisation_id: organisationId,
            dossier_id: dossierId,
            format: "ubl",
            file_path: filePath,
            file_name: fileName,
            invoice_count: 1,
            invoice_ids: [invoice.id],
            status: "completed",
            exported_by: user.id,
            metadata: {
              invoiceNumber: invoice.invoice_number,
              generatedAt: new Date().toISOString(),
            },
          });

          exports.push({
            invoiceNumber: invoice.invoice_number,
            fileName,
            success: true,
          });
        } else {
          exports.push({
            invoiceNumber: invoice.invoice_number,
            fileName: "",
            success: false,
            error: result.errors?.join(", ") || "Generation failed",
          });
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        exports.push({
          invoiceNumber: invoice.invoice_number,
          fileName: "",
          success: false,
          error: errorMessage,
        });
      }
    }

    const successCount = exports.filter((e) => e.success).length;
    const failCount = exports.filter((e) => !e.success).length;

    // Log audit entry
    await serviceClient.from("audit_logs").insert({
      organisation_id: organisationId,
      user_id: user.id,
      action: "export_created",
      entity_type: "export",
      new_data: {
        format: "ubl",
        invoice_count: invoices.length,
        success_count: successCount,
        fail_count: failCount,
      },
    });

    exportLogger.info(
      { successCount, failCount },
      "UBL export completed"
    );

    return NextResponse.json({
      success: true,
      exports,
      summary: {
        total: invoices.length,
        succeeded: successCount,
        failed: failCount,
      },
    });
  } catch (error) {
    exportLogger.error({ error }, "UBL export failed");
    return NextResponse.json(
      { error: "Export failed" },
      { status: 500 }
    );
  }
}
