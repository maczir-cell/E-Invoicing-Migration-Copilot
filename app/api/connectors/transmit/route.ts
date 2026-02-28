/**
 * Connector Transmission API Route
 * Transmits exports to configured PDP connectors
 */

import { NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/config";
import logger from "@/lib/logger";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { createConnector } from "@/server/connectors";

const transmitLogger = logger.child({ module: "api-connectors-transmit" });

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse request body
    const body = await request.json();
    const { exportId, connectorId, organisationId } = body;

    if (!exportId || !connectorId || !organisationId) {
      return NextResponse.json(
        { error: "Missing required fields: exportId, connectorId, organisationId" },
        { status: 400 }
      );
    }

    // Verify user has access to organisation
    const { data: membership } = await supabase
      .from("memberships")
      .select("role")
      .eq("user_id", user.id)
      .eq("organisation_id", organisationId)
      .single();

    if (!membership) {
      return NextResponse.json(
        { error: "No access to this organisation" },
        { status: 403 }
      );
    }

    // Only owner and admin can transmit
    if (!["owner", "admin"].includes(membership.role)) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    const serviceClient = createServiceClient();

    // Fetch export record
    const { data: exportRecord, error: exportError } = await serviceClient
      .from("exports")
      .select("*")
      .eq("id", exportId)
      .eq("organisation_id", organisationId)
      .single();

    if (exportError || !exportRecord) {
      return NextResponse.json(
        { error: "Export not found" },
        { status: 404 }
      );
    }

    // Fetch connector
    const { data: connector, error: connectorError } = await serviceClient
      .from("pdp_connectors")
      .select("*")
      .eq("id", connectorId)
      .eq("organisation_id", organisationId)
      .single();

    if (connectorError || !connector) {
      return NextResponse.json(
        { error: "Connector not found" },
        { status: 404 }
      );
    }

    if (!connector.is_active) {
      return NextResponse.json(
        { error: "Connector is not active" },
        { status: 400 }
      );
    }

    transmitLogger.info(
      { exportId, connectorId, connectorType: connector.type },
      "Starting transmission"
    );

    // Create transmission record
    const { data: transmission, error: txCreateError } = await serviceClient
      .from("pdp_transmissions")
      .insert({
        organisation_id: organisationId,
        connector_id: connectorId,
        export_id: exportId,
        status: "pending",
        retry_count: 0,
      })
      .select()
      .single();

    if (txCreateError || !transmission) {
      transmitLogger.error({ error: txCreateError }, "Failed to create transmission record");
      return NextResponse.json(
        { error: "Failed to create transmission" },
        { status: 500 }
      );
    }

    try {
      // Download export file
      const { data: fileData, error: downloadError } = await serviceClient.storage
        .from(env.STORAGE_BUCKET_EXPORTS)
        .download(exportRecord.file_path);

      if (downloadError || !fileData) {
        throw new Error(`Failed to download file: ${downloadError?.message}`);
      }

      // Create connector instance
      const connectorInstance = createConnector(connector);

      // Transmit
      const result = await connectorInstance.transmit({
        exportId,
        fileName: exportRecord.file_name,
        fileContent: Buffer.from(await fileData.arrayBuffer()),
        format: exportRecord.format,
        metadata: exportRecord.metadata,
      });

      if (result.success) {
        // Update transmission as completed
        await serviceClient
          .from("pdp_transmissions")
          .update({
            status: "completed",
            external_id: result.externalId,
            response_data: result.responseData,
            completed_at: new Date().toISOString(),
          })
          .eq("id", transmission.id);

        // Update export record
        await serviceClient
          .from("exports")
          .update({
            transmission_status: "transmitted",
            transmitted_at: new Date().toISOString(),
          })
          .eq("id", exportId);

        // Log audit entry
        await serviceClient.from("audit_logs").insert({
          organisation_id: organisationId,
          user_id: user.id,
          action: "transmission_completed",
          entity_type: "pdp_transmission",
          entity_id: transmission.id,
          new_data: {
            connector_type: connector.type,
            export_id: exportId,
            external_id: result.externalId,
          },
        });

        transmitLogger.info(
          { transmissionId: transmission.id, externalId: result.externalId },
          "Transmission completed"
        );

        return NextResponse.json({
          success: true,
          transmissionId: transmission.id,
          externalId: result.externalId,
          status: "completed",
        });
      } else {
        throw new Error(result.error ?? "Transmission failed");
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      // Update transmission as failed
      await serviceClient
        .from("pdp_transmissions")
        .update({
          status: "failed",
          error_message: errorMessage,
        })
        .eq("id", transmission.id);

      transmitLogger.error(
        { error: errorMessage, transmissionId: transmission.id },
        "Transmission failed"
      );

      return NextResponse.json({
        success: false,
        transmissionId: transmission.id,
        error: errorMessage,
        status: "failed",
      });
    }
  } catch (error) {
    transmitLogger.error({ error }, "Transmission request failed");
    return NextResponse.json(
      { error: "Transmission failed" },
      { status: 500 }
    );
  }
}
