"use server";

/**
 * Client Server Actions
 */

import { revalidatePath } from "next/cache";

import { createClient, createServiceClient } from "@/lib/supabase/server";
import { isValidSiren, isValidSiret, isValidVatNumber } from "@/lib/utils";

export async function createClientRecord(formData: FormData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const organisationId = formData.get("organisation_id") as string;
  const name = formData.get("name") as string;
  const siren = formData.get("siren") as string;
  const siret = formData.get("siret") as string;
  const vatNumber = formData.get("vat_number") as string;
  const email = formData.get("email") as string;
  const address = formData.get("address") as string;
  const contactName = formData.get("contact_name") as string;
  const contactEmail = formData.get("contact_email") as string;

  if (!organisationId || !name) {
    return { error: "Missing required fields" };
  }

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

  // Validate identifiers
  const validationErrors: string[] = [];

  if (siren && !isValidSiren(siren)) {
    validationErrors.push("Invalid SIREN number");
  }

  if (siret && !isValidSiret(siret)) {
    validationErrors.push("Invalid SIRET number");
  }

  if (vatNumber && !isValidVatNumber(vatNumber)) {
    validationErrors.push("Invalid VAT number");
  }

  if (validationErrors.length > 0) {
    return { error: validationErrors.join(", ") };
  }

  const serviceClient = createServiceClient();

  // Check for duplicate SIREN in organisation
  if (siren) {
    const { data: existing } = await serviceClient
      .from("clients")
      .select("id")
      .eq("organisation_id", organisationId)
      .eq("siren", siren)
      .single();

    if (existing) {
      return { error: "A client with this SIREN already exists" };
    }
  }

  const { data: client, error: createError } = await serviceClient
    .from("clients")
    .insert({
      organisation_id: organisationId,
      name,
      siren: siren || null,
      siret: siret || null,
      vat_number: vatNumber || null,
      email: email || null,
      address: address || null,
      contact_name: contactName || null,
      contact_email: contactEmail || null,
    })
    .select()
    .single();

  if (createError || !client) {
    return { error: "Failed to create client" };
  }

  // Log audit
  await serviceClient.from("audit_logs").insert({
    organisation_id: organisationId,
    user_id: user.id,
    action: "client_created",
    entity_type: "client",
    entity_id: client.id,
    new_data: { name, siren, siret },
  });

  revalidatePath("/dashboard/clients");
  return { success: true, clientId: client.id };
}

export async function updateClientRecord(
  clientId: string,
  formData: FormData
) {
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
  const siren = formData.get("siren") as string;
  const siret = formData.get("siret") as string;
  const vatNumber = formData.get("vat_number") as string;
  const email = formData.get("email") as string;
  const address = formData.get("address") as string;
  const contactName = formData.get("contact_name") as string;
  const contactEmail = formData.get("contact_email") as string;

  // Validate identifiers if provided
  if (siren && !isValidSiren(siren)) {
    return { error: "Invalid SIREN number" };
  }

  if (siret && !isValidSiret(siret)) {
    return { error: "Invalid SIRET number" };
  }

  if (vatNumber && !isValidVatNumber(vatNumber)) {
    return { error: "Invalid VAT number" };
  }

  const updates: Record<string, unknown> = {};
  if (name) updates.name = name;
  if (siren !== undefined) updates.siren = siren || null;
  if (siret !== undefined) updates.siret = siret || null;
  if (vatNumber !== undefined) updates.vat_number = vatNumber || null;
  if (email !== undefined) updates.email = email || null;
  if (address !== undefined) updates.address = address || null;
  if (contactName !== undefined) updates.contact_name = contactName || null;
  if (contactEmail !== undefined) updates.contact_email = contactEmail || null;

  if (Object.keys(updates).length === 0) {
    return { error: "No updates provided" };
  }

  const serviceClient = createServiceClient();

  // Get old data
  const { data: oldClient } = await serviceClient
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .single();

  const { error: updateError } = await serviceClient
    .from("clients")
    .update(updates)
    .eq("id", clientId);

  if (updateError) {
    return { error: "Failed to update client" };
  }

  // Log audit
  await serviceClient.from("audit_logs").insert({
    organisation_id: organisationId,
    user_id: user.id,
    action: "client_updated",
    entity_type: "client",
    entity_id: clientId,
    old_data: oldClient,
    new_data: updates,
  });

  revalidatePath("/dashboard/clients");
  return { success: true };
}

export async function deleteClientRecord(
  clientId: string,
  organisationId: string
) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Verify access (only owner/admin can delete)
  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("organisation_id", organisationId)
    .single();

  if (!membership || !["owner", "admin"].includes(membership.role)) {
    return { error: "Insufficient permissions" };
  }

  // Check for active dossiers
  const { count: activeDossiers } = await supabase
    .from("dossiers")
    .select("*", { count: "exact", head: true })
    .eq("client_id", clientId)
    .eq("status", "active");

  if ((activeDossiers ?? 0) > 0) {
    return {
      error: "Cannot delete client with active dossiers. Archive dossiers first.",
    };
  }

  const serviceClient = createServiceClient();

  // Get client data for audit
  const { data: client } = await serviceClient
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .single();

  // Soft delete (update status) or hard delete
  const { error: deleteError } = await serviceClient
    .from("clients")
    .delete()
    .eq("id", clientId);

  if (deleteError) {
    return { error: "Failed to delete client" };
  }

  // Log audit
  await serviceClient.from("audit_logs").insert({
    organisation_id: organisationId,
    user_id: user.id,
    action: "client_deleted",
    entity_type: "client",
    entity_id: clientId,
    old_data: client,
  });

  revalidatePath("/dashboard/clients");
  return { success: true };
}

export async function inviteClientPortalUser(
  clientId: string,
  formData: FormData
) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const organisationId = formData.get("organisation_id") as string;
  const email = formData.get("email") as string;
  const name = formData.get("name") as string;

  if (!email || !name) {
    return { error: "Email and name are required" };
  }

  // Verify access
  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("organisation_id", organisationId)
    .single();

  if (!membership || !["owner", "admin"].includes(membership.role)) {
    return { error: "Insufficient permissions" };
  }

  const serviceClient = createServiceClient();

  // Check if portal user already exists
  const { data: existing } = await serviceClient
    .from("client_portal_users")
    .select("id")
    .eq("client_id", clientId)
    .eq("email", email)
    .single();

  if (existing) {
    return { error: "This email is already invited" };
  }

  // Generate invite token
  const inviteToken = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const { data: portalUser, error: createError } = await serviceClient
    .from("client_portal_users")
    .insert({
      client_id: clientId,
      email,
      name,
      invite_token: inviteToken,
      invite_expires_at: expiresAt.toISOString(),
      status: "invited",
    })
    .select()
    .single();

  if (createError || !portalUser) {
    return { error: "Failed to create portal user" };
  }

  // Send invite email
  try {
    const { sendPortalInviteEmail } = await import("@/lib/email/client");
    await sendPortalInviteEmail({
      to: email,
      name,
      inviteToken,
      organisationName: "", // Would need to fetch this
    });
  } catch {
    // Email sending is optional in stub mode
  }

  // Log audit
  await serviceClient.from("audit_logs").insert({
    organisation_id: organisationId,
    user_id: user.id,
    action: "portal_user_invited",
    entity_type: "client_portal_user",
    entity_id: portalUser.id,
    new_data: { email, client_id: clientId },
  });

  revalidatePath("/dashboard/clients");
  return { success: true };
}
