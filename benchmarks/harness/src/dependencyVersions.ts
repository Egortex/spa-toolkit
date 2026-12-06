import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/** Read package metadata directly, including packages whose exports only support ESM. */
export function dependencyVersion(appDir: string, name: string): string | undefined {
	let dir = resolve(appDir);
	while (true) {
		const file = join(dir, "node_modules", name, "package.json");
		if (existsSync(file)) {
			const pkg = JSON.parse(readFileSync(file, "utf8"));
			if (pkg.name === name && typeof pkg.version === "string") return pkg.version;
		}
		const parent = dirname(dir);
		if (parent === dir) return undefined;
		dir = parent;
	}
}
