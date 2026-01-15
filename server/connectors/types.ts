/**
 * PDP Connector Types
 */

export type ConnectorProvider = "filedrop" | "api_stub" | "sftp_stub";

export type TransmissionStatus =
  | "queued"
  | "sent"
  | "ack"
  | "rejected"
  | "failed";

export interface ConnectorConfig {
  // FileDrop
  outputPath?: string;

  // API Stub
  apiEndpoint?: string;
  apiKey?: string;
  rejectOnErrors?: boolean;

  // SFTP Stub
  sftpHost?: string;
  sftpPort?: number;
  sftpUser?: string;
  sftpPath?: string;
}

export interface TransmissionResult {
  success: boolean;
  status: TransmissionStatus;
  remoteId?: string;
  error?: string;
  timeline: TransmissionEvent[];
}

export interface TransmissionEvent {
  status: TransmissionStatus;
  timestamp: string;
  message?: string;
}

export interface ConnectorInterface {
  /**
   * Send an export to the PDP
   */
  send(params: {
    exportId: string;
    content: Buffer | Uint8Array;
    filename: string;
    metadata: Record<string, string>;
  }): Promise<TransmissionResult>;

  /**
   * Check the status of a transmission
   */
  checkStatus(transmissionId: string): Promise<TransmissionResult>;

  /**
   * Test the connection
   */
  testConnection(): Promise<{ success: boolean; message: string }>;
}
