import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const migrationPath = join(
  process.cwd(),
  "supabase/migrations/20261220140000_admin_gstore_fulfillment_slug_resolve.sql",
);

describe("Phase 4D migration SQL contract", () => {
  const sql = readFileSync(migrationPath, "utf8");

  it("maps only ORBIT legacy slug to canonical fulfilment slug", () => {
    expect(sql).toContain("WHEN p_line_slug = 'new-age-tshirt' THEN 'orbit-tshirt'");
    expect(sql).not.toMatch(/UPDATE\s+public\.gstore_order_items/i);
  });

  it("preserves require_admin() in admin RPC bodies", () => {
    expect((sql.match(/PERFORM public\.require_admin\(\)/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });

  it("revokes PUBLIC execute on resolver helper", () => {
    expect(sql).toContain(
      "REVOKE ALL ON FUNCTION public.gstore_resolve_fulfillment_slug(text) FROM PUBLIC",
    );
  });

  it("preserves production notification and email-status SQL (membership transactional emails)", () => {
    expect(sql).toContain("n.source_id = o.id::text");
    expect(sql).toContain("n.source_id = p_order_id::text");
    expect(sql).toContain("n.source_id = v_shipment_id::text");
    expect(sql).toContain("OR n.source_id LIKE v_shipment_id::text || ':%'");
  });

  it("uses resolver only for fulfilment lookups", () => {
    expect(sql).toContain(
      "ON f.product_slug = public.gstore_resolve_fulfillment_slug(i.product_slug)",
    );
    expect(sql).toContain(
      "SELECT DISTINCT public.gstore_resolve_fulfillment_slug(i.product_slug)",
    );
  });
});