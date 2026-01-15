/**
 * Stripe Webhook Handler
 * Handles subscription events from Stripe
 */

import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import type Stripe from "stripe";

import { env, plans, type PlanId } from "@/lib/config";
import logger from "@/lib/logger";
import { getStripeClient, isStripeConfigured } from "@/lib/stripe/client";
import { createServiceClient } from "@/lib/supabase/server";

const webhookLogger = logger.child({ module: "stripe-webhook" });

export async function POST(request: NextRequest) {
  if (!isStripeConfigured()) {
    webhookLogger.warn("Stripe not configured, ignoring webhook");
    return NextResponse.json({ received: true });
  }

  const body = await request.text();
  const signature = headers().get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const stripe = getStripeClient();
  if (!stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 500 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    webhookLogger.error({ error: errorMessage }, "Webhook signature verification failed");
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  webhookLogger.info({ type: event.type }, "Processing webhook event");

  const supabase = createServiceClient();

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutComplete(supabase, session);
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionUpdate(supabase, subscription);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(supabase, subscription);
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentSucceeded(supabase, invoice);
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentFailed(supabase, invoice);
        break;
      }

      default:
        webhookLogger.info({ type: event.type }, "Unhandled event type");
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    // Log the error but return 200 to prevent Stripe from retrying
    // This follows Stripe's best practices for webhook handling
    webhookLogger.error({ error, type: event.type }, "Failed to process webhook");
    // Return 200 so Stripe doesn't retry - we'll handle failures through monitoring
    return NextResponse.json({ received: true, processed: false }, { status: 200 });
  }
}

async function handleCheckoutComplete(
  supabase: ReturnType<typeof createServiceClient>,
  session: Stripe.Checkout.Session
) {
  const organisationId = session.metadata?.organisation_id;
  if (!organisationId) {
    webhookLogger.warn("No organisation_id in checkout session metadata");
    return;
  }

  const customerId = session.customer as string;
  const subscriptionId = session.subscription as string;

  // Update or create billing customer
  await supabase.from("billing_customers").upsert(
    {
      organisation_id: organisationId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
      status: "active",
    },
    { onConflict: "organisation_id" }
  );

  webhookLogger.info(
    { organisationId, customerId },
    "Checkout completed, billing customer updated"
  );
}

async function handleSubscriptionUpdate(
  supabase: ReturnType<typeof createServiceClient>,
  subscription: Stripe.Subscription
) {
  const customerId = subscription.customer as string;

  // Find organisation by customer ID
  const { data: billingCustomer } = await supabase
    .from("billing_customers")
    .select("organisation_id")
    .eq("stripe_customer_id", customerId)
    .single();

  if (!billingCustomer) {
    webhookLogger.warn({ customerId }, "No billing customer found for subscription");
    return;
  }

  // Determine plan from price ID
  const priceId = subscription.items.data[0]?.price.id;
  const plan = getPlanFromPriceId(priceId);

  // Map subscription status
  const status = mapSubscriptionStatus(subscription.status);

  // Update billing customer
  await supabase
    .from("billing_customers")
    .update({
      stripe_subscription_id: subscription.id,
      status,
      current_period_start: new Date(
        subscription.current_period_start * 1000
      ).toISOString(),
      current_period_end: new Date(
        subscription.current_period_end * 1000
      ).toISOString(),
    })
    .eq("organisation_id", billingCustomer.organisation_id);

  // Update organisation plan
  if (plan) {
    await supabase
      .from("organisations")
      .update({
        plan,
        billing_status: status,
      })
      .eq("id", billingCustomer.organisation_id);
  }

  webhookLogger.info(
    { organisationId: billingCustomer.organisation_id, plan, status },
    "Subscription updated"
  );
}

async function handleSubscriptionDeleted(
  supabase: ReturnType<typeof createServiceClient>,
  subscription: Stripe.Subscription
) {
  const customerId = subscription.customer as string;

  const { data: billingCustomer } = await supabase
    .from("billing_customers")
    .select("organisation_id")
    .eq("stripe_customer_id", customerId)
    .single();

  if (!billingCustomer) {
    return;
  }

  // Update to cancelled status
  await supabase
    .from("billing_customers")
    .update({ status: "cancelled" })
    .eq("organisation_id", billingCustomer.organisation_id);

  // Downgrade to starter with grace period status
  await supabase
    .from("organisations")
    .update({
      plan: "starter",
      billing_status: "grace_period",
    })
    .eq("id", billingCustomer.organisation_id);

  webhookLogger.info(
    { organisationId: billingCustomer.organisation_id },
    "Subscription cancelled"
  );
}

async function handlePaymentSucceeded(
  supabase: ReturnType<typeof createServiceClient>,
  invoice: Stripe.Invoice
) {
  const customerId = invoice.customer as string;

  const { data: billingCustomer } = await supabase
    .from("billing_customers")
    .select("organisation_id")
    .eq("stripe_customer_id", customerId)
    .single();

  if (!billingCustomer) {
    return;
  }

  // Update status to active
  await supabase
    .from("organisations")
    .update({ billing_status: "active" })
    .eq("id", billingCustomer.organisation_id);

  // Log audit entry
  await supabase.from("audit_logs").insert({
    organisation_id: billingCustomer.organisation_id,
    action: "payment_succeeded",
    entity_type: "billing",
    new_data: {
      invoice_id: invoice.id,
      amount: invoice.amount_paid,
      currency: invoice.currency,
    },
  });

  webhookLogger.info(
    { organisationId: billingCustomer.organisation_id, amount: invoice.amount_paid },
    "Payment succeeded"
  );
}

async function handlePaymentFailed(
  supabase: ReturnType<typeof createServiceClient>,
  invoice: Stripe.Invoice
) {
  const customerId = invoice.customer as string;

  const { data: billingCustomer } = await supabase
    .from("billing_customers")
    .select("organisation_id")
    .eq("stripe_customer_id", customerId)
    .single();

  if (!billingCustomer) {
    return;
  }

  // Update status to past_due
  await supabase
    .from("organisations")
    .update({ billing_status: "past_due" })
    .eq("id", billingCustomer.organisation_id);

  // Log audit entry
  await supabase.from("audit_logs").insert({
    organisation_id: billingCustomer.organisation_id,
    action: "payment_failed",
    entity_type: "billing",
    new_data: {
      invoice_id: invoice.id,
      amount: invoice.amount_due,
      currency: invoice.currency,
    },
  });

  webhookLogger.info(
    { organisationId: billingCustomer.organisation_id },
    "Payment failed"
  );
}

function getPlanFromPriceId(priceId: string): PlanId | null {
  for (const [planId, plan] of Object.entries(plans)) {
    if (
      plan.stripePriceMonthly === priceId ||
      plan.stripePriceYearly === priceId
    ) {
      return planId as PlanId;
    }
  }
  return null;
}

function mapSubscriptionStatus(
  status: Stripe.Subscription.Status
): "active" | "past_due" | "cancelled" | "trialing" {
  switch (status) {
    case "active":
      return "active";
    case "past_due":
      return "past_due";
    case "canceled":
    case "unpaid":
      return "cancelled";
    case "trialing":
      return "trialing";
    default:
      return "active";
  }
}
