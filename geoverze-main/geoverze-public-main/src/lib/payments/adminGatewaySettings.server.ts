import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import { getPaymentEnvironment } from "./gatewayRuntime";
import { getCashfreeDiagnostics, isCashfreeServerConfigured } from "./cashfreeEnv";
import { getRazorpayDiagnostics, isRazorpayServerConfigured } from "./razorpayServer";
import { getPaymentOrchestrator } from "./PaymentOrchestrator";

function makeServiceClient() {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !serviceRole) throw new Error("Supabase service role not configured.");
  return createClient(url, serviceRole, { auth: { persistSession: false } });
}

async function assertAdmin(accessToken: string) {
  const url = process.env["VITE_SUPABASE_URL"] ?? "";
  const anonKey = process.env["VITE_SUPABASE_ANON_KEY"] ?? "";
  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  const { data: { user }, error } = await userClient.auth.getUser();
  if (error || !user) throw new Error("Not authenticated.");
  const adminEmails = (process.env["GSTORE_ADMIN_EMAILS"] ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!adminEmails.includes(user.email?.toLowerCase() ?? "")) {
    throw new Error("Admin access required.");
  }
  return user;
}

export const getAdminGatewaySettingsFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) => z.object({ access_token: z.string().min(10) }).parse(raw))
  .handler(async ({ data }) => {
    await assertAdmin(data.access_token);
    const svc = makeServiceClient();
    const { data: settings } = await svc.from("payment_gateway_settings").select("*").eq("id", "default").maybeSingle();
    const cashfree = getCashfreeDiagnostics();
    const razorpay = getRazorpayDiagnostics();
    return {
      settings: settings ?? {
        primary_gateway: "cashfree",
        secondary_gateway: "razorpay",
        cashfree_enabled: true,
        razorpay_enabled: true,
        payment_environment: getPaymentEnvironment(),
      },
      environment: getPaymentEnvironment(),
      liveBlocked: true,
      cashfree: {
        configured: cashfree.configured,
        maskedAppId: cashfree.appIdFingerprint,
        environment: cashfree.environment,
        apiVersion: cashfree.apiVersion,
        webhookPath: "/api/webhooks/cashfree",
      },
      razorpay: {
        configured: razorpay.keyIdPresent && razorpay.keySecretPresent,
        maskedKeyId: razorpay.razorpayKeyId ? razorpay.keyIdFingerprint : "",
        mode: razorpay.mode,
        webhookPath: "/api/webhooks/razorpay",
      },
      gateways: getPaymentOrchestrator().listGatewayAvailability({
        cashfreeConfigured: isCashfreeServerConfigured(),
        razorpayConfigured: isRazorpayServerConfigured(),
      }),
    };
  });

export const updateAdminGatewaySettingsFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) =>
    z.object({
      access_token: z.string().min(10),
      primary_gateway: z.enum(["cashfree", "razorpay"]),
      cashfree_enabled: z.boolean(),
      razorpay_enabled: z.boolean(),
    }).parse(raw),
  )
  .handler(async ({ data }) => {
    const user = await assertAdmin(data.access_token);
    if (data.primary_gateway === "cashfree" && !data.cashfree_enabled) {
      throw new Error("Cannot set Cashfree as primary while it is disabled.");
    }
    if (data.primary_gateway === "razorpay" && !data.razorpay_enabled) {
      throw new Error("Cannot set Razorpay as primary while it is disabled.");
    }
    if (data.primary_gateway === "cashfree" && !isCashfreeServerConfigured()) {
      throw new Error("Cannot select Cashfree until sandbox credentials are configured.");
    }
    if (data.primary_gateway === "razorpay" && !isRazorpayServerConfigured()) {
      throw new Error("Cannot select Razorpay until credentials are configured.");
    }
    const svc = makeServiceClient();
    const { error } = await svc.from("payment_gateway_settings").upsert({
      id: "default",
      primary_gateway: data.primary_gateway,
      secondary_gateway: data.primary_gateway === "cashfree" ? "razorpay" : "cashfree",
      cashfree_enabled: data.cashfree_enabled,
      razorpay_enabled: data.razorpay_enabled,
      payment_environment: "sandbox",
      updated_at: new Date().toISOString(),
      updated_by: user.email,
    });
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const getAdminPaymentHistoryFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) =>
    z.object({
      access_token: z.string().min(10),
      provider: z.enum(["cashfree", "razorpay", "all"]).optional().default("all"),
      status: z.string().optional(),
      limit: z.number().int().min(1).max(200).optional().default(50),
    }).parse(raw),
  )
  .handler(async ({ data }) => {
    await assertAdmin(data.access_token);
    const svc = makeServiceClient();
    let membershipQuery = svc
      .from("billing_payments")
      .select("id, provider, status, charge_amount_minor, charge_currency, provider_payment_id, provider_subscription_id, created_at, paid_at, failure_reason")
      .order("created_at", { ascending: false })
      .limit(data.limit);
    let gstoreQuery = svc
      .from("gstore_payments")
      .select("id, provider, status, amount_minor, currency, provider_order_id, provider_payment_id, created_at, verified_at, failure_reason")
      .order("created_at", { ascending: false })
      .limit(data.limit);
    if (data.provider && data.provider !== "all") {
      membershipQuery = membershipQuery.eq("provider", data.provider);
      gstoreQuery = gstoreQuery.eq("provider", data.provider);
    }
    if (data.status) {
      membershipQuery = membershipQuery.eq("status", data.status);
      gstoreQuery = gstoreQuery.eq("status", data.status);
    }
    const [membership, gstore] = await Promise.all([membershipQuery, gstoreQuery]);
    return {
      membership: membership.data ?? [],
      gstore: gstore.data ?? [],
    };
  });
