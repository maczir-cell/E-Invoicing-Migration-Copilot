/**
 * Cron Job: Calculate Usage
 * Runs on the 1st of each month at midnight
 */

import { NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/config";
import logger from "@/lib/logger";
import { createServiceClient } from "@/lib/supabase/server";

const cronLogger = logger.child({ module: "cron-usage" });

export async function POST(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  cronLogger.info("Starting usage calculation job");

  try {
    const supabase = createServiceClient();
    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const periodEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    // Get all organisations
    const { data: organisations, error: orgsError } = await supabase
      .from("organisations")
      .select("id, name, plan");

    if (orgsError) {
      cronLogger.error({ error: orgsError }, "Failed to fetch organisations");
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    cronLogger.info(
      { count: organisations?.length ?? 0 },
      "Processing organisations"
    );

    let processed = 0;

    for (const org of organisations ?? []) {
      try {
        // Count active dossiers
        const { count: dossierCount } = await supabase
          .from("dossiers")
          .select("*", { count: "exact", head: true })
          .eq("organisation_id", org.id)
          .eq("status", "active");

        // Count active users
        const { count: userCount } = await supabase
          .from("memberships")
          .select("*", { count: "exact", head: true })
          .eq("organisation_id", org.id);

        // Count invoices imported this period
        const { count: invoiceCount } = await supabase
          .from("invoice_rows")
          .select("*", { count: "exact", head: true })
          .eq("organisation_id", org.id)
          .gte("created_at", periodStart.toISOString())
          .lte("created_at", periodEnd.toISOString());

        // Count exports this period
        const { count: exportCount } = await supabase
          .from("exports")
          .select("*", { count: "exact", head: true })
          .eq("organisation_id", org.id)
          .gte("created_at", periodStart.toISOString())
          .lte("created_at", periodEnd.toISOString());

        // Upsert usage counter
        const { error: upsertError } = await supabase
          .from("usage_counters")
          .upsert(
            {
              organisation_id: org.id,
              period_start: periodStart.toISOString(),
              period_end: periodEnd.toISOString(),
              dossier_count: dossierCount ?? 0,
              user_count: userCount ?? 0,
              invoice_count: invoiceCount ?? 0,
              export_count: exportCount ?? 0,
              updated_at: now.toISOString(),
            },
            {
              onConflict: "organisation_id,period_start",
            }
          );

        if (upsertError) {
          cronLogger.error(
            { error: upsertError, orgId: org.id },
            "Failed to upsert usage counter"
          );
        } else {
          processed++;
        }

        // Log audit entry
        await supabase.from("audit_logs").insert({
          organisation_id: org.id,
          action: "usage_calculated",
          entity_type: "usage_counter",
          new_data: {
            period_start: periodStart.toISOString(),
            period_end: periodEnd.toISOString(),
            dossier_count: dossierCount ?? 0,
            user_count: userCount ?? 0,
            invoice_count: invoiceCount ?? 0,
            export_count: exportCount ?? 0,
          },
        });
      } catch (error) {
        cronLogger.error(
          { error, orgId: org.id },
          "Failed to calculate usage for organisation"
        );
      }
    }

    cronLogger.info({ processed }, "Usage calculation job completed");

    return NextResponse.json({
      success: true,
      processed,
      total: organisations?.length ?? 0,
    });
  } catch (error) {
    cronLogger.error({ error }, "Usage calculation job failed");
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
