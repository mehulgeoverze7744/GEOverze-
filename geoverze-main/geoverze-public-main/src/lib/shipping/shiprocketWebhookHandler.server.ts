/**
 * HTTP entry for Shiprocket webhooks (wire from Nitro/server when credentials exist).
 */

import {
  classifyShiprocketWebhookAuth,
  verifyShiprocketWebhook,
} from "./shiprocketWebhookVerify.server.ts";
import {
  describeShiprocketServiceClientAvailability,
  processShiprocketWebhook,
  type ShiprocketWebhookEnvelope,
} from "./shiprocketWebhookProcess.server.ts";
import {
  dashboardSentinelMatchDiagnostics,
  downloadedSampleMatchDiagnostics,
  isShiprocketConnectivityProbe,
  isShiprocketDashboardLiveTestPayload,
  isShiprocketOfficialDocumentationDemoPayload,
  isShiprocketWebhookTestPayload,
  resolveShipmentLookup,
  shiprocketDashboardPayloadInspectionDiagnostics,
  shiprocketWebhookEnvelopeStructureDiagnostics,
} from "./shiprocketWebhookPayload.server.ts";
import { bodyUtf8ByteLength } from "./shiprocketWebhookDiagnostics.server.ts";
import {
  mapWebhookProcessResultToHttp,
  shiprocketWebhookTestAck,
} from "./shiprocketWebhookResponse.server.ts";
import {
  classifyConnectivityProbeAckCategory,
  logCarrierWebhookPayloadShape,
  logCarrierWebhookServiceClientConfig,
  logCarrierWebhookStage,
  type CarrierWebhookAckCategory,
} from "./shiprocketWebhookDiagnostics.server.ts";

export type ShiprocketWebhookHandlerResult = {
  status: number;
  body: Record<string, unknown>;
  ackCategory: CarrierWebhookAckCategory;
};

export async function handleShiprocketWebhookRequest(input: {
  rawBody: string;
  headers: { token?: string | null; signature?: string | null };
  diagnostics?: { correlationId: string };
}): Promise<ShiprocketWebhookHandlerResult> {
  const correlationId = input.diagnostics?.correlationId ?? "no-correlation-id";

  const authOutcome = classifyShiprocketWebhookAuth(input.rawBody, input.headers);
  const authOk = authOutcome === "token_ok" || authOutcome === "hmac_ok";
  logCarrierWebhookStage({
    event: "carrier_webhook_stage",
    correlationId,
    stage: "auth_verify",
    authOk,
    authOutcome,
  });

  if (!authOk) {
    return {
      status: 401,
      body: { ok: false, reason: "unauthorized" },
      ackCategory: "unauthorized",
    };
  }

  let envelope: ShiprocketWebhookEnvelope;
  try {
    envelope = JSON.parse(input.rawBody) as ShiprocketWebhookEnvelope;
  } catch {
    logCarrierWebhookStage({
      event: "carrier_webhook_stage",
      correlationId,
      stage: "json_parse",
      authOk: true,
    });
    return {
      status: 400,
      body: { ok: false, reason: "invalid_json" },
      ackCategory: "internal_error",
    };
  }

  const shape = shiprocketWebhookEnvelopeStructureDiagnostics(envelope);
  logCarrierWebhookPayloadShape({ correlationId, shape });

  const downloadDiag = downloadedSampleMatchDiagnostics(envelope);
  const bodyBytes = bodyUtf8ByteLength(input.rawBody);
  const sentinelDiag = dashboardSentinelMatchDiagnostics(envelope);
  const inspectDiag = shiprocketDashboardPayloadInspectionDiagnostics(envelope);
  const connectivityProbe = isShiprocketConnectivityProbe(envelope);
  logCarrierWebhookStage({
    event: "carrier_webhook_stage",
    correlationId,
    stage: "connectivity_probe",
    authOk: true,
    connectivityProbe,
    bodyByteLength: bodyBytes,
    downloadSampleMatch: downloadDiag.matches,
    officialDemoMatch: isShiprocketOfficialDocumentationDemoPayload(envelope),
    dashboardLiveTestMatch: isShiprocketDashboardLiveTestPayload(envelope),
    explicitTestPayload: isShiprocketWebhookTestPayload(envelope),
    sentinelAwbOk: sentinelDiag.awbOk,
    sentinelOrderIdOk: sentinelDiag.orderIdOk,
    sentinelSrOrderIdOk: sentinelDiag.srOrderIdOk,
    sentinelCourierNameOk: sentinelDiag.courierNameOk,
    sentinelCurrentStatusOk: sentinelDiag.currentStatusOk,
    sentinelShipmentStatusOk: sentinelDiag.shipmentStatusOk,
    sentinelCurrentStatusIdOk: sentinelDiag.currentStatusIdOk,
    sentinelShipmentStatusIdOk: sentinelDiag.shipmentStatusIdOk,
    sentinelAllScansFingerprintOk: sentinelDiag.allScansFingerprintOk,
    inspectScansIsArray: inspectDiag.scansIsArray,
    inspectScansLength: inspectDiag.scansLength,
    inspectFirstScanFieldNames: inspectDiag.firstScanFieldNames,
    inspectLastScanFieldNames: inspectDiag.lastScanFieldNames,
    inspectFirstScanMatchesApidocManifestFingerprint:
      inspectDiag.firstScanMatchesApidocManifestFingerprint,
    inspectFirstScanMatchesApidocPickupFingerprint:
      inspectDiag.firstScanMatchesApidocPickupFingerprint,
    inspectLastScanMatchesApidocManifestFingerprint:
      inspectDiag.lastScanMatchesApidocManifestFingerprint,
    inspectLastScanMatchesApidocPickupFingerprint:
      inspectDiag.lastScanMatchesApidocPickupFingerprint,
    inspectApidocManifestAndPickupPairMatch: inspectDiag.apidocManifestAndPickupPairMatch,
    inspectChannelFieldPresent: inspectDiag.channelFieldPresent,
    inspectChannelOrderIdFieldPresent: inspectDiag.channelOrderIdFieldPresent,
    inspectHasChannelId: inspectDiag.hasChannelId,
    inspectChannelIdJsonType: inspectDiag.channelIdJsonType,
    inspectFirstScanMatchesSentinelManifestFingerprint:
      inspectDiag.firstScanMatchesSentinelManifestFingerprint,
    inspectSecondScanMatchesSentinelManifestFingerprint:
      inspectDiag.secondScanMatchesSentinelManifestFingerprint,
    inspectScansFieldNamesEqual: inspectDiag.scansFieldNamesEqual,
    inspectShipmentStatusEqualsDeliveredTitle: inspectDiag.shipmentStatusEqualsDeliveredTitle,
    inspectShipmentStatusEqualsDeliveredUpper: inspectDiag.shipmentStatusEqualsDeliveredUpper,
    inspectHasAwb: inspectDiag.hasAwb,
    inspectAwbJsonType: inspectDiag.awbJsonType,
    inspectHasOrderId: inspectDiag.hasOrderId,
    inspectOrderIdJsonType: inspectDiag.orderIdJsonType,
    inspectHasSrOrderId: inspectDiag.hasSrOrderId,
    inspectSrOrderIdJsonType: inspectDiag.srOrderIdJsonType,
    inspectHasShipmentId: inspectDiag.hasShipmentId,
    inspectShipmentIdJsonType: inspectDiag.shipmentIdJsonType,
    inspectHasCurrentStatus: inspectDiag.hasCurrentStatus,
    inspectHasShipmentStatus: inspectDiag.hasShipmentStatus,
    inspectHasCurrentStatusId: inspectDiag.hasCurrentStatusId,
    inspectCurrentStatusIdJsonType: inspectDiag.currentStatusIdJsonType,
    inspectHasShipmentStatusId: inspectDiag.hasShipmentStatusId,
    inspectShipmentStatusIdJsonType: inspectDiag.shipmentStatusIdJsonType,
    inspectHasCourierName: inspectDiag.hasCourierName,
    downloadSampleScansIsArray: downloadDiag.scansIsArray,
    downloadSampleScansLength: downloadDiag.scansLength,
    downloadSampleAwbOk: downloadDiag.awbOk,
    downloadSampleOrderIdOk: downloadDiag.orderIdOk,
    downloadSampleCurrentStatusOk: downloadDiag.currentStatusOk,
    downloadSampleShipmentStatusOk: downloadDiag.shipmentStatusOk,
    downloadSampleCurrentStatusIdOk: downloadDiag.currentStatusIdOk,
    downloadSampleShipmentStatusIdOk: downloadDiag.shipmentStatusIdOk,
    downloadSampleChannelOrderIdOk: downloadDiag.channelOrderIdOk,
    downloadSampleChannelOk: downloadDiag.channelOk,
    downloadSampleCourierNameOk: downloadDiag.courierNameOk,
  });

  if (connectivityProbe) {
    const testAck = shiprocketWebhookTestAck();
    return {
      ...testAck,
      ackCategory: classifyConnectivityProbeAckCategory(envelope),
    };
  }

  const routing = resolveShipmentLookup(envelope);
  logCarrierWebhookStage({
    event: "carrier_webhook_stage",
    correlationId,
    stage: "routing_check",
    authOk: true,
    routingResolved: routing !== null,
    lookupKind: routing?.kind ?? "none",
  });

  if (!routing) {
    return {
      status: 422,
      body: { ok: false, reason: "missing_routing_fields" },
      ackCategory: "internal_error",
    };
  }

  const serviceAvailability = describeShiprocketServiceClientAvailability();
  if (!serviceAvailability.available) {
    logCarrierWebhookServiceClientConfig({
      correlationId,
      stage: "shipment_process",
      availability: serviceAvailability,
    });
  }

  const result = await processShiprocketWebhook(input.rawBody, envelope);
  logCarrierWebhookStage({
    event: "carrier_webhook_stage",
    correlationId,
    stage: "shipment_process",
    authOk: true,
    routingResolved: true,
    processOk: result.ok,
    processReason: result.ok ? "ok" : result.reason,
  });

  const http = mapWebhookProcessResultToHttp(result);
  let ackCategory: CarrierWebhookAckCategory = "internal_error";
  if (result.ok) {
    ackCategory = "processed_event";
  } else if (result.reason === "shipment_not_found") {
    ackCategory = "unknown_awb";
  }
  return { ...http, ackCategory };
}