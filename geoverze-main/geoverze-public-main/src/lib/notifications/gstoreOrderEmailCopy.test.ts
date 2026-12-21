import assert from "node:assert/strict";
import test from "node:test";

import { gstoreInvoiceTextHasGst } from "../../features/store/lib/gstoreInvoice.ts";
import { gstoreOrderEmailAmountLines } from "./gstoreOrderEmailCopy.ts";

test("order confirmation email omits GST while GST_ENABLED is false", () => {
  const copy = gstoreOrderEmailAmountLines({
    subtotal_minor: 15_000,
    shipping_minor: 4_900,
    tax_minor: 2_288,
    discount_minor: 0,
    total_minor: 19_900,
  });
  const text = copy.text.join("\n");
  const html = copy.html.join("\n");
  assert.equal(gstoreInvoiceTextHasGst(text), false);
  assert.equal(gstoreInvoiceTextHasGst(html), false);
  assert.match(text, /Total paid:/);
  assert.match(text, /Shipping:/);
});
