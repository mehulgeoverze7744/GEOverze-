import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { retryMembershipEmailById } from "@/lib/notifications/membershipEmails.server";
import { assertAdminFromAccessToken } from "@/lib/admin/assertAdminAccess.server";

const RetrySchema = z.object({
  access_token: z.string().min(10),
  notice_id: z.string().uuid(),
});

export const retryMembershipEmailFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) => RetrySchema.parse(raw))
  .handler(async ({ data }): Promise<{ ok: boolean; result: string }> => {
    await assertAdminFromAccessToken(data.access_token);
    const result = await retryMembershipEmailById(data.notice_id);
    return { ok: result === "retried" || result === "sent", result };
  });
