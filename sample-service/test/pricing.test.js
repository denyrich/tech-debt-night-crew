import assert from "node:assert/strict";
import test from "node:test";
import { isFree, totalWithTax } from "../src/pricing.js";

test("totalWithTax adds 10 percent", () => {
  assert.equal(totalWithTax(100, "EUR"), 110);
});

test("isFree detects zero", () => {
  assert.equal(isFree(0), true);
  assert.equal(isFree(5), false);
});
