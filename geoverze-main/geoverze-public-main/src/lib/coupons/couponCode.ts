import type { GvrzeCouponOwner } from "./couponTypes.ts";

/** Trim, strip interior spaces, and uppercase. No prefix is added or required. */
export function normalizeCouponCode(raw: string): string {
  return raw.trim().replace(/\s+/g, "").toUpperCase();
}

export type ParsedCouponMatch = {
  owner: GvrzeCouponOwner;
  percent: number;
  code: string;
};

/**
 * Match USERNAME + trailing percentage against registered accounts.
 *
 * Longest username prefix wins so MEHUL720 with registered MEHUL7 becomes
 * username MEHUL7 and 20%, not MEHUL + 720.
 */
export function matchCouponToOwners(
  rawCode: string,
  owners: readonly GvrzeCouponOwner[],
): ParsedCouponMatch | { error: string } {
  const code = normalizeCouponCode(rawCode);
  if (!code) return { error: "Enter a coupon code." };
  if (!/^[A-Z0-9_]+$/.test(code)) {
    return { error: "Coupon codes may only contain letters, numbers and underscores." };
  }

  const matches: Array<ParsedCouponMatch & { usernameLen: number }> = [];
  for (const owner of owners) {
    const username = owner.username.trim();
    if (!username || !owner.userId) continue;
    const prefix = username.toUpperCase();
    if (code.length <= prefix.length) continue;
    if (!code.startsWith(prefix)) continue;
    const rest = code.slice(prefix.length);
    if (!/^\d{1,3}$/.test(rest)) continue;
    const percent = Number(rest);
    if (!Number.isInteger(percent) || percent <= 0) continue;
    matches.push({
      owner: { userId: owner.userId, username },
      percent,
      code,
      usernameLen: prefix.length,
    });
  }

  if (matches.length === 0) {
    return { error: "This coupon does not match a registered GVRZE username." };
  }

  matches.sort((a, b) => b.usernameLen - a.usernameLen);
  const bestLen = matches[0]?.usernameLen ?? 0;
  const tied = matches.filter((row) => row.usernameLen === bestLen);
  if (tied.length > 1) {
    return { error: "This coupon is ambiguous. Contact support." };
  }

  const best = tied[0];
  if (!best) return { error: "This coupon does not match a registered GVRZE username." };
  return { owner: best.owner, percent: best.percent, code: best.code };
}

export function parsePersonalCoupon(
  rawCode: string,
  username: string,
  userId: string,
): ParsedCouponMatch | { error: string } {
  return matchCouponToOwners(rawCode, [{ userId, username }]);
}
