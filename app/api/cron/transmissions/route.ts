/**
 * Cron Job: Retry Failed Transmissions
 * Runs every 15 minutes
 */

import { NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/config";
import logger from "@/lib/logger";
import { createServiceClient } from "@/lib/supabase/server";
import { createConnector } from "@/server/connectors";

const cronLogger = logger.child({ module: "cron-transmissions" });

const MAX_RETRIES = 3;

export async function POST(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  cronLogger.info("Starting transmission retries job");

  try {
    const supabase = createServiceClient();

    // Get failed transmissions that can be retried
    const { data: transmissions, error: txError } = await supabase
      .from("pdp_transmissions")
      .select(`
        *,
        connector:pdp_connectors(*),
        export:exports(*)
      `)
      .in("status", ["failed", "pending"])
      .lt("retry_count", MAX_RETRIES)
      .order("created_at", { ascending: true })
      .limit(50);

    if (txError) {
      cronLogger.error({ error: txError }, "Failed to fetch transmissions");
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    cronLogger.info(
      { count: transmissions?.length ?? 0 },
      "Found transmissions to retry"
    );

    let succeeded = 0;
    let failed = 0;
    let skipped = 0;

    for (const transmission of transmissions ?? []) {
      try {
        if (!transmission.connector || !transmission.export) {
          cronLogger.warn(
            { transmissionId: transmission.id },
            "Missing connector or export data"
          );
          skipped++;
          continue;
        }

        // Create connector instance
        const connector = createConnector(transmission.connector);

        // Update status to pending
        await supabase
          .from("pdp_transmissions")
          .update({
            status: "pending",
            retry_count: transmission.retry_count + 1,
          })
          .eq("id", transmission.id);

        // Get export file from storage
        const { data: fileData, error: fileError } = await supabase.storage
          .from(env.STORAGE_BUCKET_EXPORTS)
          .download(transmission.export.file_path);

        if (fileError || !fileData) {
          throw new Error(`Failed to download export file: ${fileError?.message}`);
        }

        // Convert to buffer
        const buffer = Buffer.from(await fileData.arrayBuffer());

        // Attempt transmission
        const result = await connector.transmit({
          exportId: transmission.export_id,
          fileName: transmission.export.file_path.split("/").pop() ?? "export.xml",
          fileContent: buffer,
          format: transmission.export.format,
          metadata: transmission.export.metadata,
        });

        if (result.success) {
          await supabase
            .from("pdp_transmissions")
            .update({
              status: "completed",
              external_id: result.externalId,
              response_data: result.responseData,
              completed_at: new Date().toISOString(),
            })
            .eq("id", transmission.id);

          succeeded++;
        } else {
          throw new Error(result.error ?? "Transmission failed");
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        cronLogger.error(
          { error: errorMessage, transmissionId: transmission.id },
          "Transmission retry failed"
        );

        const newStatus =
          transmission.retry_count + 1 >= MAX_RETRIES ? "failed" : "failed";

        await supabase
          .from("pdp_transmissions")
          .update({
            status: newStatus,
            error_message: errorMessage,
          })
          .eq("id", transmission.id);

        failed++;
      }
    }

    cronLogger.info(
      { succeeded, failed, skipped },
      "Transmission retries job completed"
    );

    return NextResponse.json({
      success: true,
      processed: transmissions?.length ?? 0,
      succeeded,
      failed,
      skipped,
    });
  } catch (error) {
    cronLogger.error({ error }, "Transmission retries job failed");
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
