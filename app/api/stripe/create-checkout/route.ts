/**
 * Stripe Checkout Session API
 * Creates a checkout session for subscription upgrades
 */

import { NextRequest, NextResponse } from "next/server";

import { plans, type PlanId } from "@/lib/config";
import logger from "@/lib/logger";
import {
  createCheckoutSession,
  getStripeClient,
  isStripeConfigured,
} from "@/lib/stripe/client";
import { createClient } from "@/lib/supabase/server";

const checkoutLogger = logger.child({ module: "stripe-checkout" });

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

    const body = await request.json();
    const { planId, interval = "monthly" } = body;

    if (!planId || !plans[planId as PlanId]) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    if (!isStripeConfigured()) {
      checkoutLogger.warn("Stripe not configured, returning stub response");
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

    // Get or create Stripe customer
    const { data: billingCustomer } = await supabase
      .from("billing_customers")
      .select("stripe_customer_id")
      .eq("organisation_id", membership.organisation_id)
      .single();

    let customerId = billingCustomer?.stripe_customer_id;

    if (!customerId) {
      const stripe = getStripeClient();
      if (!stripe) {
        return NextResponse.json(
          { error: "Stripe not available" },
          { status: 500 }
        );
      }

      // Get organisation name
      const { data: org } = await supabase
        .from("organisations")
        .select("name")
        .eq("id", membership.organisation_id)
        .single();

      const customer = await stripe.customers.create({
        email: user.email,
        name: org?.name,
        metadata: {
          organisation_id: membership.organisation_id,
          user_id: user.id,
        },
      });

      customerId = customer.id;

      // Save customer ID
      await supabase.from("billing_customers").upsert({
        organisation_id: membership.organisation_id,
        stripe_customer_id: customerId,
        status: "active",
      });
    }

    // Create checkout session
    const url = await createCheckoutSession({
      customerId,
      planId: planId as PlanId,
      interval: interval as "monthly" | "yearly",
      organisationId: membership.organisation_id,
    });

    checkoutLogger.info(
      { planId, organisationId: membership.organisation_id },
      "Checkout session created"
    );

    return NextResponse.json({ url });
  } catch (error) {
    checkoutLogger.error({ error }, "Failed to create checkout session");
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
