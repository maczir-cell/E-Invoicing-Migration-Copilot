/**
 * Stripe Customer Portal API
 * Creates a portal session for billing management
 */

import { NextResponse } from "next/server";

import logger from "@/lib/logger";
import { createPortalSession, isStripeConfigured } from "@/lib/stripe/client";
import { createClient } from "@/lib/supabase/server";

const portalLogger = logger.child({ module: "stripe-portal" });

export async function POST() {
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

    if (!isStripeConfigured()) {
      portalLogger.warn("Stripe not configured, returning stub response");
      return NextResponse.json({
        url: "/dashboard/billing?stub=true",
        message: "Stripe not configured - stub mode",
      });
    }

    // Get user's organisation
    const { data: membership } = await supabase
      .from("memberships")
      .select("organisation_id, role")
      .eq("user_id", user.id)
      .single();

    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return NextResponse.json(
        { error: "Only owners and admins can manage billing" },
        { status: 403 }
      );
    }

    // Get Stripe customer ID
    const { data: billingCustomer } = await supabase
      .from("billing_customers")
      .select("stripe_customer_id")
      .eq("organisation_id", membership.organisation_id)
      .single();

    if (!billingCustomer?.stripe_customer_id) {
      return NextResponse.json(
        { error: "No billing account found" },
        { status: 404 }
      );
    }

    // Create portal session
    const url = await createPortalSession(billingCustomer.stripe_customer_id);

    portalLogger.info(
      { organisationId: membership.organisation_id },
      "Portal session created"
    );

    return NextResponse.json({ url });
  } catch (error) {
    portalLogger.error({ error }, "Failed to create portal session");
    return NextResponse.json(
      { error: "Failed to create portal session" },
      { status: 500 }
    );
  }
}
