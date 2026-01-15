/**
 * Connector Factory
 * Creates connector instances based on provider type
 */

import { connectorLogger } from "@/lib/logger";

import { ApiStubConnector } from "./api-stub";
import { FileDropConnector } from "./filedrop";
import type {
  ConnectorConfig,
  ConnectorInterface,
  ConnectorProvider,
} from "./types";

/**
 * Database connector record type
 */
interface DbConnectorRecord {
  id: string;
  type: string;
  config: Record<string, unknown>;
  is_active?: boolean;
}

/**
 * Create a connector instance from a database record
 */
export function createConnector(connector: DbConnectorRecord): ConnectorInterface;

/**
 * Create a connector instance from provider and config
 */
export function createConnector(
  provider: ConnectorProvider,
  config: ConnectorConfig
): ConnectorInterface;

/**
 * Create a connector instance (implementation)
 */
export function createConnector(
  providerOrConnector: ConnectorProvider | DbConnectorRecord,
  config?: ConnectorConfig
): ConnectorInterface {
  // Handle database record format
  if (typeof providerOrConnector === "object") {
    const connector = providerOrConnector as DbConnectorRecord;
    const provider = connector.type as ConnectorProvider;
    const connectorConfig = connector.config as ConnectorConfig;
    connectorLogger.info({ provider, connectorId: connector.id }, "Creating connector from record");
    return createConnectorInternal(provider, connectorConfig);
  }

  // Handle direct provider/config format
  return createConnectorInternal(providerOrConnector, config!);
}

/**
 * Internal connector creation
 */
function createConnectorInternal(
  provider: ConnectorProvider,
  config: ConnectorConfig
): ConnectorInterface {
  connectorLogger.info({ provider }, "Creating connector");

  switch (provider) {
    case "filedrop":
      return new FileDropConnector(config);

    case "api_stub":
      return new ApiStubConnector(config);

    case "sftp_stub":
      // SFTP stub uses FileDrop behavior for now
      connectorLogger.warn(
        { provider },
        "SFTP stub using FileDrop implementation"
      );
      return new FileDropConnector({
        ...config,
        outputPath: config.sftpPath || config.outputPath || "/tmp/sftp-outbox",
      });

    default:
      throw new Error(`Unknown connector provider: ${provider}`);
  }
}

/**
 * Get connector provider info
 */
export function getProviderInfo(provider: ConnectorProvider): {
  name: { fr: string; en: string };
  description: { fr: string; en: string };
  configFields: Array<{
    key: string;
    label: { fr: string; en: string };
    type: "text" | "password" | "number" | "boolean";
    required: boolean;
    placeholder?: string;
  }>;
} {
  switch (provider) {
    case "filedrop":
      return {
        name: {
          fr: "FileDrop (local)",
          en: "FileDrop (local)",
        },
        description: {
          fr: "Dépose les fichiers dans un répertoire local (test/développement)",
          en: "Drops files to a local directory (test/development)",
        },
        configFields: [
          {
            key: "outputPath",
            label: { fr: "Chemin de sortie", en: "Output path" },
            type: "text",
            required: false,
            placeholder: "/tmp/pdp-outbox",
          },
        ],
      };

    case "api_stub":
      return {
        name: {
          fr: "API Stub (test)",
          en: "API Stub (test)",
        },
        description: {
          fr: "Simule une API PDP pour les tests",
          en: "Simulates a PDP API for testing",
        },
        configFields: [
          {
            key: "apiEndpoint",
            label: { fr: "Endpoint API", en: "API Endpoint" },
            type: "text",
            required: false,
            placeholder: "https://api.example.com",
          },
          {
            key: "apiKey",
            label: { fr: "Clé API", en: "API Key" },
            type: "password",
            required: false,
          },
          {
            key: "rejectOnErrors",
            label: {
              fr: "Rejeter si erreurs de validation",
              en: "Reject on validation errors",
            },
            type: "boolean",
            required: false,
          },
        ],
      };

    case "sftp_stub":
      return {
        name: {
          fr: "SFTP Stub (test)",
          en: "SFTP Stub (test)",
        },
        description: {
          fr: "Simule une connexion SFTP pour les tests",
          en: "Simulates an SFTP connection for testing",
        },
        configFields: [
          {
            key: "sftpHost",
            label: { fr: "Hôte SFTP", en: "SFTP Host" },
            type: "text",
            required: false,
            placeholder: "sftp.example.com",
          },
          {
            key: "sftpPort",
            label: { fr: "Port", en: "Port" },
            type: "number",
            required: false,
            placeholder: "22",
          },
          {
            key: "sftpUser",
            label: { fr: "Utilisateur", en: "Username" },
            type: "text",
            required: false,
          },
          {
            key: "sftpPath",
            label: { fr: "Chemin distant", en: "Remote path" },
            type: "text",
            required: false,
            placeholder: "/invoices/outbox",
          },
        ],
      };

    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}

/**
 * Get all available providers
 */
export function getAvailableProviders(): ConnectorProvider[] {
  return ["filedrop", "api_stub", "sftp_stub"];
}
