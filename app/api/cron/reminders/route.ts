/**
 * Cron Job: Send Reminders
 * Runs daily at 9:00 AM
 */

import { NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/config";
import logger from "@/lib/logger";
import { createServiceClient } from "@/lib/supabase/server";

const cronLogger = logger.child({ module: "cron-reminders" });

export async function POST(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  cronLogger.info("Starting reminders job");

  try {
    const supabase = createServiceClient();
    const now = new Date();

    // Get pending reminders that are due
    const { data: reminders, error: remindersError } = await supabase
      .from("reminders")
      .select(`
        *,
        dossier:dossiers(
          id,
          name,
          client:clients(id, name, email),
          organisation:organisations(id, name)
        )
      `)
      .eq("status", "pending")
      .lte("send_at", now.toISOString());

    if (remindersError) {
      cronLogger.error({ error: remindersError }, "Failed to fetch reminders");
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    cronLogger.info({ count: reminders?.length ?? 0 }, "Found due reminders");

    let sent = 0;
    let failed = 0;

    for (const reminder of reminders ?? []) {
      try {
        // Import email client dynamically to support stub mode
        const { sendReminderEmail } = await import("@/lib/email/client");

        const recipientEmail =
          reminder.recipient_email || reminder.dossier?.client?.email;

        if (!recipientEmail) {
          cronLogger.warn(
            { reminderId: reminder.id },
            "No recipient email for reminder"
          );
          continue;
        }

        await sendReminderEmail({
          to: recipientEmail,
          reminderType: reminder.type,
          dossierName: reminder.dossier?.name ?? "Unknown",
          clientName: reminder.dossier?.client?.name ?? "Unknown",
          organisationName: reminder.dossier?.organisation?.name ?? "Unknown",
          dueDate: reminder.due_date,
          customMessage: reminder.custom_message,
        });

        // Mark as sent
        await supabase
          .from("reminders")
          .update({ status: "sent", sent_at: new Date().toISOString() })
          .eq("id", reminder.id);

        sent++;
      } catch (error) {
        cronLogger.error(
          { error, reminderId: reminder.id },
          "Failed to send reminder"
        );

        // Mark as failed
        await supabase
          .from("reminders")
          .update({ status: "failed" })
          .eq("id", reminder.id);

        failed++;
      }
    }

    cronLogger.info({ sent, failed }, "Reminders job completed");

    return NextResponse.json({
      success: true,
      processed: (reminders?.length ?? 0),
      sent,
      failed,
    });
  } catch (error) {
    cronLogger.error({ error }, "Reminders job failed");
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
