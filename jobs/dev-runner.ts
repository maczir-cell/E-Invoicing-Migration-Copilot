/**
 * Development Job Runner
 * Runs cron jobs locally using node-cron
 */

import cron from "node-cron";

import logger from "@/lib/logger";

const jobLogger = logger.child({ module: "job-runner" });

// Job handlers
async function runReminders() {
  jobLogger.info("Running reminders job");
  try {
    // Import and run reminder handler
    const response = await fetch("http://localhost:3000/api/cron/reminders", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.CRON_SECRET}`,
      },
    });

    if (response.ok) {
      jobLogger.info("Reminders job completed successfully");
    } else {
      jobLogger.error({ status: response.status }, "Reminders job failed");
    }
  } catch (error) {
    jobLogger.error({ error }, "Reminders job error");
  }
}

async function runUsageCalculation() {
  jobLogger.info("Running usage calculation job");
  try {
    const response = await fetch("http://localhost:3000/api/cron/usage", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.CRON_SECRET}`,
      },
    });

    if (response.ok) {
      jobLogger.info("Usage calculation job completed successfully");
    } else {
      jobLogger.error({ status: response.status }, "Usage calculation job failed");
    }
  } catch (error) {
    jobLogger.error({ error }, "Usage calculation job error");
  }
}

async function runTransmissionRetries() {
  jobLogger.info("Running transmission retries job");
  try {
    const response = await fetch("http://localhost:3000/api/cron/transmissions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.CRON_SECRET}`,
      },
    });

    if (response.ok) {
      jobLogger.info("Transmission retries job completed successfully");
    } else {
      jobLogger.error({ status: response.status }, "Transmission retries job failed");
    }
  } catch (error) {
    jobLogger.error({ error }, "Transmission retries job error");
  }
}

// Schedule jobs
function scheduleJobs() {
  jobLogger.info("Starting job scheduler");

  // Reminders - every day at 9:00 AM
  cron.schedule("0 9 * * *", () => {
    runReminders();
  });

  // Usage calculation - first day of month at midnight
  cron.schedule("0 0 1 * *", () => {
    runUsageCalculation();
  });

  // Transmission retries - every 15 minutes
  cron.schedule("*/15 * * * *", () => {
    runTransmissionRetries();
  });

  jobLogger.info("Jobs scheduled successfully");
  jobLogger.info("- Reminders: daily at 9:00 AM");
  jobLogger.info("- Usage calculation: 1st of month at midnight");
  jobLogger.info("- Transmission retries: every 15 minutes");
}

// Start the scheduler
scheduleJobs();

// Keep the process running
process.on("SIGINT", () => {
  jobLogger.info("Shutting down job scheduler");
  process.exit(0);
});

process.on("SIGTERM", () => {
  jobLogger.info("Shutting down job scheduler");
  process.exit(0);
});
