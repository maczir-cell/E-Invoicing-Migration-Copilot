"use server";

/**
 * Dossier Server Actions
 */

import { revalidatePath } from "next/cache";

import { plans, type PlanId } from "@/lib/config";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export async function createDossier(formData: FormData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const organisationId = formData.get("organisation_id") as string;
  const clientId = formData.get("client_id") as string;
  const name = formData.get("name") as string;
  const fiscalYear = formData.get("fiscal_year") as string;

  if (!organisationId || !clientId || !name) {
    return { error: "Missing required fields" };
  }

  // Verify user has access and can create dossiers
  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("organisation_id", organisationId)
    .single();

  if (!membership || !["owner", "admin", "staff"].includes(membership.role)) {
    return { error: "Insufficient permissions" };
  }

  // Check plan limits
  const { data: org } = await supabase
    .from("organisations")
    .select("plan, billing_status")
    .eq("id", organisationId)
    .single();

  if (!org) {
    return { error: "Organisation not found" };
  }

  // Check if in read-only mode
  if (org.billing_status === "cancelled") {
    return { error: "Account is in read-only mode. Please update billing." };
  }

  const plan = plans[org.plan as PlanId];

  const { count: currentDossiers } = await supabase
    .from("dossiers")
    .select("*", { count: "exact", head: true })
    .eq("organisation_id", organisationId)
    .eq("status", "active");

  if ((currentDossiers ?? 0) >= plan.limits.dossiers) {
    return {
      error: `Dossier limit reached (${plan.limits.dossiers}). Please upgrade your plan.`,
    };
  }

  const serviceClient = createServiceClient();

  // Create dossier
  const { data: dossier, error: createError } = await serviceClient
    .from("dossiers")
    .insert({
      organisation_id: organisationId,
      client_id: clientId,
      name,
      fiscal_year: fiscalYear ? parseInt(fiscalYear) : new Date().getFullYear(),
      status: "active",
    })
    .select()
    .single();

  if (createError || !dossier) {
    return { error: "Failed to create dossier" };
  }

  // Create default checklist for dossier
  const defaultItems = [
    { label: "Import invoices", checked: false },
    { label: "Validate invoice data", checked: false },
    { label: "Fix validation errors", checked: false },
    { label: "Export to UBL/Factur-X", checked: false },
    { label: "Transmit to PDP", checked: false },
  ];

  await serviceClient.from("checklists").insert({
    organisation_id: organisationId,
    dossier_id: dossier.id,
    name: "Migration Checklist",
    items: defaultItems,
    checklist_type: "migration",
  });

  // Log audit
  await serviceClient.from("audit_logs").insert({
    organisation_id: organisationId,
    user_id: user.id,
    action: "dossier_created",
    entity_type: "dossier",
    entity_id: dossier.id,
    new_data: { name, client_id: clientId, fiscal_year: fiscalYear },
  });

  revalidatePath("/dashboard/dossiers");
  return { success: true, dossierId: dossier.id };
}

export async function updateDossier(dossierId: string, formData: FormData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const organisationId = formData.get("organisation_id") as string;

  // Verify access
  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("organisation_id", organisationId)
    .single();

  if (!membership || !["owner", "admin", "staff"].includes(membership.role)) {
    return { error: "Insufficient permissions" };
  }

  const name = formData.get("name") as string;
  const status = formData.get("status") as string;

  const updates: Record<string, unknown> = {};
  if (name) updates.name = name;
  if (status) updates.status = status;

  if (Object.keys(updates).length === 0) {
    return { error: "No updates provided" };
  }

  const serviceClient = createServiceClient();

  // Get old data
  const { data: oldDossier } = await serviceClient
    .from("dossiers")
    .select("name, status")
    .eq("id", dossierId)
    .single();

  const { error: updateError } = await serviceClient
    .from("dossiers")
    .update(updates)
    .eq("id", dossierId);

  if (updateError) {
    return { error: "Failed to update dossier" };
  }

  // Log audit
  await serviceClient.from("audit_logs").insert({
    organisation_id: organisationId,
    user_id: user.id,
    action: "dossier_updated",
    entity_type: "dossier",
    entity_id: dossierId,
    old_data: oldDossier,
    new_data: updates,
  });

  revalidatePath("/dashboard/dossiers");
  return { success: true };
}

export async function getDossierStats(dossierId: string) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Get dossier with organisation
  const { data: dossier } = await supabase
    .from("dossiers")
    .select("organisation_id")
    .eq("id", dossierId)
    .single();

  if (!dossier) {
    return { error: "Dossier not found" };
  }

  // Verify access
  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("organisation_id", dossier.organisation_id)
    .single();

  if (!membership) {
    return { error: "No access" };
  }

  // Get invoice stats
  const { count: totalInvoices } = await supabase
    .from("invoice_rows")
    .select("*", { count: "exact", head: true })
    .eq("dossier_id", dossierId);

  // Get validation stats
  const { data: validations } = await supabase
    .from("validations")
    .select("status")
    .eq("dossier_id", dossierId);

  const validCount = validations?.filter((v) => v.status === "valid").length ?? 0;
  const invalidCount = validations?.filter((v) => v.status === "invalid").length ?? 0;

  // Get export stats
  const { count: exportCount } = await supabase
    .from("exports")
    .select("*", { count: "exact", head: true })
    .eq("dossier_id", dossierId);

  // Get transmission stats
  const { data: transmissions } = await supabase
    .from("pdp_transmissions")
    .select("status, export:exports!inner(dossier_id)")
    .eq("export.dossier_id", dossierId);

  const completedTransmissions =
    transmissions?.filter((t) => t.status === "completed").length ?? 0;
  const pendingTransmissions =
    transmissions?.filter((t) => t.status === "pending").length ?? 0;

  return {
    invoices: {
      total: totalInvoices ?? 0,
      valid: validCount,
      invalid: invalidCount,
      pending: (totalInvoices ?? 0) - validCount - invalidCount,
    },
    exports: exportCount ?? 0,
    transmissions: {
      completed: completedTransmissions,
      pending: pendingTransmissions,
    },
  };
}
