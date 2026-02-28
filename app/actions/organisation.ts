"use server";

/**
 * Organisation Server Actions
 */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { plans, type PlanId } from "@/lib/config";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export async function createOrganisation(formData: FormData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const name = formData.get("name") as string;
  const plan = (formData.get("plan") as PlanId) || "starter";

  if (!name) {
    return { error: "Organisation name is required" };
  }

  const serviceClient = createServiceClient();

  // Create organisation
  const { data: org, error: orgError } = await serviceClient
    .from("organisations")
    .insert({
      name,
      plan,
      billing_status: "trialing",
      trial_ends_at: new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      ).toISOString(),
    })
    .select()
    .single();

  if (orgError || !org) {
    return { error: "Failed to create organisation" };
  }

  // Add user as owner
  const { error: membershipError } = await serviceClient
    .from("memberships")
    .insert({
      organisation_id: org.id,
      user_id: user.id,
      role: "owner",
    });

  if (membershipError) {
    // Rollback org creation
    await serviceClient.from("organisations").delete().eq("id", org.id);
    return { error: "Failed to add membership" };
  }

  // Create default checklist
  const defaultItems = [
    { label: "Configure accounting export settings", checked: false },
    { label: "Import client list", checked: false },
    { label: "Set up PDP connector", checked: false },
    { label: "Test invoice validation", checked: false },
    { label: "Review compliance checklist", checked: false },
  ];

  await serviceClient.from("checklists").insert({
    organisation_id: org.id,
    name: "Onboarding Checklist",
    items: defaultItems,
    checklist_type: "onboarding",
  });

  // Log audit
  await serviceClient.from("audit_logs").insert({
    organisation_id: org.id,
    user_id: user.id,
    action: "organisation_created",
    entity_type: "organisation",
    entity_id: org.id,
    new_data: { name, plan },
  });

  revalidatePath("/dashboard");
  redirect("/dashboard/overview");
}

export async function updateOrganisation(
  organisationId: string,
  formData: FormData
) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Verify user is owner or admin
  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("organisation_id", organisationId)
    .single();

  if (!membership || !["owner", "admin"].includes(membership.role)) {
    return { error: "Insufficient permissions" };
  }

  const name = formData.get("name") as string;
  const defaultLocale = formData.get("default_locale") as string;
  const timezone = formData.get("timezone") as string;

  const updates: Record<string, unknown> = {};
  if (name) updates.name = name;
  if (defaultLocale) updates.default_locale = defaultLocale;
  if (timezone) updates.timezone = timezone;

  if (Object.keys(updates).length === 0) {
    return { error: "No updates provided" };
  }

  const serviceClient = createServiceClient();

  // Get old data for audit
  const { data: oldOrg } = await serviceClient
    .from("organisations")
    .select("name, default_locale, timezone")
    .eq("id", organisationId)
    .single();

  const { error: updateError } = await serviceClient
    .from("organisations")
    .update(updates)
    .eq("id", organisationId);

  if (updateError) {
    return { error: "Failed to update organisation" };
  }

  // Log audit
  await serviceClient.from("audit_logs").insert({
    organisation_id: organisationId,
    user_id: user.id,
    action: "organisation_updated",
    entity_type: "organisation",
    entity_id: organisationId,
    old_data: oldOrg,
    new_data: updates,
  });

  revalidatePath("/dashboard/settings");
  return { success: true };
}

export async function getOrganisationUsage(organisationId: string) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Verify access
  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("organisation_id", organisationId)
    .single();

  if (!membership) {
    return { error: "No access" };
  }

  // Get organisation with plan
  const { data: org } = await supabase
    .from("organisations")
    .select("plan, billing_status, trial_ends_at")
    .eq("id", organisationId)
    .single();

  if (!org) {
    return { error: "Organisation not found" };
  }

  // Count dossiers
  const { count: dossierCount } = await supabase
    .from("dossiers")
    .select("*", { count: "exact", head: true })
    .eq("organisation_id", organisationId)
    .eq("status", "active");

  // Count users
  const { count: userCount } = await supabase
    .from("memberships")
    .select("*", { count: "exact", head: true })
    .eq("organisation_id", organisationId);

  const plan = plans[org.plan as PlanId];

  return {
    plan: org.plan,
    billingStatus: org.billing_status,
    trialEndsAt: org.trial_ends_at,
    usage: {
      dossiers: {
        current: dossierCount ?? 0,
        limit: plan.limits.dossiers,
        percentage:
          plan.limits.dossiers === Infinity
            ? 0
            : Math.round(((dossierCount ?? 0) / plan.limits.dossiers) * 100),
      },
      users: {
        current: userCount ?? 0,
        limit: plan.limits.users,
        percentage:
          plan.limits.users === Infinity
            ? 0
            : Math.round(((userCount ?? 0) / plan.limits.users) * 100),
      },
    },
  };
}
