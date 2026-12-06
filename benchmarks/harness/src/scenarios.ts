import type { Page } from "playwright";
import { measureAction, measureRepeated } from "./metrics";

export interface ScenarioContext { page: Page; baseUrl: string }
export interface ScenarioDefinition {
	id: string;
	label: string;
	iterations: number;
	run(ctx: ScenarioContext): Promise<{ medianMs: number; samples: number[] }>;
}

async function goto(page: Page, baseUrl: string, route: string, ready: string): Promise<void> {
	await page.goto(baseUrl + route, { waitUntil: "load" });
	await page.waitForSelector(ready, { state: "attached", timeout: 30_000 });
}

const rowCount = (count: number) => `() => document.querySelector("#table tbody")?.children.length === ${count}`;
const setupRows = async (page: Page, baseUrl: string) => {
	await goto(page, baseUrl, "/table", "#table");
	await page.click("#run");
	await page.waitForFunction(rowCount(1000), undefined, { timeout: 30_000 });
	await page.evaluate(() => {
		const rows = Array.from(document.querySelectorAll("#table tbody tr"));
		(window as any).__before = rows.map((row) => ({
			id: row.children[0]?.textContent, label: row.children[1]?.textContent,
		}));
	});
};

type ActionConfig = {
	id: string; label: string; route: string; ready: string; selector: string;
	condition: string; iterations?: number; timeout?: number; prepare?: (page: Page, baseUrl: string) => Promise<void>;
};
function action(config: ActionConfig): ScenarioDefinition {
	const iterations = config.iterations ?? 5;
	return {
		id: config.id, label: config.label, iterations,
		async run({ page, baseUrl }) {
			const run = async () => {
				if (config.prepare) await config.prepare(page, baseUrl);
				else await goto(page, baseUrl, config.route, config.ready);
				return measureAction(page, config.selector, config.condition, config.timeout);
			};
			if (iterations === 0) {
				const ms = await run();
				return { medianMs: ms, samples: [ms] };
			}
			return measureRepeated(iterations, run);
		},
	};
}

/** Record readiness in the browser itself, including the frame following the complete DOM. */
function pageTiming(id: string, label: string, route: string, condition: string, domInteractive = false): ScenarioDefinition {
	return { id, label, iterations: 5, async run({ page, baseUrl }) {
		if (!domInteractive) await page.addInitScript({ content: `
			window.__readyTime = undefined;
			const check = ${condition};
			const poll = () => {
				if (check()) requestAnimationFrame(() => { window.__readyTime = performance.now(); });
				else requestAnimationFrame(poll);
			};
			requestAnimationFrame(poll);
		` });
		return measureRepeated(5, async () => {
			await page.goto(baseUrl + route, { waitUntil: "load", timeout: 60_000 });
			if (domInteractive) return page.evaluate(() => performance.getEntriesByType("navigation")[0].toJSON().domInteractive as number);
			await page.waitForFunction("window.__readyTime !== undefined", undefined, { timeout: 60_000 });
			return page.evaluate(() => (window as any).__readyTime as number);
		});
	} };
}

export const scenarios: ScenarioDefinition[] = [
	pageTiming("dom-interactive", "DOM interactive (/)", "/", "() => true", true),
	pageTiming("initial-render", "Application ready (/)", "/", '() => !!document.querySelector("#app-ready")'),
	action({ id: "create-1k", label: "Create 1,000 rows", route: "/table", ready: "#table", selector: "#run", condition: rowCount(1000) }),
	action({ id: "create-10k", label: "Create 10,000 rows", route: "/table", ready: "#table", selector: "#runlots", condition: rowCount(10000) }),
	action({ id: "create-100k", label: "Create 100,000 rows (single run)", route: "/table-100k", ready: "#table", selector: "#run100k", condition: rowCount(100000), iterations: 0, timeout: 90_000 }),
	action({ id: "append-1k", label: "Append 1,000 rows", route: "/table", ready: "#table", selector: "#add", condition: rowCount(2000), prepare: setupRows }),
	action({ id: "update-every-10th", label: "Update every 10th row", route: "/table", ready: "#table", selector: "#update", prepare: setupRows,
		condition: `() => { const rows = document.querySelectorAll("#table tbody tr"); const before = window.__before; return rows.length === 1000 && Array.from(rows).every((row, i) => row.children[1].textContent === before[i].label + (i % 10 === 0 ? " !!!" : "")); }` }),
	action({ id: "select-row", label: "Select a row", route: "/table", ready: "#table", selector: "#table tbody tr:nth-child(500) td:nth-child(2) a", prepare: setupRows,
		condition: '() => document.querySelectorAll("#table tbody tr.danger").length === 1 && document.querySelector("#table tbody tr:nth-child(500)")?.classList.contains("danger")' }),
	action({ id: "swap-rows", label: "Swap rows", route: "/table", ready: "#table", selector: "#swaprows", prepare: setupRows,
		condition: `() => { const rows = document.querySelectorAll("#table tbody tr"); return rows.length === 1000 && Array.from(rows).every((r, i) => r.children[0].textContent === window.__before[i === 1 ? 998 : i === 998 ? 1 : i].id); }` }),
	action({ id: "remove-row", label: "Remove a row", route: "/table", ready: "#table", selector: "#table tbody tr:nth-child(500) [data-action=remove]", prepare: setupRows,
		condition: `() => { const rows = document.querySelectorAll("#table tbody tr"); return rows.length === 999 && Array.from(rows).every((r, i) => r.children[0].textContent === window.__before[i < 499 ? i : i + 1].id); }` }),
	action({ id: "clear-1k", label: "Clear 1,000 rows", route: "/table", ready: "#table", selector: "#clear", prepare: setupRows, condition: rowCount(0) }),
	action({ id: "updates-1000-sequential", label: "1,000 sequential point updates", route: "/updates-1000", ready: "#app-ready", selector: "#update-1000-sequential", iterations: 3,
		condition: '() => { const items = document.querySelectorAll("#app-ready ul li"); return items.length === 1000 && Array.from(items).every(x => x.textContent.endsWith("*")); }' }),
	action({ id: "mount-1000-components", label: "Mount 1,000 components", route: "/components-1000", ready: "#app-ready", selector: "#mount-1000",
		condition: '() => document.querySelectorAll("#app-ready .task-card").length === 1000' }),
	action({ id: "large-form-fill", label: "Fill 200-field form", route: "/large-form", ready: "#large-form", selector: "#fill-form",
		condition: `() => { const f = document.querySelector("#large-form"); if (!f) return false; const fields = Array.from(f.querySelectorAll("input,select")); return fields.length === 200 && fields.every((e, i) => i < 120 ? e.type === "text" && e.value === "value-text" + i : i < 150 ? e.type === "number" && e.value === "42" : i < 180 ? e.type === "checkbox" && e.checked : e.tagName === "SELECT" && e.value === "b"); }` }),
	pageTiming("large-table-render", "Large table ready (10,000 rows)", "/large-table", '() => document.querySelector("#big-table tbody")?.children.length === 10000'),
	action({ id: "large-table-sort", label: "Large table sort (10,000 rows)", route: "/large-table", ready: "#big-table", selector: "#big-table-sort",
		prepare: async (page, baseUrl) => { await goto(page, baseUrl, "/large-table", "#big-table"); await page.waitForFunction('document.querySelector("#big-table tbody")?.children.length === 10000', undefined, { timeout: 60_000 }); },
		condition: `() => { const r = document.querySelectorAll("#big-table tbody tr"); if (r.length !== 10000) return false; const names = Array.from(r, x => x.children[1].textContent); return names.every((n, i) => !i || names[i - 1].localeCompare(n) <= 0); }` }),
	action({ id: "large-table-filter", label: "Large table filter (10,000 rows)", route: "/large-table", ready: "#big-table", selector: "#big-table-filter",
		prepare: async (page, baseUrl) => { await goto(page, baseUrl, "/large-table", "#big-table"); await page.waitForFunction('document.querySelector("#big-table tbody")?.children.length === 10000', undefined, { timeout: 60_000 }); },
		condition: `() => { const r = document.querySelectorAll("#big-table tbody tr"); const expected = Array.from({length: 10000}, (_, i) => "user-" + i.toString(36)).filter(n => n.includes("a1")).length; return r.length === expected && Array.from(r).every(x => x.children[1].textContent.includes("a1")); }` }),
	action({ id: "route-navigation", label: "SPA route navigation (a → b)", route: "/route-a", ready: "#route-ready", selector: "#nav-to-b", iterations: 8,
		condition: '() => location.pathname === "/route-b" && !!document.querySelector("#route-ready #nav-to-a") && document.querySelectorAll("#route-ready ul li").length === 200' }),
];
