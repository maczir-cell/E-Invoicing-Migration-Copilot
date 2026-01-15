/**
 * CSV Import API Route
 * Handles CSV file uploads and parsing
 */

import { NextRequest, NextResponse } from "next/server";

import { env, FILE_LIMITS } from "@/lib/config";
import logger from "@/lib/logger";
import { checkRateLimit, getIdentifier, rateLimitHeaders } from "@/lib/rate-limit";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { parseCSV } from "@/server/import/csv-parser";
import { validateInvoiceBatch } from "@/server/validation";

const importLogger = logger.child({ module: "api-import-csv" });

// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Sanitize filename to prevent path traversal
function sanitizeFileName(fileName: string): string {
  return fileName
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.{2,}/g, "_")
    .slice(0, 255);
}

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

    // Rate limiting
    const identifier = getIdentifier(request, user.id);
    const rateLimitResult = await checkRateLimit(identifier, "import");

    if (!rateLimitResult.success) {
      importLogger.warn({ userId: user.id }, "Rate limit exceeded for import");
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: rateLimitHeaders(rateLimitResult) }
      );
    }

    // Get form data
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const dossierId = formData.get("dossier_id") as string | null;
    const organisationId = formData.get("organisation_id") as string | null;

    // Validate required fields
    if (!file || !dossierId || !organisationId) {
      return NextResponse.json(
        { error: "Missing required fields: file, dossier_id, organisation_id" },
        { status: 400 }
      );
    }

    // Validate UUID formats
    if (!UUID_REGEX.test(dossierId) || !UUID_REGEX.test(organisationId)) {
      return NextResponse.json(
        { error: "Invalid dossier_id or organisation_id format" },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > FILE_LIMITS.maxImportSize) {
      return NextResponse.json(
        { error: `File too large. Maximum size is ${FILE_LIMITS.maxImportSize / 1024 / 1024}MB` },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = ["text/csv", "application/vnd.ms-excel", "text/plain"];
    const fileExtension = file.name.toLowerCase().split(".").pop();
    if (!allowedTypes.includes(file.type) && fileExtension !== "csv") {
      return NextResponse.json(
        { error: "Invalid file type. Only CSV files are allowed." },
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

    // Check role permissions (staff and above can import)
    if (!["owner", "admin", "staff"].includes(membership.role)) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    // Read file content
    const fileContent = await file.text();

    importLogger.info(
      { dossierId, fileName: file.name, size: file.size },
      "Starting CSV import"
    );

    // Parse CSV
    const parseResult = parseCSV(fileContent);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: "CSV parsing failed", details: parseResult.errors },
        { status: 400 }
      );
    }

    // Validate invoices
    const validationResult = validateInvoiceBatch(parseResult.rows);

    // Store file in Supabase storage
    const serviceClient = createServiceClient();
    const sanitizedName = sanitizeFileName(file.name);
    const filePath = `${organisationId}/${dossierId}/imports/${Date.now()}-${sanitizedName}`;

    const { error: uploadError } = await serviceClient.storage
      .from(env.STORAGE_BUCKET_DOCUMENTS)
      .upload(filePath, file);

    if (uploadError) {
      importLogger.error({ error: uploadError }, "Failed to upload file");
      return NextResponse.json(
        { error: "Failed to store file" },
        { status: 500 }
      );
    }

    // Create import record
    const { data: importRecord, error: importError } = await serviceClient
      .from("invoice_imports")
      .insert({
        organisation_id: organisationId,
        dossier_id: dossierId,
        file_name: file.name,
        file_path: filePath,
        row_count: parseResult.rows.length,
        status: "processing",
        imported_by: user.id,
      })
      .select()
      .single();

    if (importError || !importRecord) {
      importLogger.error({ error: importError }, "Failed to create import record");
      return NextResponse.json(
        { error: "Failed to create import record" },
        { status: 500 }
      );
    }

    // Insert invoice rows
    const rowsToInsert = parseResult.rows.map((row, index) => ({
      organisation_id: organisationId,
      dossier_id: dossierId,
      import_id: importRecord.id,
      row_number: index + 1,
      invoice_number: row.invoiceNumber,
      invoice_date: row.invoiceDate,
      due_date: row.dueDate,
      supplier_name: row.supplierName,
      supplier_siren: row.supplierSiren,
      supplier_siret: row.supplierSiret,
      supplier_vat: row.supplierVat,
      supplier_address: row.supplierAddress,
      customer_name: row.customerName,
      customer_siren: row.customerSiren,
      customer_siret: row.customerSiret,
      customer_vat: row.customerVat,
      customer_address: row.customerAddress,
      total_ht: row.totalHT,
      total_tva: row.totalTVA,
      total_ttc: row.totalTTC,
      currency: row.currency || "EUR",
      payment_terms: row.paymentTerms,
      raw_data: row,
    }));

    const { error: rowsError } = await serviceClient
      .from("invoice_rows")
      .insert(rowsToInsert);

    if (rowsError) {
      importLogger.error({ error: rowsError }, "Failed to insert invoice rows");
      // Update import status to failed
      await serviceClient
        .from("invoice_imports")
        .update({ status: "failed" })
        .eq("id", importRecord.id);

      return NextResponse.json(
        { error: "Failed to save invoice data" },
        { status: 500 }
      );
    }

    // Store validation results
    for (const result of validationResult.results) {
      if (result.issues.length > 0) {
        // Find the corresponding row
        const rowIndex = parseResult.rows.findIndex(
          (r) => r.invoiceNumber === result.invoiceNumber
        );

        if (rowIndex >= 0) {
          await serviceClient.from("validations").insert({
            organisation_id: organisationId,
            dossier_id: dossierId,
            import_id: importRecord.id,
            invoice_number: result.invoiceNumber,
            row_number: rowIndex + 1,
            status: result.isValid ? "valid" : "invalid",
            issues: result.issues,
            validated_at: new Date().toISOString(),
          });
        }
      }
    }

    // Update import status
    await serviceClient
      .from("invoice_imports")
      .update({
        status: "completed",
        valid_count: validationResult.summary.valid,
        error_count: validationResult.summary.errors,
        warning_count: validationResult.summary.warnings,
      })
      .eq("id", importRecord.id);

    // Log audit entry
    await serviceClient.from("audit_logs").insert({
      organisation_id: organisationId,
      user_id: user.id,
      action: "import_created",
      entity_type: "invoice_import",
      entity_id: importRecord.id,
      new_data: {
        file_name: file.name,
        row_count: parseResult.rows.length,
        valid_count: validationResult.summary.valid,
        error_count: validationResult.summary.errors,
      },
    });

    importLogger.info(
      {
        importId: importRecord.id,
        rowCount: parseResult.rows.length,
        validCount: validationResult.summary.valid,
        errorCount: validationResult.summary.errors,
      },
      "CSV import completed"
    );

    return NextResponse.json({
      success: true,
      importId: importRecord.id,
      rowCount: parseResult.rows.length,
      validation: validationResult.summary,
    });
  } catch (error) {
    importLogger.error({ error }, "CSV import failed");
    return NextResponse.json(
      { error: "Import failed" },
      { status: 500 }
    );
  }
}
