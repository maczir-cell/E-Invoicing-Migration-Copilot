/**
 * FileDrop Connector
 * Simulates sending files to an output directory/bucket
 */

import { nanoid } from "nanoid";

import { connectorLogger } from "@/lib/logger";

import type {
  ConnectorConfig,
  ConnectorInterface,
  TransmissionEvent,
  TransmissionResult,
} from "./types";

// In-memory storage for simulated transmissions
const transmissions = new Map<
  string,
  {
    status: TransmissionResult["status"];
    exportId: string;
    filename: string;
    createdAt: Date;
    events: TransmissionEvent[];
  }
>();

export class FileDropConnector implements ConnectorInterface {
  private config: ConnectorConfig;

  constructor(config: ConnectorConfig) {
    this.config = {
      outputPath: config.outputPath || "/tmp/pdp-outbox",
      ...config,
    };
  }

  async send(params: {
    exportId: string;
    content: Buffer | Uint8Array;
    filename: string;
    metadata: Record<string, string>;
  }): Promise<TransmissionResult> {
    const transmissionId = nanoid();
    const now = new Date().toISOString();

    connectorLogger.info(
      {
        transmissionId,
        exportId: params.exportId,
        filename: params.filename,
        size: params.content.length,
      },
      "FileDrop: Sending export"
    );

    const events: TransmissionEvent[] = [
      {
        status: "queued",
        timestamp: now,
        message: "Export queued for transmission",
      },
    ];

    try {
      // Simulate file write (in a real implementation, write to storage)
      // For now, just store in memory
      const sentEvent: TransmissionEvent = {
        status: "sent",
        timestamp: new Date().toISOString(),
        message: `File written to ${this.config.outputPath}/${params.filename}`,
      };
      events.push(sentEvent);

      // Simulate acknowledgment after a short delay
      const ackEvent: TransmissionEvent = {
        status: "ack",
        timestamp: new Date().toISOString(),
        message: "File received and acknowledged (simulated)",
      };
      events.push(ackEvent);

      // Store transmission
      transmissions.set(transmissionId, {
        status: "ack",
        exportId: params.exportId,
        filename: params.filename,
        createdAt: new Date(),
        events,
      });

      connectorLogger.info(
        {
          transmissionId,
          exportId: params.exportId,
        },
        "FileDrop: Export sent successfully"
      );

      return {
        success: true,
        status: "ack",
        remoteId: transmissionId,
        timeline: events,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      const failEvent: TransmissionEvent = {
        status: "failed",
        timestamp: new Date().toISOString(),
        message: errorMessage,
      };
      events.push(failEvent);

      transmissions.set(transmissionId, {
        status: "failed",
        exportId: params.exportId,
        filename: params.filename,
        createdAt: new Date(),
        events,
      });

      connectorLogger.error(
        {
          error,
          transmissionId,
          exportId: params.exportId,
        },
        "FileDrop: Export failed"
      );

      return {
        success: false,
        status: "failed",
        remoteId: transmissionId,
        error: errorMessage,
        timeline: events,
      };
    }
  }

  async checkStatus(transmissionId: string): Promise<TransmissionResult> {
    const transmission = transmissions.get(transmissionId);

    if (!transmission) {
      return {
        success: false,
        status: "failed",
        error: "Transmission not found",
        timeline: [],
      };
    }

    return {
      success: transmission.status === "ack" || transmission.status === "sent",
      status: transmission.status,
      remoteId: transmissionId,
      timeline: transmission.events,
    };
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    connectorLogger.info(
      { outputPath: this.config.outputPath },
      "FileDrop: Testing connection"
    );

    // In a real implementation, verify the output path is writable
    // For now, always succeed
    return {
      success: true,
      message: `FileDrop connector ready. Output: ${this.config.outputPath}`,
    };
  }
}
