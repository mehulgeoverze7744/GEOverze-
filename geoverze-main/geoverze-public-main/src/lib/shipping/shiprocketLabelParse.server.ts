/**
 * POST /courier/generate/label response (Shiprocket v1 external API).
 * Synchronous: label_url is returned on success when label_created is 1.
 */

import { extractShiprocketLabelUrl } from "./shiprocketLabelExtract.server.ts";

export type ParsedGenerateLabelResponse =
  | {
      outcome: "created";
      labelUrl: string;
      message: string;
      labelCreated: number | boolean;
      notCreated: unknown[];
    }
  | {
      outcome: "failed";
      labelUrl: null;
      message: string;
      labelCreated: number | boolean;
      notCreated: unknown[];
    };

function readLabelCreated(row: Record<string, unknown>): number | boolean | null {
  const v = row["label_created"];
  if (typeof v === "boolean") return v;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function readMessage(row: Record<string, unknown>): string {
  const response = row["response"];
  if (typeof response === "string" && response.trim()) return response.trim();
  if (response && typeof response === "object" && !Array.isArray(response)) {
    const data = (response as Record<string, unknown>)["data"];
    if (typeof data === "string" && data.trim()) return data.trim();
  }
  return "";
}

export function parseShiprocketGenerateLabelResponse(raw: unknown): ParsedGenerateLabelResponse {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      outcome: "failed",
      labelUrl: null,
      message: "Invalid label API response",
      labelCreated: 0,
      notCreated: [],
    };
  }

  const row = raw as Record<string, unknown>;
  const labelCreated = readLabelCreated(row);
  const notCreated = Array.isArray(row["not_created"]) ? row["not_created"] : [];
  const message =
    readMessage(row) ||
    (notCreated.length ? "Label was not created for this shipment." : "Label API returned no message.");

  const labelUrl = extractShiprocketLabelUrl(raw);
  const createdFlag =
    labelCreated === true ||
    labelCreated === 1 ||
    (typeof labelCreated === "number" && labelCreated > 0);

  if (createdFlag && labelUrl) {
    return {
      outcome: "created",
      labelUrl,
      message: message || "Label created.",
      labelCreated: labelCreated ?? 1,
      notCreated,
    };
  }

  if (createdFlag && !labelUrl) {
    return {
      outcome: "failed",
      labelUrl: null,
      message: message || "Label marked created but no label_url in response.",
      labelCreated: labelCreated ?? 1,
      notCreated,
    };
  }

  return {
    outcome: "failed",
    labelUrl: null,
    message,
    labelCreated: labelCreated ?? 0,
    notCreated,
  };
}