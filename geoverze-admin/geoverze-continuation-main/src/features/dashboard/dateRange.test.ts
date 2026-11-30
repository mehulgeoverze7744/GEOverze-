import { describe, expect, it } from "vitest";

import { resolveDateRange, toRpcRange } from "./dateRange";

describe("resolveDateRange", () => {
  const now = new Date("2026-11-30T12:00:00.000Z");

  it("uses the current UTC day for today", () => {
    const range = resolveDateRange("today", now);
    expect(range.from.toISOString()).toBe("2026-11-30T00:00:00.000Z");
    expect(range.to.toISOString()).toBe(now.toISOString());
  });

  it("uses a rolling 7-day window", () => {
    const range = resolveDateRange("7d", now);
    expect(range.from.toISOString()).toBe("2026-11-23T12:00:00.000Z");
    expect(range.to.toISOString()).toBe(now.toISOString());
  });

  it("uses a rolling 30-day window by default", () => {
    const range = resolveDateRange("30d", now);
    expect(range.from.toISOString()).toBe("2026-10-31T12:00:00.000Z");
  });

  it("uses an inclusive custom calendar range with exclusive end", () => {
    const range = resolveDateRange("custom", now, "2026-11-01", "2026-11-07");
    expect(range.from.toISOString()).toBe("2026-11-01T00:00:00.000Z");
    expect(range.to.toISOString()).toBe("2026-11-08T00:00:00.000Z");
  });

  it("serializes ISO bounds for RPCs", () => {
    const range = resolveDateRange("today", now);
    expect(toRpcRange(range)).toEqual({
      _from: "2026-11-30T00:00:00.000Z",
      _to: "2026-11-30T12:00:00.000Z",
    });
  });
});
