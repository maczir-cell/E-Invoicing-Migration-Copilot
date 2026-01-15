/**
 * API Stub Connector
 * Simulates an API-based PDP connection for testing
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
    hasErrors: boolean;
  }
>();

export class ApiStubConnector implements ConnectorInterface {
  private config: ConnectorConfig;

  constructor(config: ConnectorConfig) {
    this.config = {
      apiEndpoint: config.apiEndpoint || "https://api.pdp-stub.example.com",
      rejectOnErrors: config.rejectOnErrors ?? true,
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
        endpoint: this.config.apiEndpoint,
      },
      "ApiStub: Sending export"
    );

    const events: TransmissionEvent[] = [
      {
        status: "queued",
        timestamp: now,
        message: "Export queued for API transmission",
      },
    ];

    // Check if metadata indicates errors
    const hasErrors = params.metadata.hasErrors === "true";

    // Simulate API call with small delay
    await new Promise((resolve) => setTimeout(resolve, 100));

    events.push({
      status: "sent",
      timestamp: new Date().toISOString(),
      message: `POST ${this.config.apiEndpoint}/invoices`,
    });

    // Simulate rejection if errors and rejectOnErrors is true
    if (hasErrors && this.config.rejectOnErrors) {
      events.push({
        status: "rejected",
        timestamp: new Date().toISOString(),
        message: "Invoice rejected: validation errors detected",
      });

      transmissions.set(transmissionId, {
        status: "rejected",
        exportId: params.exportId,
        filename: params.filename,
        createdAt: new Date(),
        events,
        hasErrors,
      });

      connectorLogger.warn(
        {
          transmissionId,
          exportId: params.exportId,
          reason: "validation_errors",
        },
        "ApiStub: Export rejected"
      );

      return {
        success: false,
        status: "rejected",
        remoteId: transmissionId,
        error: "Invoice rejected due to validation errors",
        timeline: events,
      };
    }

    // Simulate acknowledgment
    events.push({
      status: "ack",
      timestamp: new Date().toISOString(),
      message: `Acknowledged with reference: ${transmissionId}`,
    });

    transmissions.set(transmissionId, {
      status: "ack",
      exportId: params.exportId,
      filename: params.filename,
      createdAt: new Date(),
      events,
      hasErrors,
    });

    connectorLogger.info(
      {
        transmissionId,
        exportId: params.exportId,
      },
      "ApiStub: Export acknowledged"
    );

    return {
      success: true,
      status: "ack",
      remoteId: transmissionId,
      timeline: events,
    };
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
      { apiEndpoint: this.config.apiEndpoint },
      "ApiStub: Testing connection"
    );

    // Simulate API health check
    await new Promise((resolve) => setTimeout(resolve, 50));

    // 90% success rate for testing variability
    const success = Math.random() > 0.1;

    if (success) {
      return {
        success: true,
        message: `API connection successful: ${this.config.apiEndpoint}`,
      };
    } else {
      return {
        success: false,
        message: "API connection timeout (simulated)",
      };
    }
  }
}
