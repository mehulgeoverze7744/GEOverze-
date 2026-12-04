import { timingSafeEqual } from "node:crypto";

export function guestTokensEqual(expected: string, provided: string): boolean {
  const left = Buffer.from(expected.trim());
  const right = Buffer.from(provided.trim());
  if (left.length === 0 || left.length !== right.length) return false;
  try {
    return timingSafeEqual(left, right);
  } catch {
    return false;
  }
}