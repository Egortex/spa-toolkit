import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dependencyVersion } from "../src/dependencyVersions";

test("reads ESM-only and scoped package versions from node_modules", () => {
	const root = mkdtempSync(join(tmpdir(), "bench-versions-"));
	try {
		const app = join(root, "apps", "example");
		const pkg = join(root, "node_modules", "@test", "esm");
		mkdirSync(app, { recursive: true });
		mkdirSync(pkg, { recursive: true });
		writeFileSync(join(pkg, "package.json"), JSON.stringify({
			name: "@test/esm", version: "1.2.3", type: "module", exports: { import: "./index.js" },
		}));
		assert.equal(dependencyVersion(app, "@test/esm"), "1.2.3");
		assert.equal(dependencyVersion(app, "@test/missing"), undefined);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
