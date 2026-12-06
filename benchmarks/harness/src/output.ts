import { pathToFileURL } from "node:url";

/** Render a clickable terminal link where supported, or a plain absolute path otherwise. */
export function savedFilePath(path: string): string {
	if (!process.stdout.isTTY || process.env.TERM === "dumb") return path;
	return `\u001b]8;;${pathToFileURL(path).href}\u001b\\${path}\u001b]8;;\u001b\\`;
}
