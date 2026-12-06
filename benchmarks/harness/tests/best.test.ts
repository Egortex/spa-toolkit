import { test } from "node:test";
import assert from "node:assert/strict";
import { bestValue } from "../src/best";

test("finds the lowest displayed number and ignores unavailable results", () => {
	assert.equal(bestValue([undefined, 4.04, 4.03, 7]), 4);
	assert.equal(bestValue([undefined, Number.NaN, Number.POSITIVE_INFINITY]), undefined);
	assert.equal(bestValue([0, 2]), 0);
});
