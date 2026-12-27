import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, repo } from "./lib/repo";

test("arch.demo-bundle: built client contains mock data but no server/API code", () => {
	const result = Bun.spawnSync(["bun", "run", "build:client"], {
		cwd: ROOT,
		stdout: "pipe",
		stderr: "pipe",
	});
	expect(result.exitCode, result.stderr.toString()).toBe(0);
	const indexHtml = readFileSync(join(ROOT, "client/dist/index.html"), "utf8");
	const scriptMatches = [...indexHtml.matchAll(/src="(\/assets\/[^"]+\.js)"/g)];
	const bundleFiles = repo.list("client/dist", (path) => path.endsWith(".js"));
	expect(bundleFiles.length).toBeGreaterThan(0);
	const bundles = bundleFiles
		.map((file) => readFileSync(join(ROOT, file), "utf8"))
		.join("\n");
	expect(scriptMatches.length).toBeGreaterThan(0);
	for (const marker of [
		"Restroom not found",
		"Restroom already exists",
		"createRestroomsApp",
		"InMemoryRestroomRepository",
		"PostgresRestroomRepository",
	]) {
		expect(
			bundles.includes(marker),
			`bundle leaked server marker ${marker}`,
		).toBe(false);
	}
	expect(bundles.includes("West Men's 3F Lounge")).toBe(true);
	expect(indexHtml.includes("__SITE_URL__")).toBe(false);
	expect(indexHtml.includes("/og-image.png")).toBe(true);
	expect(indexHtml.includes('"@type":"WebSite"')).toBe(true);
	expect(existsSync(join(ROOT, "client/dist/og-image.png"))).toBe(true);
	expect(existsSync(join(ROOT, "client/dist/apple-touch-icon.png"))).toBe(
		true,
	);
	expect(existsSync(join(ROOT, "client/dist/robots.txt"))).toBe(true);
}, 60_000);
