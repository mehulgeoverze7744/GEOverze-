import assert from "node:assert/strict";
import test from "node:test";

import { scrollListToBottom } from "./chatScrollUtils.ts";

test("scrollListToBottom sets scrollTop to scrollHeight", () => {
  const el = {
    scrollHeight: 500,
    scrollTop: 0,
    scrollTo: (opts: { top: number }) => {
      el.scrollTop = opts.top;
    },
  } as unknown as HTMLElement;

  scrollListToBottom(el);
  assert.equal(el.scrollTop, 500);
});
