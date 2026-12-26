import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  emojiLifelineErrorMessage,
  parseActivateEmojiLifelineResult,
  parseLifelineChoices,
} from "./activateEmojiLifelineParse.ts";

describe("parseLifelineChoices", () => {
  it("returns four id/label options", () => {
    const options = parseLifelineChoices([
      { id: "a", label: "Ottawa" },
      { id: "b", label: "Toronto" },
      { id: "c", label: "Calgary" },
      { id: "d", label: "Victoria" },
    ]);
    assert.equal(options?.length, 4);
    assert.equal(options?.[0]?.id, "a");
  });

  it("rejects fewer than two valid choices", () => {
    assert.equal(parseLifelineChoices([{ id: "a", label: "Ottawa" }]), null);
    assert.equal(parseLifelineChoices("nope"), null);
  });

  it("honours a higher minCount for lifeline reveals", () => {
    const three = [
      { id: "a", label: "Ottawa" },
      { id: "b", label: "Toronto" },
      { id: "c", label: "Calgary" },
    ];
    assert.equal(parseLifelineChoices(three, { minCount: 4 }), null);
    assert.equal(parseLifelineChoices(three, { minCount: 3 })?.length, 3);
  });
});

describe("parseActivateEmojiLifelineResult", () => {
  it("parses a successful activation payload", () => {
    const result = parseActivateEmojiLifelineResult({
      activated: true,
      already_activated: false,
      new_balance: 11,
      credits_spent: 1,
      options: [
        { id: "a", label: "Ottawa" },
        { id: "b", label: "Toronto" },
        { id: "c", label: "Calgary" },
        { id: "d", label: "Victoria" },
      ],
    });
    assert.equal(result.activated, true);
    assert.equal(result.new_balance, 11);
    assert.equal(result.credits_spent, 1);
    assert.equal(result.options?.length, 4);
  });

  it("does not treat failed payloads as success", () => {
    const result = parseActivateEmojiLifelineResult({
      activated: false,
      insufficient_credits: true,
      new_balance: 0,
      credits_spent: 0,
      options: [],
    });
    assert.equal(result.activated, false);
    assert.equal(result.insufficient_credits, true);
    assert.equal(result.options, null);
  });
});

describe("emojiLifelineErrorMessage", () => {
  it("maps the schema-cache miss to a useful message", () => {
    assert.match(
      emojiLifelineErrorMessage({
        code: "PGRST202",
        message:
          "Could not find the function public.activate_emoji_quiz_lifeline(p_attempt_id, p_question_id, p_quiz_id) in the schema cache",
      }),
      /temporarily unavailable/i,
    );
  });

  it("maps guided-question rejections", () => {
    assert.match(
      emojiLifelineErrorMessage({ message: "Lifeline is not available during guided questions" }),
      /already included/i,
    );
  });

  it("maps insufficient credit exceptions", () => {
    assert.match(
      emojiLifelineErrorMessage({ message: "insufficient credit balance: available 0, requested 1" }),
      /enough credits/i,
    );
  });
});
