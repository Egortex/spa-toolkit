import { readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, resolve, sep } from "node:path";

/** Sums the raw + gzip size (bytes) of every .js/.css file under `distDir` (recursively). */
export function measureBundleSize(distDir: string): { rawBytes: number; gzipBytes: number; fileCount: number } {
	let rawBytes = 0;
	let gzipBytes = 0;
	let fileCount = 0;

	const walk = (dir: string): void => {
		for (const entry of readdirSync(dir)) {
			const full = join(dir, entry);
			const stat = statSync(full);
			if (stat.isDirectory()) {
				walk(full);
				continue;
			}
			if (!/\.(js|mjs|css)$/.test(entry)) continue;
			const content = readFileSync(full);
			rawBytes += content.byteLength;
			gzipBytes += gzipSync(content).byteLength;
			fileCount++;
		}
	};

	walk(distDir);
	return { rawBytes, gzipBytes, fileCount };
}

/** Sizes local JS/CSS resources loaded by the initial page up to application readiness. */
export function measureInitialResources(distDir: string, urls: string[]): { rawBytes: number; gzipBytes: number; fileCount: number } {
	const root = resolve(distDir);
	let rawBytes = 0, gzipBytes = 0, fileCount = 0;
	for (const pathname of new Set(urls)) {
		const file = resolve(root, "." + decodeURIComponent(pathname));
		if (!file.startsWith(root + sep) || !/\.(js|mjs|css)$/.test(file)) continue;
		const content = readFileSync(file);
		rawBytes += content.byteLength;
		gzipBytes += gzipSync(content).byteLength;
		fileCount++;
	}
	return { rawBytes, gzipBytes, fileCount };
}
