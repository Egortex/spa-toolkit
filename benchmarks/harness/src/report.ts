import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { scenarios } from "./scenarios";
import { savedFilePath } from "./output";

const __dirname = dirname(fileURLToPath(import.meta.url));
const resultsDir = join(__dirname, "..", "..", "results", "v2");

interface FrameworkResult {
	methodology: number;
	framework: string;
	measuredAt: string;
	passes: number;
	environment: { node: string; browser: string; platform: string; release: string; arch: string; cpu: string; versions: Record<string, string> };
	scenarios: Record<string, { medianMs: number; samples: number[] }>;
	failures: Record<string, string[]>;
	memoryMb?: { afterFirstCycle: number; afterFiveCycles: number };
	bundle: { rawKb: number; gzipKb: number; initialRawKb: number; initialGzipKb: number };
}

if (!existsSync(resultsDir)) throw new Error("No v2 results yet; run the benchmark first.");
const results: FrameworkResult[] = readdirSync(resultsDir).filter((f) => f.endsWith(".json"))
	.map((f) => JSON.parse(readFileSync(join(resultsDir, f), "utf8")))
	.filter((r) => r.methodology === 2)
	.sort((a, b) => a.framework.localeCompare(b.framework));
if (!results.length) throw new Error("No v2 result JSON files found.");

const highlight = (r: FrameworkResult, text: string): string => r.framework === "spa-toolkit" ? `**${text}**` : text;
const lines = [
	"# Benchmark results — methodology v2", "",
	`Generated ${new Date().toISOString()}. Results are not comparable with the legacy report in ../REPORT.md.`,
	"Values are median milliseconds [minimum–maximum; sample count], excluding warm-up. Click timings include result verification and a subsequent animation frame; they are not isolated JS execution times. The 100k scenario is a single measurement per pass. Failures are listed below.", "",
	`| Scenario | ${results.map((r) => highlight(r, r.framework)).join(" | ")} |`,
	`|---|${results.map(() => "---").join("|")}|`,
];
for (const scenario of scenarios) {
	const row = results.map((r) => {
		const result = r.scenarios[scenario.id];
		const failed = r.failures[scenario.id]?.length;
		if (!result) return highlight(r, failed ? "FAILED" : "—");
		const a = result.samples;
		return highlight(r, `${result.medianMs.toFixed(1)} [${Math.min(...a).toFixed(1)}–${Math.max(...a).toFixed(1)}; n=${a.length}]${failed ? " ⚠" : ""}`);
	});
	lines.push(`| ${scenario.label} | ${row.join(" | ")} |`);
}
lines.push("", `| Metric | ${results.map((r) => highlight(r, r.framework)).join(" | ")} |`, `|---|${results.map(() => "---").join("|")}|`);
for (const [label, value] of [
	["All JS/CSS (gzip estimate, KB)", (r: FrameworkResult) => r.bundle.gzipKb],
	["Initial JS/CSS loaded through app-ready (gzip estimate, KB)", (r: FrameworkResult) => r.bundle.initialGzipKb],
	["JS heap after 1 create/clear cycle (MB)", (r: FrameworkResult) => r.memoryMb?.afterFirstCycle],
	["JS heap after 5 create/clear cycles (MB)", (r: FrameworkResult) => r.memoryMb?.afterFiveCycles],
] as const) lines.push(`| ${label} | ${results.map((r) => highlight(r, value(r)?.toFixed(1) ?? "—")).join(" | ")} |`);
lines.push("", "Heap is the renderer JavaScript heap after forced GC, not total browser memory or proof of leaks. Gzip sizes are calculated locally per loaded JS/CSS file, not measured network transfers.", "", "## Environment", "");
for (const r of results) {
	lines.push(`- **${r.framework}**: ${r.measuredAt}; passes=${r.passes}; Node ${r.environment.node}; Chromium ${r.environment.browser}; ${r.environment.platform} ${r.environment.release} ${r.environment.arch}; CPU ${r.environment.cpu}; installed dependencies: ${JSON.stringify(r.environment.versions)}`);
}
lines.push("", "## Failures", "");
let failures = 0;
for (const r of results) for (const [id, errors] of Object.entries(r.failures)) for (const error of errors) {
	failures++;
	lines.push(`- **${r.framework} / ${id}**: ${error.replace(/\s+/g, " ").replace(/\|/g, "\\|")}`);
}
if (!failures) lines.push("None.");
const output = lines.join("\n") + "\n";
const reportPath = join(resultsDir, "REPORT.md");
writeFileSync(reportPath, output);
console.log(output);
console.log(`Report saved: ${savedFilePath(reportPath)}`);
