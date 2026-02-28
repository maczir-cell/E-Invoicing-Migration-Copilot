/**
 * Stripe Client
 * Handles Stripe integration with stub mode fallback
 */

import Stripe from "stripe";

import { getConfig, isStripeEnabled, PLANS } from "../config";
import { billingLogger } from "../logger";

// Singleton Stripe client
let stripeClient: Stripe | null = null;

/**
 * Get Stripe client (creates singleton)
 * Returns null if Stripe is not configured
 */
export function getStripeClient(): Stripe | null {
  if (!isStripeEnabled()) {
    billingLogger.debug("Stripe is not configured, running in stub mode");
    return null;
  }

  if (!stripeClient) {
    const config = getConfig();
    stripeClient = new Stripe(config.STRIPE_SECRET_KEY!, {
      apiVersion: "2024-06-20",
      typescript: true,
      appInfo: {
        name: "E-Invoicing Migration Copilot",
        version: "1.0.0",
      },
    });
  }

  return stripeClient;
}

/**
 * Get Stripe price IDs for a plan
 */
export function getStripePriceIds(planKey: string): {
  monthly?: string;
  yearly?: string;
} {
  const config = getConfig();

  const priceMap: Record<string, { monthly?: string; yearly?: string }> = {
    starter: {
      monthly: config.STRIPE_PRICE_STARTER_MONTHLY,
      yearly: config.STRIPE_PRICE_STARTER_YEARLY,
    },
    pro: {
      monthly: config.STRIPE_PRICE_PRO_MONTHLY,
      yearly: config.STRIPE_PRICE_PRO_YEARLY,
    },
    unlimited: {
      monthly: config.STRIPE_PRICE_UNLIMITED_MONTHLY,
      yearly: config.STRIPE_PRICE_UNLIMITED_YEARLY,
    },
  };

  return priceMap[planKey] || {};
}

/**
 * Create a Stripe customer
 */
export async function createStripeCustomer(params: {
  email: string;
  name: string;
  metadata?: Record<string, string>;
}): Promise<Stripe.Customer | null> {
  const stripe = getStripeClient();
  if (!stripe) {
    billingLogger.info(
      { email: params.email },
      "Stripe disabled: skipping customer creation"
    );
    return null;
  }

  try {
    const customer = await stripe.customers.create({
      email: params.email,
      name: params.name,
      metadata: params.metadata,
    });

    billingLogger.info(
      { customerId: customer.id, email: params.email },
      "Created Stripe customer"
    );

    return customer;
  } catch (error) {
    billingLogger.error({ error, email: params.email }, "Failed to create Stripe customer");
    throw error;
  }
}

/**
 * Create a checkout session for subscription
 */
export async function createCheckoutSession(params: {
  customerId: string;
  priceId: string;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
  trialDays?: number;
}): Promise<Stripe.Checkout.Session | null> {
  const stripe = getStripeClient();
  if (!stripe) {
    billingLogger.info(
      { customerId: params.customerId },
      "Stripe disabled: skipping checkout session"
    );
    return null;
  }

  try {
    const session = await stripe.checkout.sessions.create({
      customer: params.customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: params.priceId,
          quantity: 1,
        },
      ],
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      metadata: params.metadata,
      subscription_data: params.trialDays
        ? {
            trial_period_days: params.trialDays,
            metadata: params.metadata,
          }
        : { metadata: params.metadata },
      allow_promotion_codes: true,
      billing_address_collection: "required",
      customer_update: {
        address: "auto",
        name: "auto",
      },
    });

    billingLogger.info(
      { sessionId: session.id, customerId: params.customerId },
      "Created checkout session"
    );

    return session;
  } catch (error) {
    billingLogger.error(
      { error, customerId: params.customerId },
      "Failed to create checkout session"
    );
    throw error;
  }
}

/**
 * Create a customer portal session
 */
export async function createPortalSession(params: {
  customerId: string;
  returnUrl: string;
}): Promise<Stripe.BillingPortal.Session | null> {
  const stripe = getStripeClient();
  if (!stripe) {
    billingLogger.info(
      { customerId: params.customerId },
      "Stripe disabled: skipping portal session"
    );
    return null;
  }

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: params.customerId,
      return_url: params.returnUrl,
    });

    billingLogger.info(
      { sessionId: session.id, customerId: params.customerId },
      "Created portal session"
    );

    return session;
  } catch (error) {
    billingLogger.error(
      { error, customerId: params.customerId },
      "Failed to create portal session"
    );
    throw error;
  }
}

/**
 * Get subscription details
 */
export async function getSubscription(
  subscriptionId: string
): Promise<Stripe.Subscription | null> {
  const stripe = getStripeClient();
  if (!stripe) return null;

  try {
    return await stripe.subscriptions.retrieve(subscriptionId);
  } catch (error) {
    billingLogger.error(
      { error, subscriptionId },
      "Failed to get subscription"
    );
    return null;
  }
}

/**
 * Cancel subscription at period end
 */
export async function cancelSubscription(
  subscriptionId: string
): Promise<Stripe.Subscription | null> {
  const stripe = getStripeClient();
  if (!stripe) return null;

  try {
    const subscription = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });

    billingLogger.info({ subscriptionId }, "Subscription set to cancel at period end");

    return subscription;
  } catch (error) {
    billingLogger.error({ error, subscriptionId }, "Failed to cancel subscription");
    throw error;
  }
}

/**
 * Resume a canceled subscription
 */
export async function resumeSubscription(
  subscriptionId: string
): Promise<Stripe.Subscription | null> {
  const stripe = getStripeClient();
  if (!stripe) return null;

  try {
    const subscription = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: false,
    });

    billingLogger.info({ subscriptionId }, "Subscription resumed");

    return subscription;
  } catch (error) {
    billingLogger.error({ error, subscriptionId }, "Failed to resume subscription");
    throw error;
  }
}

/**
 * Update subscription to a new plan
 */
export async function updateSubscription(params: {
  subscriptionId: string;
  newPriceId: string;
}): Promise<Stripe.Subscription | null> {
  const stripe = getStripeClient();
  if (!stripe) return null;

  try {
    const subscription = await stripe.subscriptions.retrieve(
      params.subscriptionId
    );

    const updatedSubscription = await stripe.subscriptions.update(
      params.subscriptionId,
      {
        items: [
          {
            id: subscription.items.data[0].id,
            price: params.newPriceId,
          },
        ],
        proration_behavior: "create_prorations",
      }
    );

    billingLogger.info(
      { subscriptionId: params.subscriptionId, newPriceId: params.newPriceId },
      "Updated subscription"
    );

    return updatedSubscription;
  } catch (error) {
    billingLogger.error(
      { error, subscriptionId: params.subscriptionId },
      "Failed to update subscription"
    );
    throw error;
  }
}

/**
 * Map Stripe subscription status to our billing status
 */
export function mapStripeStatus(
  stripeStatus: Stripe.Subscription.Status,
  trialEnd?: number | null
): "trialing" | "active" | "past_due" | "canceled" | "unpaid" | "paused" {
  // Check if in trial
  if (stripeStatus === "trialing") {
    return "trialing";
  }

  // Map other statuses
  switch (stripeStatus) {
    case "active":
      return "active";
    case "past_due":
      return "past_due";
    case "canceled":
      return "canceled";
    case "unpaid":
      return "unpaid";
    case "paused":
      return "paused";
    case "incomplete":
    case "incomplete_expired":
      return "unpaid";
    default:
      return "active";
  }
}

/**
 * Get plan key from Stripe price ID
 */
export function getPlanFromPriceId(priceId: string): string {
  const config = getConfig();

  if (
    priceId === config.STRIPE_PRICE_STARTER_MONTHLY ||
    priceId === config.STRIPE_PRICE_STARTER_YEARLY
  ) {
    return "starter";
  }
  if (
    priceId === config.STRIPE_PRICE_PRO_MONTHLY ||
    priceId === config.STRIPE_PRICE_PRO_YEARLY
  ) {
    return "pro";
  }
  if (
    priceId === config.STRIPE_PRICE_UNLIMITED_MONTHLY ||
    priceId === config.STRIPE_PRICE_UNLIMITED_YEARLY
  ) {
    return "unlimited";
  }

  return "starter"; // Default fallback
}

/**
 * Construct Stripe webhook event
 */
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string
): Stripe.Event | null {
  const stripe = getStripeClient();
  if (!stripe) return null;

  const config = getConfig();
  if (!config.STRIPE_WEBHOOK_SECRET) return null;

  try {
    return stripe.webhooks.constructEvent(
      payload,
      signature,
      config.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    billingLogger.error({ error }, "Failed to construct webhook event");
    return null;
  }
}

/**
 * Check if organization has access based on billing status
 */
export function hasWriteAccess(
  status: "trialing" | "active" | "past_due" | "canceled" | "unpaid" | "paused",
  graceEndsAt?: Date | null
): boolean {
  // Active and trialing always have access
  if (status === "active" || status === "trialing") {
    return true;
  }

  // Past due has access during grace period
  if (status === "past_due" && graceEndsAt) {
    return new Date() < graceEndsAt;
  }

  // All other statuses are read-only
  return false;
}

/**
 * Check plan limits
 */
export function checkPlanLimits(
  planKey: string,
  usage: { dossiers: number; users: number; exports: number }
): {
  dossiers: { allowed: boolean; limit: number; used: number };
  users: { allowed: boolean; limit: number; used: number };
  exports: { allowed: boolean; limit: number | null; used: number };
} {
  const plan = PLANS[planKey] || PLANS.starter;

  return {
    dossiers: {
      allowed: plan.dossierLimit === -1 || usage.dossiers < plan.dossierLimit,
      limit: plan.dossierLimit,
      used: usage.dossiers,
    },
    users: {
      allowed: plan.userLimit === -1 || usage.users < plan.userLimit,
      limit: plan.userLimit,
      used: usage.users,
    },
    exports: {
      allowed: plan.exportLimit === null || usage.exports < plan.exportLimit,
      limit: plan.exportLimit,
      used: usage.exports,
    },
  };
}
