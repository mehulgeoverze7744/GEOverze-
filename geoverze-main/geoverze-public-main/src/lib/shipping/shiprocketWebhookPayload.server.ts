/**
 * Shiprocket tracking webhook payload helpers (official sample shape).
 * @see https://apidocs.shiprocket.in/
 */

/** Shiprocket JSON may send numeric AWB codes; always coerce before string ops. */
export function shiprocketWebhookString(value: unknown): string {
  if (value == null) return "";
  return String(value).trim();
}

export function shiprocketWebhookJsonType(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function sortedScanFieldNames(scan: unknown): string {
  if (!scan || typeof scan !== "object" || Array.isArray(scan)) return "";
  return Object.keys(scan as Record<string, unknown>)
    .sort()
    .join(",");
}

/**
 * Privacy-safe payload shape for production diagnostics (no values, no customer data).
 * Inferred production dashboard test (2026-03): non-doc AWB/order/courier, status ids 7, two scans.
 */
export type ShiprocketWebhookEnvelopeStructureDiagnostics = {
  topLevelKeyCount: number;
  topLevelFieldNames: string;
  hasAwb: boolean;
  awbJsonType: string;
  hasOrderId: boolean;
  orderIdJsonType: string;
  hasSrOrderId: boolean;
  srOrderIdJsonType: string;
  hasShipmentId: boolean;
  shipmentIdJsonType: string;
  hasCurrentStatus: boolean;
  currentStatusJsonType: string;
  hasShipmentStatus: boolean;
  shipmentStatusJsonType: string;
  hasCurrentStatusId: boolean;
  currentStatusIdJsonType: string;
  hasShipmentStatusId: boolean;
  shipmentStatusIdJsonType: string;
  hasChannel: boolean;
  channelJsonType: string;
  hasChannelOrderId: boolean;
  channelOrderIdJsonType: string;
  hasCourierName: boolean;
  courierNameJsonType: string;
  hasTestBoolean: boolean;
  hasWebhookTestBoolean: boolean;
  hasEventField: boolean;
  eventFieldJsonType: string;
  hasEventTypeField: boolean;
  eventTypeFieldJsonType: string;
  scansIsArray: boolean;
  scansLength: number;
  firstScanFieldNames: string;
  lastScanFieldNames: string;
};

export function shiprocketWebhookEnvelopeStructureDiagnostics(
  envelope: ShiprocketWebhookEnvelope,
): ShiprocketWebhookEnvelopeStructureDiagnostics {
  const scans = envelope.scans;
  const scansIsArray = Array.isArray(scans);
  const scansLength = scansIsArray ? scans.length : 0;
  const firstScan = scansIsArray && scansLength > 0 ? scans[0] : undefined;
  const lastScan = scansIsArray && scansLength > 0 ? scans[scansLength - 1] : undefined;

  const keys = Object.keys(envelope).filter(
    (k) => envelope[k] !== undefined && envelope[k] !== null,
  );

  return {
    topLevelKeyCount: keys.length,
    topLevelFieldNames: keys.sort().join(","),
    hasAwb: envelope.awb !== undefined && envelope.awb !== null && shiprocketWebhookString(envelope.awb) !== "",
    awbJsonType: shiprocketWebhookJsonType(envelope.awb),
    hasOrderId:
      envelope.order_id !== undefined &&
      envelope.order_id !== null &&
      shiprocketWebhookString(envelope.order_id) !== "",
    orderIdJsonType: shiprocketWebhookJsonType(envelope.order_id),
    hasSrOrderId: envelope.sr_order_id !== undefined && envelope.sr_order_id !== null,
    srOrderIdJsonType: shiprocketWebhookJsonType(envelope.sr_order_id),
    hasShipmentId: envelope.shipment_id !== undefined && envelope.shipment_id !== null,
    shipmentIdJsonType: shiprocketWebhookJsonType(envelope.shipment_id),
    hasCurrentStatus:
      envelope.current_status !== undefined &&
      envelope.current_status !== null &&
      shiprocketWebhookString(envelope.current_status) !== "",
    currentStatusJsonType: shiprocketWebhookJsonType(envelope.current_status),
    hasShipmentStatus:
      envelope.shipment_status !== undefined &&
      envelope.shipment_status !== null &&
      shiprocketWebhookString(envelope.shipment_status) !== "",
    shipmentStatusJsonType: shiprocketWebhookJsonType(envelope.shipment_status),
    hasCurrentStatusId:
      envelope.current_status_id !== undefined && envelope.current_status_id !== null,
    currentStatusIdJsonType: shiprocketWebhookJsonType(envelope.current_status_id),
    hasShipmentStatusId:
      envelope.shipment_status_id !== undefined && envelope.shipment_status_id !== null,
    shipmentStatusIdJsonType: shiprocketWebhookJsonType(envelope.shipment_status_id),
    hasChannel:
      envelope.channel !== undefined &&
      envelope.channel !== null &&
      shiprocketWebhookString(envelope.channel) !== "",
    channelJsonType: shiprocketWebhookJsonType(envelope.channel),
    hasChannelOrderId:
      envelope.channel_order_id !== undefined &&
      envelope.channel_order_id !== null &&
      shiprocketWebhookString(envelope.channel_order_id) !== "",
    channelOrderIdJsonType: shiprocketWebhookJsonType(envelope.channel_order_id),
    hasCourierName:
      envelope.courier_name !== undefined &&
      envelope.courier_name !== null &&
      shiprocketWebhookString(envelope.courier_name) !== "",
    courierNameJsonType: shiprocketWebhookJsonType(envelope.courier_name),
    hasTestBoolean: envelope.test === true,
    hasWebhookTestBoolean: envelope.webhook_test === true,
    hasEventField: envelope.event !== undefined && envelope.event !== null,
    eventFieldJsonType: shiprocketWebhookJsonType(envelope.event),
    hasEventTypeField: envelope.event_type !== undefined && envelope.event_type !== null,
    eventTypeFieldJsonType: shiprocketWebhookJsonType(envelope.event_type),
    scansIsArray,
    scansLength,
    firstScanFieldNames: sortedScanFieldNames(firstScan),
    lastScanFieldNames: sortedScanFieldNames(lastScan),
  };
}

/** Fields present on dashboard Test Webhook per production correlation 3a5702e3 (values omitted). */
export const SHIPROCKET_PRODUCTION_DASHBOARD_TEST_SHAPE = {
  description:
    "Authenticated POST with routing fields; not a doc sample; Delivered status ids 7; one or two dashboard scan rows; real courier label",
  scansLength: 2,
  /** Production Test Webhook may send one or two identical dashboard scan rows (see correlation 3a5702e3). */
  scansLengthMin: 1,
  scansLengthMax: 2,
  deliveredStatusId: 7,
} as const;

export type ShiprocketWebhookEnvelope = {
  awb?: string | number;
  shipment_id?: string | number;
  sr_order_id?: string | number;
  order_id?: string;
  current_status?: string;
  shipment_status?: string;
  current_status_id?: number;
  shipment_status_id?: number;
  current_timestamp?: string;
  scans?: Array<{ activity?: string; date?: string; location?: string; status?: string }>;
  etd?: string;
  channel_order_id?: string;
  channel?: string;
  courier_name?: string;
  test?: boolean;
  webhook_test?: boolean;
  event?: string;
  event_type?: string;
  status?: string;
  [key: string]: unknown;
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Shiprocket API documentation sample webhook identifiers (apidocs.shiprocket.in / Postman).
 * All three must match together — never match on AWB alone.
 */
export const SHIPROCKET_OFFICIAL_DOC_DEMO_IDENTIFIERS = {
  awb: "19041424751540",
  order_id: "1373900_150876814",
  sr_order_id: "348456385",
} as const;

/** Exact documentation sample used in Shiprocket dashboard / API docs connectivity probes. */
export function isShiprocketOfficialDocumentationDemoPayload(
  envelope: ShiprocketWebhookEnvelope,
): boolean {
  const awb = shiprocketWebhookString(envelope.awb);
  const orderId = shiprocketWebhookString(envelope.order_id);
  const srOrderId = envelope.sr_order_id != null ? String(envelope.sr_order_id).trim() : "";
  return (
    awb === SHIPROCKET_OFFICIAL_DOC_DEMO_IDENTIFIERS.awb &&
    orderId === SHIPROCKET_OFFICIAL_DOC_DEMO_IDENTIFIERS.order_id &&
    srOrderId === SHIPROCKET_OFFICIAL_DOC_DEMO_IDENTIFIERS.sr_order_id
  );
}

/** Numeric status ids in live JSON may arrive as strings; coerced before comparison. */
export function shiprocketWebhookStatusIdMatches(value: unknown, expected: number): boolean {
  if (value === expected) return true;
  if (typeof value === "number" && Number.isFinite(value)) return value === expected;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return false;
    const n = Number(trimmed);
    return Number.isFinite(n) && n === expected;
  }
  return false;
}

export type DownloadedSampleMatchDiagnostics = {
  matches: boolean;
  awbOk: boolean;
  orderIdOk: boolean;
  currentStatusOk: boolean;
  shipmentStatusOk: boolean;
  currentStatusIdOk: boolean;
  shipmentStatusIdOk: boolean;
  channelOrderIdOk: boolean;
  channelOk: boolean;
  courierNameOk: boolean;
  scansIsArray: boolean;
  scansLength: number;
};

/** Privacy-safe field-level match flags for dashboard / carrier diagnostics (no field values). */
export function downloadedSampleMatchDiagnostics(
  envelope: ShiprocketWebhookEnvelope,
): DownloadedSampleMatchDiagnostics {
  const awb = shiprocketWebhookString(envelope.awb);
  const orderId = shiprocketWebhookString(envelope.order_id);
  const currentStatus = shiprocketWebhookString(envelope.current_status);
  const shipmentStatus = shiprocketWebhookString(envelope.shipment_status);
  const channelOrderId = shiprocketWebhookString(envelope.channel_order_id);
  const channel = shiprocketWebhookString(envelope.channel);
  const courierName = shiprocketWebhookString(envelope.courier_name);
  const scans = envelope.scans;
  const scansIsArray = Array.isArray(scans);
  const scansLength = scansIsArray ? scans.length : 0;

  const awbOk = awb === SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.awb;
  const orderIdOk = orderId === SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.order_id;
  const currentStatusOk =
    currentStatus === SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.current_status;
  const shipmentStatusOk =
    shipmentStatus === SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.shipment_status;
  const currentStatusIdOk = shiprocketWebhookStatusIdMatches(
    envelope.current_status_id,
    SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.current_status_id,
  );
  const shipmentStatusIdOk = shiprocketWebhookStatusIdMatches(
    envelope.shipment_status_id,
    SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.shipment_status_id,
  );
  const channelOrderIdOk =
    channelOrderId === SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.channel_order_id;
  const channelOk = channel === SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.channel;
  const courierNameOk =
    courierName === SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.courier_name;
  const scansOk = scansIsArray && scansLength > 0;

  const matches =
    awbOk &&
    orderIdOk &&
    currentStatusOk &&
    shipmentStatusOk &&
    currentStatusIdOk &&
    shipmentStatusIdOk &&
    channelOrderIdOk &&
    channelOk &&
    courierNameOk &&
    scansOk;

  return {
    matches,
    awbOk,
    orderIdOk,
    currentStatusOk,
    shipmentStatusOk,
    currentStatusIdOk,
    shipmentStatusIdOk,
    channelOrderIdOk,
    channelOk,
    courierNameOk,
    scansIsArray,
    scansLength,
  };
}

/**
 * Shiprocket dashboard "download sample" webhook (placeholder fields + scan history array).
 * Every identifying field must match — not AWB/status alone. Live dashboard tests may send
 * fewer scan rows than the static API doc export (length is not used for identification).
 */
export const SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS = {
  awb: "59629792084",
  order_id: "13905312",
  current_status: "Delivered",
  current_status_id: 7,
  shipment_status: "Delivered",
  shipment_status_id: 7,
  channel_order_id: "enter your channel order id",
  channel: "enter your channel name",
  courier_name: "enter courier_name",
  scansLength: 11,
} as const;

export function isShiprocketDownloadedDocumentationSamplePayload(
  envelope: ShiprocketWebhookEnvelope,
): boolean {
  return downloadedSampleMatchDiagnostics(envelope).matches;
}

/**
 * Exact Shiprocket dashboard "Test Webhook" live payload (production correlation 3a5702e3).
 * All identifying fields must match together — never match on AWB or order_id alone.
 */
export const SHIPROCKET_PRODUCTION_DASHBOARD_LIVE_TEST_IDENTIFIERS = {
  awb: "81112233445566",
  order_id: "shiprocket-dashboard-live-test",
  sr_order_id: "9022113344",
  courier_name: "Delhivery Surface",
  current_status: "Delivered",
  shipment_status: "Delivered",
  current_timestamp: "23 05 2023 11:43:52",
  etd: "2023-05-25",
} as const;

/** Scan row shape repeated twice in the dashboard live test envelope. */
export const SHIPROCKET_DASHBOARD_LIVE_TEST_SCAN_FINGERPRINT = {
  date: "2023-05-19 11:59:16",
  status: "X-UCI",
  activity: "Manifested - Manifest uploaded",
  location: "Chomu_SamodRd_D (Rajasthan)",
  "sr-status": "5",
  "sr-status-label": "MANIFEST GENERATED",
} as const;

/** First two scan rows from Shiprocket public API documentation (inspection fingerprints only). */
export const SHIPROCKET_APIDOC_WEBHOOK_SAMPLE_SCAN_PAIR = [
  {
    date: "2023-05-19 11:59:16",
    status: "X-UCI",
    activity: "Manifested - Manifest uploaded",
    location: "Chomu_SamodRd_D (Rajasthan)",
    "sr-status": "5",
    "sr-status-label": "MANIFEST GENERATED",
  },
  {
    date: "2023-05-19 15:32:17",
    status: "X-PPOM",
    activity: "In Transit - Shipment picked up",
    location: "Chomu_SamodRd_D (Rajasthan)",
    "sr-status": "42",
    "sr-status-label": "PICKED UP",
  },
] as const;

/** Privacy-safe flags for the 3a5702e3 sentinel matcher only (no field values). */
export type DashboardSentinelMatchDiagnostics = {
  matches: boolean;
  awbOk: boolean;
  orderIdOk: boolean;
  srOrderIdOk: boolean;
  courierNameOk: boolean;
  currentStatusOk: boolean;
  shipmentStatusOk: boolean;
  currentTimestampOk: boolean;
  etdOk: boolean;
  currentStatusIdOk: boolean;
  shipmentStatusIdOk: boolean;
  scansLengthOk: boolean;
  allScansFingerprintOk: boolean;
};

/** Privacy-safe payload inspection for Shiprocket dashboard investigation (does not affect routing). */
export type ShiprocketDashboardPayloadInspectionDiagnostics = {
  scansIsArray: boolean;
  scansLength: number;
  firstScanFieldNames: string;
  lastScanFieldNames: string;
  firstScanMatchesApidocManifestFingerprint: boolean;
  firstScanMatchesApidocPickupFingerprint: boolean;
  lastScanMatchesApidocManifestFingerprint: boolean;
  lastScanMatchesApidocPickupFingerprint: boolean;
  apidocManifestAndPickupPairMatch: boolean;
  channelFieldPresent: boolean;
  channelOrderIdFieldPresent: boolean;
  hasChannelId: boolean;
  channelIdJsonType: string;
  firstScanMatchesSentinelManifestFingerprint: boolean;
  secondScanMatchesSentinelManifestFingerprint: boolean;
  scansFieldNamesEqual: boolean;
  shipmentStatusEqualsDeliveredTitle: boolean;
  shipmentStatusEqualsDeliveredUpper: boolean;
  hasAwb: boolean;
  awbJsonType: string;
  hasOrderId: boolean;
  orderIdJsonType: string;
  hasSrOrderId: boolean;
  srOrderIdJsonType: string;
  hasShipmentId: boolean;
  shipmentIdJsonType: string;
  hasCurrentStatus: boolean;
  currentStatusJsonType: string;
  hasShipmentStatus: boolean;
  shipmentStatusJsonType: string;
  hasCurrentStatusId: boolean;
  currentStatusIdJsonType: string;
  hasShipmentStatusId: boolean;
  shipmentStatusIdJsonType: string;
  hasCourierName: boolean;
  courierNameJsonType: string;
};

function shiprocketWebhookScanRowMatches(
  scan: unknown,
  fingerprint: Record<string, string>,
): boolean {
  if (!scan || typeof scan !== "object" || Array.isArray(scan)) return false;
  const row = scan as Record<string, unknown>;
  for (const key of Object.keys(fingerprint)) {
    if (shiprocketWebhookString(row[key]) !== fingerprint[key]) return false;
  }
  return true;
}

function shiprocketDashboardLiveTestScanMatches(scan: unknown): boolean {
  if (!scan || typeof scan !== "object" || Array.isArray(scan)) return false;
  const row = scan as Record<string, unknown>;
  for (const key of Object.keys(SHIPROCKET_DASHBOARD_LIVE_TEST_SCAN_FINGERPRINT) as Array<
    keyof typeof SHIPROCKET_DASHBOARD_LIVE_TEST_SCAN_FINGERPRINT
  >) {
    if (shiprocketWebhookString(row[key]) !== SHIPROCKET_DASHBOARD_LIVE_TEST_SCAN_FINGERPRINT[key]) {
      return false;
    }
  }
  return true;
}

export function scanRowMatchesApidocManifestFingerprint(scan: unknown): boolean {
  return shiprocketWebhookScanRowMatches(
    scan,
    SHIPROCKET_APIDOC_WEBHOOK_SAMPLE_SCAN_PAIR[0] as unknown as Record<string, string>,
  );
}

export function scanRowMatchesApidocPickupFingerprint(scan: unknown): boolean {
  return shiprocketWebhookScanRowMatches(
    scan,
    SHIPROCKET_APIDOC_WEBHOOK_SAMPLE_SCAN_PAIR[1] as unknown as Record<string, string>,
  );
}

export function scanRowMatchesSentinelManifestFingerprint(scan: unknown): boolean {
  return shiprocketDashboardLiveTestScanMatches(scan);
}

export function dashboardSentinelMatchDiagnostics(
  envelope: ShiprocketWebhookEnvelope,
): DashboardSentinelMatchDiagnostics {
  const ids = SHIPROCKET_PRODUCTION_DASHBOARD_LIVE_TEST_IDENTIFIERS;
  const awb = shiprocketWebhookString(envelope.awb);
  const orderId = shiprocketWebhookString(envelope.order_id);
  const srOrderId = envelope.sr_order_id != null ? String(envelope.sr_order_id).trim() : "";
  const scans = envelope.scans;
  const scansLength = Array.isArray(scans) ? scans.length : 0;
  const { scansLengthMin, scansLengthMax } = SHIPROCKET_PRODUCTION_DASHBOARD_TEST_SHAPE;

  const awbOk = awb === ids.awb;
  const orderIdOk = orderId === ids.order_id;
  const srOrderIdOk = srOrderId === ids.sr_order_id;
  const courierNameOk = shiprocketWebhookString(envelope.courier_name) === ids.courier_name;
  const currentStatusOk = shiprocketWebhookString(envelope.current_status) === ids.current_status;
  const shipmentStatusOk = shiprocketWebhookString(envelope.shipment_status) === ids.shipment_status;
  const currentTimestampOk = shiprocketWebhookString(envelope.current_timestamp) === ids.current_timestamp;
  const etdOk = shiprocketWebhookString(envelope.etd) === ids.etd;
  const currentStatusIdOk = shiprocketWebhookStatusIdMatches(
    envelope.current_status_id,
    SHIPROCKET_PRODUCTION_DASHBOARD_TEST_SHAPE.deliveredStatusId,
  );
  const shipmentStatusIdOk = shiprocketWebhookStatusIdMatches(
    envelope.shipment_status_id,
    SHIPROCKET_PRODUCTION_DASHBOARD_TEST_SHAPE.deliveredStatusId,
  );
  const scansLengthOk = scansLength >= scansLengthMin && scansLength <= scansLengthMax;
  const allScansFingerprintOk =
    scansLengthOk && Array.isArray(scans) && scans.every(shiprocketDashboardLiveTestScanMatches);

  const matches =
    awbOk &&
    orderIdOk &&
    srOrderIdOk &&
    courierNameOk &&
    currentStatusOk &&
    shipmentStatusOk &&
    currentTimestampOk &&
    etdOk &&
    currentStatusIdOk &&
    shipmentStatusIdOk &&
    allScansFingerprintOk;

  return {
    matches,
    awbOk,
    orderIdOk,
    srOrderIdOk,
    courierNameOk,
    currentStatusOk,
    shipmentStatusOk,
    currentTimestampOk,
    etdOk,
    currentStatusIdOk,
    shipmentStatusIdOk,
    scansLengthOk,
    allScansFingerprintOk,
  };
}

/** @deprecated Use dashboardSentinelMatchDiagnostics */
export const dashboardLiveTestMatchDiagnostics = dashboardSentinelMatchDiagnostics;

export function shiprocketDashboardPayloadInspectionDiagnostics(
  envelope: ShiprocketWebhookEnvelope,
): ShiprocketDashboardPayloadInspectionDiagnostics {
  const shape = shiprocketWebhookEnvelopeStructureDiagnostics(envelope);
  const scans = envelope.scans;
  const scansIsArray = Array.isArray(scans);
  const scansLength = scansIsArray ? scans.length : 0;
  const firstScan = scansIsArray && scansLength > 0 ? scans[0] : undefined;
  const lastScan = scansIsArray && scansLength > 0 ? scans[scansLength - 1] : undefined;

  const apidocManifestAndPickupPairMatch =
    scansLength >= 2 &&
    scanRowMatchesApidocManifestFingerprint(scans[0]) &&
    scanRowMatchesApidocPickupFingerprint(scans[1]);

  const firstScanFieldNames = shape.firstScanFieldNames;
  const lastScanFieldNames = shape.lastScanFieldNames;
  const shipmentStatus = shiprocketWebhookString(envelope.shipment_status);
  const secondScan = scansLength >= 2 && scansIsArray ? scans[1] : undefined;

  return {
    scansIsArray,
    scansLength,
    firstScanFieldNames,
    lastScanFieldNames,
    firstScanMatchesApidocManifestFingerprint: scanRowMatchesApidocManifestFingerprint(firstScan),
    firstScanMatchesApidocPickupFingerprint: scanRowMatchesApidocPickupFingerprint(firstScan),
    lastScanMatchesApidocManifestFingerprint: scanRowMatchesApidocManifestFingerprint(lastScan),
    lastScanMatchesApidocPickupFingerprint: scanRowMatchesApidocPickupFingerprint(lastScan),
    apidocManifestAndPickupPairMatch,
    channelFieldPresent: shape.hasChannel,
    channelOrderIdFieldPresent: shape.hasChannelOrderId,
    hasChannelId: envelope.channel_id !== undefined && envelope.channel_id !== null,
    channelIdJsonType: shiprocketWebhookJsonType(envelope.channel_id),
    firstScanMatchesSentinelManifestFingerprint:
      scanRowMatchesSentinelManifestFingerprint(firstScan),
    secondScanMatchesSentinelManifestFingerprint:
      scanRowMatchesSentinelManifestFingerprint(secondScan),
    scansFieldNamesEqual:
      scansLength > 0 &&
      firstScanFieldNames !== "" &&
      firstScanFieldNames === lastScanFieldNames,
    shipmentStatusEqualsDeliveredTitle: shipmentStatus === "Delivered",
    shipmentStatusEqualsDeliveredUpper: shipmentStatus === "DELIVERED",
    hasAwb: shape.hasAwb,
    awbJsonType: shape.awbJsonType,
    hasOrderId: shape.hasOrderId,
    orderIdJsonType: shape.orderIdJsonType,
    hasSrOrderId: shape.hasSrOrderId,
    srOrderIdJsonType: shape.srOrderIdJsonType,
    hasShipmentId: shape.hasShipmentId,
    shipmentIdJsonType: shape.shipmentIdJsonType,
    hasCurrentStatus: shape.hasCurrentStatus,
    currentStatusJsonType: shape.currentStatusJsonType,
    hasShipmentStatus: shape.hasShipmentStatus,
    shipmentStatusJsonType: shape.shipmentStatusJsonType,
    hasCurrentStatusId: shape.hasCurrentStatusId,
    currentStatusIdJsonType: shape.currentStatusIdJsonType,
    hasShipmentStatusId: shape.hasShipmentStatusId,
    shipmentStatusIdJsonType: shape.shipmentStatusIdJsonType,
    hasCourierName: shape.hasCourierName,
    courierNameJsonType: shape.courierNameJsonType,
  };
}

export function isShiprocketDashboardLiveTestPayload(
  envelope: ShiprocketWebhookEnvelope,
): boolean {
  const ids = SHIPROCKET_PRODUCTION_DASHBOARD_LIVE_TEST_IDENTIFIERS;
  const awb = shiprocketWebhookString(envelope.awb);
  const orderId = shiprocketWebhookString(envelope.order_id);
  const srOrderId = envelope.sr_order_id != null ? String(envelope.sr_order_id).trim() : "";
  const courierName = shiprocketWebhookString(envelope.courier_name);
  const currentStatus = shiprocketWebhookString(envelope.current_status);
  const shipmentStatus = shiprocketWebhookString(envelope.shipment_status);
  const currentTimestamp = shiprocketWebhookString(envelope.current_timestamp);
  const etd = shiprocketWebhookString(envelope.etd);

  if (awb !== ids.awb) return false;
  if (orderId !== ids.order_id) return false;
  if (srOrderId !== ids.sr_order_id) return false;
  if (courierName !== ids.courier_name) return false;
  if (currentStatus !== ids.current_status) return false;
  if (shipmentStatus !== ids.shipment_status) return false;
  if (currentTimestamp !== ids.current_timestamp) return false;
  if (etd !== ids.etd) return false;
  if (
    !shiprocketWebhookStatusIdMatches(
      envelope.current_status_id,
      SHIPROCKET_PRODUCTION_DASHBOARD_TEST_SHAPE.deliveredStatusId,
    )
  ) {
    return false;
  }
  if (
    !shiprocketWebhookStatusIdMatches(
      envelope.shipment_status_id,
      SHIPROCKET_PRODUCTION_DASHBOARD_TEST_SHAPE.deliveredStatusId,
    )
  ) {
    return false;
  }

  const scans = envelope.scans;
  const { scansLengthMin, scansLengthMax } = SHIPROCKET_PRODUCTION_DASHBOARD_TEST_SHAPE;
  if (
    !Array.isArray(scans) ||
    scans.length < scansLengthMin ||
    scans.length > scansLengthMax
  ) {
    return false;
  }
  return scans.every(shiprocketDashboardLiveTestScanMatches);
}

function isShiprocketApidocWebhookSampleScanPrefix(
  envelope: ShiprocketWebhookEnvelope,
  scanCount: 1 | 2,
): boolean {
  const scans = envelope.scans;
  if (!Array.isArray(scans) || scans.length !== scanCount) return false;
  const fingerprints = SHIPROCKET_APIDOC_WEBHOOK_SAMPLE_SCAN_PAIR.slice(0, scanCount);
  return fingerprints.every((fingerprint, index) =>
    shiprocketWebhookScanRowMatches(scans[index], fingerprint),
  );
}

export function isShiprocketApidocWebhookSampleScanPair(
  envelope: ShiprocketWebhookEnvelope,
): boolean {
  return isShiprocketApidocWebhookSampleScanPrefix(envelope, 2);
}

/** Canonical dashboard live-test body for diagnostics and regression tests (3a5702e3 sentinel). */
export function buildShiprocketDashboardLiveTestEnvelope(): ShiprocketWebhookEnvelope {
  const ids = SHIPROCKET_PRODUCTION_DASHBOARD_LIVE_TEST_IDENTIFIERS;
  const scan = { ...SHIPROCKET_DASHBOARD_LIVE_TEST_SCAN_FINGERPRINT };
  return {
    awb: ids.awb,
    order_id: ids.order_id,
    sr_order_id: Number(ids.sr_order_id),
    courier_name: ids.courier_name,
    current_status: ids.current_status,
    current_status_id: SHIPROCKET_PRODUCTION_DASHBOARD_TEST_SHAPE.deliveredStatusId,
    shipment_status: ids.shipment_status,
    shipment_status_id: SHIPROCKET_PRODUCTION_DASHBOARD_TEST_SHAPE.deliveredStatusId,
    current_timestamp: ids.current_timestamp,
    etd: ids.etd,
    scans: Array.from({ length: SHIPROCKET_PRODUCTION_DASHBOARD_TEST_SHAPE.scansLength }, () => ({
      ...scan,
    })),
  };
}

/**
 * Illustrative envelope for dashboard **inspection** tests only (not a connectivity probe).
 * Mirrors Hostinger payload_shape field presence; values are synthetic.
 */
export function buildShiprocketHostingerDashboardInspectionFixture(): ShiprocketWebhookEnvelope {
  return {
    awb: "78223344556688",
    order_id: "merchant-order-ref-001",
    sr_order_id: 9022110099,
    shipment_id: 9088776655,
    courier_name: "Delhivery Surface",
    current_status: "Delivered",
    current_status_id: 7,
    shipment_status: "DELIVERED",
    shipment_status_id: 7,
    current_timestamp: "23 05 2023 11:43:52",
    awb_assigned_date: "2023-05-19 11:59:16",
    pickup_scheduled_date: "2023-05-19 11:59:17",
    etd: "2023-05-23 15:40:19",
    is_return: 0,
    pod_status: "OTP Based Delivery",
    pod: "Not Available",
    qc_image: "",
    qc_failure_reason: "",
    channel_id: 3422553,
    scans: SHIPROCKET_APIDOC_WEBHOOK_SAMPLE_SCAN_PAIR.map((row) => ({ ...row })),
  };
}

/** Authenticated connectivity probes that must not touch the database. */
export function isShiprocketConnectivityProbe(envelope: ShiprocketWebhookEnvelope): boolean {
  // Evaluate strict doc samples before generic test routing (numeric awb must not throw in routing helpers).
  return (
    isShiprocketDownloadedDocumentationSamplePayload(envelope) ||
    isShiprocketOfficialDocumentationDemoPayload(envelope) ||
    isShiprocketDashboardLiveTestPayload(envelope) ||
    isShiprocketWebhookTestPayload(envelope)
  );
}

/** Dashboard / connectivity test bodies without shipment routing fields. */
export function isShiprocketWebhookTestPayload(envelope: ShiprocketWebhookEnvelope): boolean {
  if (envelope.test === true) return true;
  if (envelope.webhook_test === true) return true;
  if (envelope.event === "test" || envelope.event_type === "test") return true;

  const routing = shipmentRoutingFields(envelope);
  if (routing.length > 0) return false;

  const keys = Object.keys(envelope).filter((k) => envelope[k] !== undefined && envelope[k] !== null);
  if (keys.length === 0) return true;
  if (keys.length <= 2 && keys.every((k) => k === "test" || k === "webhook_test")) return true;

  return false;
}

export function shipmentRoutingFields(envelope: ShiprocketWebhookEnvelope): string[] {
  const fields: string[] = [];
  if (shiprocketWebhookString(envelope.awb)) fields.push("awb");
  if (shiprocketWebhookString(envelope.order_id)) fields.push("order_id");
  if (shiprocketWebhookString(envelope.channel_order_id)) fields.push("channel_order_id");
  if (envelope.sr_order_id != null && String(envelope.sr_order_id).trim()) fields.push("sr_order_id");
  if (envelope.shipment_id != null && String(envelope.shipment_id).trim()) fields.push("shipment_id");
  return fields;
}

export type ShipmentLookup =
  | { kind: "awb"; value: string }
  | { kind: "provider_order_id"; value: string }
  | { kind: "provider_shipment_id"; value: string }
  | { kind: "gstore_order_id"; value: string };

export function resolveShipmentLookup(envelope: ShiprocketWebhookEnvelope): ShipmentLookup | null {
  const awb = shiprocketWebhookString(envelope.awb);
  if (awb) return { kind: "awb", value: awb };

  const srOrder = envelope.sr_order_id != null ? String(envelope.sr_order_id).trim() : "";
  const shipmentId = envelope.shipment_id != null ? String(envelope.shipment_id).trim() : "";
  if (srOrder) return { kind: "provider_shipment_id", value: srOrder };
  if (shipmentId) return { kind: "provider_shipment_id", value: shipmentId };

  const channel = shiprocketWebhookString(envelope.channel_order_id);
  const order = shiprocketWebhookString(envelope.order_id);
  if (channel && UUID_RE.test(channel)) return { kind: "gstore_order_id", value: channel };
  if (order && UUID_RE.test(order)) return { kind: "gstore_order_id", value: order };

  const providerOrder = channel || order;
  if (providerOrder) return { kind: "provider_order_id", value: providerOrder };

  return null;
}

export function primaryTrackingStatus(envelope: ShiprocketWebhookEnvelope): string | undefined {
  return (
    envelope.current_status ??
    envelope.shipment_status ??
    (typeof envelope.status === "string" ? envelope.status : undefined)
  );
}