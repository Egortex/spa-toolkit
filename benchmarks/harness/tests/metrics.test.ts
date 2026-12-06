import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { measureAction, measureRepeated, median } from "../src/metrics";

test("warm-up is excluded from returned samples and median", async () => {
	const values = [1000, 10, 20, 30];
	const result = await measureRepeated(3, async () => values.shift()!);
	assert.deepEqual(result.samples, [10, 20, 30]);
	assert.equal(result.medianMs, 20);
	assert.equal(median([8, 2]), 5);
	assert.throws(() => median([]));
});

test("action waits for the expected DOM result and rejects incorrect results", async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		await page.setContent('<button id="run">Run</button><p id="result"></p>');
		await page.evaluate(() => {
			document.querySelector("#run")!.addEventListener("click", () => {
				setTimeout(() => { document.querySelector("#result")!.textContent = "done"; }, 30);
			});
		});
		const ms = await measureAction(page, "#run", '() => document.querySelector("#result").textContent === "done"');
		assert.ok(ms >= 30, `Expected asynchronous completion, got ${ms}ms`);
		await assert.rejects(measureAction(page, "#run", "() => false", 200), /Timed out waiting/);
	} finally {
		await browser.close();
	}
});
