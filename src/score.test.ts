import { test } from "node:test";
import assert from "node:assert/strict";
import { score } from "./score.js";

test("sorts flags into correct, false and missed", () => {
  const result = score(
    ["price_mismatch:A4", "wrong_total"],
    ["price_mismatch:A4", "vendor_mismatch"],
  );
  assert.deepEqual(result, {
    correct: ["price_mismatch:A4"],
    falseFlags: ["vendor_mismatch"],
    missed: ["wrong_total"],
  });
});

test("a repeated flag is only counted correct once", () => {
  const result = score(["wrong_total"], ["wrong_total", "wrong_total"]);
  assert.deepEqual(result.falseFlags, ["wrong_total"]);
});
