/**
 * Application Configuration
 * Centralized configuration management with defaults and validation
 */

import { z } from "zod";

// Environment schema
const envSchema = z.object({
  // App
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  APP_BASE_URL: z.string().url().default("http://localhost:3000"),

  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),

  // Stripe (optional - stub mode if not set)
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
  STRIPE_PRICE_STARTER_MONTHLY: z.string().optional(),
  STRIPE_PRICE_STARTER_YEARLY: z.string().optional(),
  STRIPE_PRICE_PRO_MONTHLY: z.string().optional(),
  STRIPE_PRICE_PRO_YEARLY: z.string().optional(),
  STRIPE_PRICE_UNLIMITED_MONTHLY: z.string().optional(),
  STRIPE_PRICE_UNLIMITED_YEARLY: z.string().optional(),

  // Resend (optional - stub mode if not set)
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().email().optional(),

  // SMTP fallback
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),

  // Security
  CRON_SECRET: z.string().min(16).optional(),

  // Rate limiting (Upstash)
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),

  // Feature flags
  FEATURE_CII: z
    .string()
    .transform((v) => v === "true")
    .default("false"),
  FEATURE_SSO: z
    .string()
    .transform((v) => v === "true")
    .default("false"),
  FEATURE_WHITE_LABEL: z
    .string()
    .transform((v) => v === "true")
    .default("false"),

  // Monitoring
  SENTRY_DSN: z.string().optional(),

  // Storage
  STORAGE_BUCKET_DOCUMENTS: z.string().default("documents"),
  STORAGE_BUCKET_EXPORTS: z.string().default("exports"),

  // Defaults
  DEFAULT_LOCALE: z.enum(["fr", "en"]).default("fr"),
  DEFAULT_TIMEZONE: z.string().default("Europe/Paris"),

  // Billing
  TRIAL_DAYS: z.coerce.number().default(7),
  GRACE_PERIOD_DAYS: z.coerce.number().default(7),
});

// Parse and validate environment
function getEnv() {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error("Invalid environment variables:", result.error.format());
    // In development, allow app to start with missing optional vars
    if (process.env.NODE_ENV === "development") {
      console.warn("Running in development mode with partial configuration");
      return envSchema.parse({
        ...process.env,
        NEXT_PUBLIC_SUPABASE_URL:
          process.env.NEXT_PUBLIC_SUPABASE_URL || "http://localhost:54321",
        NEXT_PUBLIC_SUPABASE_ANON_KEY:
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "dev-anon-key",
      });
    }
    throw new Error("Invalid environment variables");
  }

  return result.data;
}

// Singleton config instance
let configInstance: ReturnType<typeof getEnv> | null = null;

export function getConfig() {
  if (!configInstance) {
    configInstance = getEnv();
  }
  return configInstance;
}

// Check if Stripe is configured
export function isStripeEnabled(): boolean {
  const config = getConfig();
  return !!(config.STRIPE_SECRET_KEY && config.STRIPE_WEBHOOK_SECRET);
}

// Check if Resend is configured
export function isResendEnabled(): boolean {
  const config = getConfig();
  return !!(config.RESEND_API_KEY && config.RESEND_FROM_EMAIL);
}

// Check if Upstash is configured
export function isUpstashEnabled(): boolean {
  const config = getConfig();
  return !!(
    config.UPSTASH_REDIS_REST_URL && config.UPSTASH_REDIS_REST_TOKEN
  );
}

// Plan configuration
export interface PlanConfig {
  key: string;
  name: { fr: string; en: string };
  dossierLimit: number;
  userLimit: number;
  exportLimit: number | null; // null = unlimited
  connectorLimit: number;
  features: string[];
  priceMonthly?: string;
  priceYearly?: string;
}

export const PLANS: Record<string, PlanConfig> = {
  starter: {
    key: "starter",
    name: { fr: "Starter", en: "Starter" },
    dossierLimit: 30,
    userLimit: 3,
    exportLimit: 100,
    connectorLimit: 1,
    features: ["basic_validation", "ubl_export", "facturx_export"],
  },
  pro: {
    key: "pro",
    name: { fr: "Pro", en: "Pro" },
    dossierLimit: 150,
    userLimit: 10,
    exportLimit: null,
    connectorLimit: 5,
    features: [
      "basic_validation",
      "advanced_validation",
      "ubl_export",
      "facturx_export",
      "api_access",
      "priority_support",
    ],
  },
  unlimited: {
    key: "unlimited",
    name: { fr: "Unlimited", en: "Unlimited" },
    dossierLimit: -1, // unlimited
    userLimit: -1,
    exportLimit: null,
    connectorLimit: -1,
    features: [
      "basic_validation",
      "advanced_validation",
      "ubl_export",
      "facturx_export",
      "cii_export",
      "api_access",
      "priority_support",
      "sso",
      "white_label",
    ],
  },
};

// Get plan by key with fallback
export function getPlan(planKey: string): PlanConfig {
  return PLANS[planKey] || PLANS.starter;
}

// Regulatory calendar (informational only)
export const REGULATORY_CALENDAR = [
  {
    date: "2024-09-01",
    milestone: {
      fr: "Grandes entreprises - Réception obligatoire",
      en: "Large enterprises - Mandatory reception",
    },
    type: "reception",
    size: ["ge"],
  },
  {
    date: "2025-09-01",
    milestone: {
      fr: "ETI et grandes entreprises - Émission obligatoire",
      en: "Mid-sized and large enterprises - Mandatory emission",
    },
    type: "emission",
    size: ["eti", "ge"],
  },
  {
    date: "2026-09-01",
    milestone: {
      fr: "PME et micro-entreprises - Émission obligatoire",
      en: "SMEs and micro-enterprises - Mandatory emission",
    },
    type: "emission",
    size: ["micro", "pme"],
  },
];

// Default checklist template
export const DEFAULT_CHECKLIST_ITEMS = [
  {
    category: "legal",
    item_key: "siret_verified",
    label: { fr: "SIRET vérifié", en: "SIRET verified" },
    evidenceRequired: true,
  },
  {
    category: "legal",
    item_key: "vat_number_verified",
    label: {
      fr: "N° TVA intracommunautaire vérifié",
      en: "VAT number verified",
    },
    evidenceRequired: true,
  },
  {
    category: "legal",
    item_key: "cgv_updated",
    label: {
      fr: "CGV mises à jour pour facturation électronique",
      en: "T&Cs updated for e-invoicing",
    },
    evidenceRequired: true,
  },
  {
    category: "technical",
    item_key: "erp_compatible",
    label: {
      fr: "Compatibilité ERP/logiciel de facturation vérifiée",
      en: "ERP/invoicing software compatibility verified",
    },
    evidenceRequired: false,
  },
  {
    category: "technical",
    item_key: "data_format_validated",
    label: {
      fr: "Format de données validé (UBL/Factur-X)",
      en: "Data format validated (UBL/Factur-X)",
    },
    evidenceRequired: false,
  },
  {
    category: "technical",
    item_key: "pdp_selected",
    label: {
      fr: "PDP sélectionnée et contractualisée",
      en: "PDP selected and contracted",
    },
    evidenceRequired: true,
  },
  {
    category: "organizational",
    item_key: "team_trained",
    label: { fr: "Équipe formée", en: "Team trained" },
    evidenceRequired: false,
  },
  {
    category: "organizational",
    item_key: "process_documented",
    label: { fr: "Processus documenté", en: "Process documented" },
    evidenceRequired: true,
  },
  {
    category: "organizational",
    item_key: "test_invoices_sent",
    label: { fr: "Factures de test envoyées", en: "Test invoices sent" },
    evidenceRequired: false,
  },
  {
    category: "financial",
    item_key: "rib_updated",
    label: {
      fr: "RIB communiqué à la PDP",
      en: "Bank details provided to PDP",
    },
    evidenceRequired: true,
  },
];

// VAT rates for France
export const FRENCH_VAT_RATES = [0, 2.1, 5.5, 10, 20];

// Supported currencies
export const SUPPORTED_CURRENCIES = ["EUR", "USD", "GBP", "CHF"];

// File size limits
export const FILE_LIMITS = {
  maxImportSize: 10 * 1024 * 1024, // 10MB
  maxDocumentSize: 25 * 1024 * 1024, // 25MB
  maxRowsPerImport: 10000,
};

// Type aliases for convenience
export type PlanId = keyof typeof PLANS;

// Lowercase alias for plans (for import compatibility)
export const plans = PLANS;

// Lazy-loaded env accessor (for import compatibility)
export const env = new Proxy({} as ReturnType<typeof getConfig>, {
  get(_, prop: string) {
    return getConfig()[prop as keyof ReturnType<typeof getConfig>];
  },
});
