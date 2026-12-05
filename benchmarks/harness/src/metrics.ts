import type { Page } from "playwright";

/** Measures from the actual click event to a verified result and the next animation frame. */
export async function measureAction(page: Page, selector: string, condition: string, timeout = 30_000): Promise<number> {
	await page.evaluate(`(() => {
		const selector = ${JSON.stringify(selector)};
		const condition = ${JSON.stringify(condition)};
		const check = new Function("return (" + condition + ")")();
		window.__benchmark = new Promise((resolve, reject) => {
			const timer = setTimeout(() => reject(new Error("Timed out waiting for: " + condition)), ${timeout});
			document.addEventListener("click", function start(event) {
				if (!(event.target instanceof Element) || !event.target.closest(selector)) return;
				document.removeEventListener("click", start, true);
				const started = performance.now();
				const poll = () => {
					try {
						if (check()) {
							requestAnimationFrame(() => { clearTimeout(timer); resolve(performance.now() - started); });
						} else requestAnimationFrame(poll);
					} catch (error) { clearTimeout(timer); reject(error); }
				};
				requestAnimationFrame(poll);
			}, true);
		});
		// Attach a rejection handler immediately so timeouts do not become unhandled rejections.
		window.__benchmark.catch(() => undefined);
	})()`);
	await page.click(selector, { timeout });
	return page.evaluate(() => (window as unknown as { __benchmark: Promise<number> }).__benchmark);
}

export function median(values: number[]): number {
	if (!values.length) throw new Error("Cannot compute median of an empty sample");
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export async function measureRepeated(iterations: number, action: () => Promise<number>): Promise<{ medianMs: number; samples: number[] }> {
	await action(); // Warm-up is never included in the returned samples.
	const samples: number[] = [];
	for (let i = 0; i < iterations; i++) samples.push(await action());
	return { medianMs: median(samples), samples };
}

/** JavaScript heap of this renderer after GC, via Chrome DevTools Protocol. */
export async function measureHeapUsedMb(page: Page): Promise<number> {
	const client = await page.context().newCDPSession(page);
	try {
		await client.send("HeapProfiler.enable");
		await client.send("HeapProfiler.collectGarbage");
		const { usedSize } = await client.send("Runtime.getHeapUsage");
		return usedSize / (1024 * 1024);
	} finally {
		await client.detach();
	}
}
