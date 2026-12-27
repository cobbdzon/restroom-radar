import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

export const ROOT = resolve(import.meta.dir, "../..");

export type Overlay = Readonly<Record<string, string>>;

function normalize(path: string): string {
	return path.replaceAll("\\", "/").replace(/^\.\//, "");
}

export class Repo {
	constructor(
		readonly root: string = ROOT,
		private readonly overlay: Overlay = {},
		private readonly hidden: ReadonlySet<string> = new Set(),
	) {}

	with(overlay: Overlay): Repo {
		return new Repo(this.root, { ...this.overlay, ...overlay }, this.hidden);
	}

	without(paths: string[]): Repo {
		return new Repo(
			this.root,
			this.overlay,
			new Set([...this.hidden, ...paths.map(normalize)]),
		);
	}

	read(path: string): string {
		const key = normalize(path);
		if (this.hidden.has(key)) {
			throw new Error(`ENOENT: ablated file ${key}`);
		}
		if (key in this.overlay) {
			return this.overlay[key] ?? "";
		}
		return readFileSync(join(this.root, key), "utf8");
	}

	exists(path: string): boolean {
		const key = normalize(path);
		if (this.hidden.has(key)) {
			return false;
		}
		return key in this.overlay || existsSync(join(this.root, key));
	}

	json<T>(path: string): T {
		return JSON.parse(this.read(path)) as T;
	}

	list(dir: string, predicate: (path: string) => boolean): string[] {
		const prefix = normalize(dir).replace(/\/$/, "");
		const rootDir = join(this.root, prefix);
		const found: string[] = [];
		if (existsSync(rootDir)) {
			const walk = (absolute: string) => {
				for (const entry of readdirSync(absolute)) {
					if (
						entry === "node_modules" ||
						entry === "dist" ||
						entry === ".turbo"
					) {
						continue;
					}
					const full = join(absolute, entry);
					const stat = statSync(full);
					if (stat.isDirectory()) {
						walk(full);
					} else {
						const rel = normalize(
							relative(this.root, full).split(sep).join("/"),
						);
						if (predicate(rel)) {
							found.push(rel);
						}
					}
				}
			};
			walk(rootDir);
		}
		for (const key of Object.keys(this.overlay)) {
			if (
				key.startsWith(`${prefix}/`) &&
				!this.hidden.has(key) &&
				!found.includes(key) &&
				predicate(key)
			) {
				found.push(key);
			}
		}
		return [...new Set(found)].filter((path) => !this.hidden.has(path)).sort();
	}

	cssModules(): string[] {
		return this.list("client/src", (path) => path.endsWith(".module.css"));
	}

	allCss(): string[] {
		return this.list("client/src", (path) => path.endsWith(".css"));
	}

	clientTsx(): string[] {
		return this.list(
			"client/src",
			(path) =>
				path.endsWith(".tsx") &&
				!path.endsWith("routeTree.gen.ts") &&
				!path.endsWith("vite-env.d.ts"),
		);
	}

	clientSource(): string[] {
		return this.list("client/src", (path) => /\.(ts|tsx)$/.test(path));
	}
}

export const repo = new Repo();

export function replaceOnce(
	content: string,
	search: string,
	replacement: string,
): string {
	if (!content.includes(search)) {
		throw new Error(`Mutation target not found: ${search.slice(0, 80)}`);
	}
	const index = content.indexOf(search);
	return (
		content.slice(0, index) + replacement + content.slice(index + search.length)
	);
}
