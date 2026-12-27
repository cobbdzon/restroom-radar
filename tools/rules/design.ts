import ts from "typescript";
import { DESIGN_SPEC } from "../../client/src/design/spec";
import { BUILDING_META } from "../../client/src/features/restrooms/buildingMeta";
import { parseCssRules, stripCssComments } from "../lib/css";
import { replaceOnce, type Repo } from "../lib/repo";
import { jsxElements, openingElement, parseTsx, walk } from "../lib/tsx";
import type { RuleCheck } from "./types";

const SPEC_FONT_VALUES = new Set<string>(Object.values(DESIGN_SPEC.fonts));
const FONT_TOKEN_VALUES = new Set([
	"var(--font-display)",
	"var(--font-body)",
	"var(--font-mono)",
]);
const ALLOWED_BREAKPOINTS = new Set<number>(DESIGN_SPEC.breakpointsRem);
const ALLOWED_HEX_IN_MAIN = new Set(
	Object.values(DESIGN_SPEC.tokens)
		.flatMap((value) => value.match(/#[0-9a-f]{3,8}\b/gi) ?? [])
		.map((value) => value.toLowerCase()),
);
function normalize(value: string): string {
	return value.replace(/\s+/g, " ").trim();
}

function ruleFileMap(repo: Repo): Array<{
	file: string;
	rules: ReturnType<typeof parseCssRules>;
	css: string;
}> {
	return repo.allCss().map((file) => {
		const css = repo.read(file);
		return { file, css: stripCssComments(css), rules: parseCssRules(css) };
	});
}

function moduleRuleMap(repo: Repo): Array<{
	file: string;
	rules: ReturnType<typeof parseCssRules>;
	css: string;
}> {
	return repo.cssModules().map((file) => {
		const css = repo.read(file);
		return { file, css: stripCssComments(css), rules: parseCssRules(css) };
	});
}

function mainRootDeclarations(repo: Repo): Record<string, string> {
	const rules = parseCssRules(repo.read("client/src/assets/styles/main.css"));
	return rules.find((rule) => rule.selector === ":root")?.declarations ?? {};
}

function parsePxOrRem(value: string): number | null {
	const match = value.trim().match(/^(-?\d*\.?\d+)(rem|px)$/);
	if (!match) {
		return null;
	}
	const amount = Number(match[1]);
	return match[2] === "rem" ? amount * 16 : amount;
}

function durationSeconds(value: string): number | null {
	const match = value.match(/(\d*\.?\d+)(ms|s)\b/);
	if (!match) {
		return null;
	}
	const amount = Number(match[1]);
	return match[2] === "ms" ? amount / 1000 : amount;
}


function prefersReducedMotionOptIn(css: string): boolean {
	const marker = "@media (prefers-reduced-motion: no-preference)";
	const markerIndex = css.indexOf(marker);
	if (markerIndex === -1) {
		return false;
	}
	const open = css.indexOf("{", markerIndex);
	if (open === -1) {
		return false;
	}
	let depth = 0;
	let end = -1;
	for (let index = open; index < css.length; index += 1) {
		if (css[index] === "{") {
			depth += 1;
		} else if (css[index] === "}") {
			depth -= 1;
			if (depth === 0) {
				end = index;
				break;
			}
		}
	}
	if (end === -1) {
		return false;
	}
	const block = css.slice(open, end + 1);
	const allAnimations = css.match(/\banimation\s*:/g)?.length ?? 0;
	const scopedAnimations = block.match(/\banimation\s*:/g)?.length ?? 0;
	return scopedAnimations > 0 && scopedAnimations === allAnimations;
}

export const designRules: RuleCheck[] = [
	{
		id: "design.tokens",
		source: "frontend-design.md § Tokens",
		statement: "main.css declares the exact design tokens in the guide.",
		check(repo) {
			const violations: string[] = [];
			const root = mainRootDeclarations(repo);
			for (const [name, expected] of Object.entries(DESIGN_SPEC.tokens)) {
				const actual = root[name];
				if (actual === undefined) {
					violations.push(`main.css missing token ${name}`);
				} else if (normalize(actual) !== normalize(expected)) {
					violations.push(
						`main.css ${name}: expected ${expected}, got ${actual}`,
					);
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "change a color token value",
				apply: (repo) => ({
					"client/src/assets/styles/main.css": replaceOnce(
						repo.read("client/src/assets/styles/main.css"),
						"--accent: light-dark(#a6192e, #ff8f9b);",
						"--accent: light-dark(#0055ff, #ff8f9b);",
					),
				}),
			},
		],
	},
	{
		id: "design.google-fonts",
		source: "frontend-design.md § Typography",
		statement:
			"Barlow Condensed, Overpass, and IBM Plex Mono are the only loaded families.",
		check(repo) {
			const css = repo.read("client/src/assets/styles/main.css");
			const violations: string[] = [];
			if (!css.includes(`@import url("${DESIGN_SPEC.googleFontsUrl}");`)) {
				violations.push("main.css Google Fonts import does not match spec");
			}
			return violations;
		},
		mutations: [
			{
				name: "load a fourth font family",
				apply: (repo) => ({
					"client/src/assets/styles/main.css": replaceOnce(
						repo.read("client/src/assets/styles/main.css"),
						"family=Overpass:wght@400;500;600;700&display=swap",
						"family=Inter:wght@400;700&family=Overpass:wght@400;500;600;700&display=swap",
					),
				}),
			},
		],
	},
	{
		id: "design.font-family",
		source: "frontend-design.md § Typography",
		statement: "CSS uses only the three font tokens.",
		check(repo) {
			const violations: string[] = [];
			for (const { file, rules } of ruleFileMap(repo)) {
				for (const rule of rules) {
					const value = rule.declarations["font-family"];
					if (value === undefined) {
						continue;
					}
					const normalized = normalize(value);
					if (
						!FONT_TOKEN_VALUES.has(normalized) &&
						!SPEC_FONT_VALUES.has(normalized)
					) {
						violations.push(
							`${file} ${rule.selector}: unauthorized font-family ${value}`,
						);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "add a raw fourth font-family in a module",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css": replaceOnce(
						repo.read("client/src/assets/styles/TopBar.module.css"),
						"font-family: var(--font-display);",
						"font-family: Georgia, serif;",
					),
				}),
			},
		],
	},
	{
		id: "design.no-raw-hex",
		source: "frontend-design.md § Non-negotiables",
		statement:
			"No raw hex in component CSS or client code except documented fixed values.",
		check(repo) {
			const violations: string[] = [];
			for (const { file, rules, css } of ruleFileMap(repo)) {
				if (file.endsWith("main.css")) {
					for (const hex of css.match(/#[0-9a-f]{3,8}\b/gi) ?? []) {
						if (!ALLOWED_HEX_IN_MAIN.has(hex.toLowerCase())) {
							violations.push(`${file}: unexpected raw hex ${hex}`);
						}
					}
					continue;
				}
				for (const rule of rules) {
					for (const [property, value] of Object.entries(rule.declarations)) {
						for (const hex of value.match(/#[0-9a-f]{3,8}\b/gi) ?? []) {
							violations.push(
								`${file} ${rule.selector} ${property}: raw hex ${hex}`,
							);
						}
					}
				}
			}
			for (const file of repo.clientSource()) {
				if (
					file.endsWith("buildingMeta.ts") ||
					file.endsWith("design/spec.ts")
				) {
					continue;
				}
				const text = repo.read(file);
				for (const hex of text.match(/#[0-9a-f]{3,8}\b/gi) ?? []) {
					violations.push(`${file}: raw hex ${hex} outside spec/import`);
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "reintroduce a raw hex color in a CSS module",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css": replaceOnce(
						repo.read("client/src/assets/styles/TopBar.module.css"),
						"color: var(--ink);",
						"color: #123456;",
					),
				}),
			},
			{
				name: "add #fff outside a building-mark selector",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css": replaceOnce(
						repo.read("client/src/assets/styles/TopBar.module.css"),
						"background-color: var(--accent);",
						"background-color: #fff;",
					),
				}),
			},
		],
	},
	{
		id: "design.radius",
		source: "frontend-design.md § Non-negotiables",
		statement: "Corner radius stays 0px everywhere.",
		check(repo) {
			const violations: string[] = [];
			for (const { file, rules } of ruleFileMap(repo)) {
				for (const rule of rules) {
					for (const [property, value] of Object.entries(rule.declarations)) {
						if (property.startsWith("border-radius")) {
							if (!["0", "0px", "var(--radius)"].includes(normalize(value))) {
								violations.push(
									`${file} ${rule.selector}: ${property} = ${value}`,
								);
							}
						}
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "round a card corner",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css": replaceOnce(
						repo.read("client/src/assets/styles/TopBar.module.css"),
						".logoLink {\n\tdisplay: inline-flex;",
						".logoLink {\n\tborder-radius: 999px;\n\tdisplay: inline-flex;",
					),
				}),
			},
		],
	},
	{
		id: "design.line-weights",
		source: "frontend-design.md § Non-negotiables",
		statement: "Borders only use the hair/mid/heavy line-weight tokens.",
		check(repo) {
			const violations: string[] = [];
			for (const { file, rules } of ruleFileMap(repo)) {
				for (const rule of rules) {
					for (const [property, value] of Object.entries(rule.declarations)) {
						if (!property.startsWith("border") || property.includes("color")) {
							continue;
						}
						if (property === "border-radius") {
							continue;
						}
						const normalized = normalize(value);
						if (
							normalized === "none" ||
							normalized === "0" ||
							normalized === "0px"
						) {
							continue;
						}
						if (!/^var\(--line-(?:hair|mid|heavy)\)(?:\s|$)/.test(normalized)) {
							violations.push(`${file} ${rule.selector} ${property}: ${value}`);
						}
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "use an off-scale 3px border",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css": replaceOnce(
						repo.read("client/src/assets/styles/TopBar.module.css"),
						"border-top: var(--line-mid) solid var(--line-strong);",
						"border-top: 3px solid var(--line-strong);",
					),
				}),
			},
		],
	},
	{
		id: "design.shadows",
		source: "frontend-design.md § Non-negotiables",
		statement:
			"Shadows are hard offsets with zero blur; no blur filters or glassmorphism.",
		check(repo) {
			const violations: string[] = [];
			for (const { file, rules } of ruleFileMap(repo)) {
				for (const rule of rules) {
					for (const [property, value] of Object.entries(rule.declarations)) {
						const normalized = normalize(value);
						if (property === "box-shadow") {
							if (
								normalized === "none" ||
								normalized.startsWith("var(--shadow-hard)")
							) {
								continue;
							}
							const match = normalized.match(
								/^(-?\d*\.?\d+)(?:px|rem)?\s+(-?\d*\.?\d+)(?:px|rem)?\s+(-?\d*\.?\d+)(?:px|rem)?\b/,
							);
							if (!match || Number(match[3]) !== 0) {
								violations.push(
									`${file} ${rule.selector}: blurred/invalid shadow ${value}`,
								);
							}
						}
						if (property === "backdrop-filter" && normalized !== "none") {
							violations.push(
								`${file} ${rule.selector}: backdrop-filter is forbidden`,
							);
						}
						if (property === "filter" && normalized.includes("blur(")) {
							violations.push(
								`${file} ${rule.selector}: filter blur is forbidden`,
							);
						}
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "add a blurred drop shadow",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css": replaceOnce(
						repo.read("client/src/assets/styles/TopBar.module.css"),
						"background-color: var(--tile);",
						"background-color: var(--tile);\n\tbox-shadow: 0 4px 12px var(--line);",
					),
				}),
			},
			{
				name: "add glassmorphism",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css": replaceOnce(
						repo.read("client/src/assets/styles/TopBar.module.css"),
						"background-color: var(--tile);",
						"background-color: var(--tile);\n\tbackdrop-filter: blur(8px);",
					),
				}),
			},
		],
	},
	{
		id: "design.grid-background",
		source: "frontend-design.md § Background",
		statement: "Body background is the 48px/240px drafting-paper grid.",
		check(repo) {
			const rules = parseCssRules(
				repo.read("client/src/assets/styles/main.css"),
			);
			const body = rules.find(
				(rule) =>
					rule.selector === "body" && rule.declarations["background-image"],
			);
			const violations: string[] = [];
			if (!body) {
				return ["main.css body background-image missing"];
			}
			const image = normalize(body.declarations["background-image"] ?? "");
			const size = normalize(body.declarations["background-size"] ?? "");
			const majorCount = image.split("var(--grid-line-major)").length - 1;
			const minorCount = image.split("var(--grid-line)").length - 1;
			if (majorCount !== 2 || minorCount !== 2) {
				violations.push(`body background-image layers unexpected: ${image}`);
			}
			const expectedSize = `${DESIGN_SPEC.gridBackground.majorPx}px ${DESIGN_SPEC.gridBackground.majorPx}px, ${DESIGN_SPEC.gridBackground.majorPx}px ${DESIGN_SPEC.gridBackground.majorPx}px, ${DESIGN_SPEC.gridBackground.minorPx}px ${DESIGN_SPEC.gridBackground.minorPx}px, ${DESIGN_SPEC.gridBackground.minorPx}px ${DESIGN_SPEC.gridBackground.minorPx}px`;
			if (size !== expectedSize) {
				violations.push(
					`body background-size expected ${expectedSize}, got ${size}`,
				);
			}
			return violations;
		},
		mutations: [
			{
				name: "change the drafting grid scale",
				apply: (repo) => ({
					"client/src/assets/styles/main.css": replaceOnce(
						repo.read("client/src/assets/styles/main.css"),
						"48px 48px,\n\t\t48px 48px;",
						"64px 64px,\n\t\t64px 64px;",
					),
				}),
			},
		],
	},
	{
		id: "design.breakpoints",
		source: "frontend-design.md § Layout",
		statement:
			"Media-query max-width breakpoints stay on the documented scale.",
		check(repo) {
			const violations: string[] = [];
			for (const { file, css } of ruleFileMap(repo)) {
				for (const match of css.matchAll(
					/@media\s*\(max-width:\s*([\d.]+)rem\)/g,
				)) {
					const value = Number(match[1]);
					if (!ALLOWED_BREAKPOINTS.has(value)) {
						violations.push(`${file}: undocumented breakpoint ${value}rem`);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "introduce an undocumented media breakpoint",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css":
						repo.read("client/src/assets/styles/TopBar.module.css") +
						"\n@media (max-width: 50rem) { .controls { gap: 1rem; } }\n",
				}),
			},
		],
	},
	{
		id: "design.min-font-size",
		source: "frontend-design.md § Typography",
		statement: "No font-size is smaller than 0.5625rem (9px).",
		check(repo) {
			const violations: string[] = [];
			for (const { file, rules } of ruleFileMap(repo)) {
				for (const rule of rules) {
					const value = rule.declarations["font-size"];
					if (!value) {
						continue;
					}
					for (const match of value.matchAll(/([\d.]+)(rem|px)\b/g)) {
						const size = parsePxOrRem(`${match[1]}${match[2]}`);
						if (
							size !== null &&
							size / 16 < DESIGN_SPEC.minFontSizeRem - 0.0001
						) {
							violations.push(
								`${file} ${rule.selector}: font-size ${value} below 0.5625rem`,
							);
						}
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "shrink a label below 9px",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css": replaceOnce(
						repo.read("client/src/assets/styles/TopBar.module.css"),
						"font-size: 0.5625rem;",
						"font-size: 0.5rem;",
					),
				}),
			},
		],
	},
	{
		id: "design.uppercase-mono",
		source: "frontend-design.md § Non-negotiables",
		statement:
			"Uppercase text-transform is reserved for mono data labels, never headings/body.",
		check(repo) {
			const violations: string[] = [];
			for (const { file, rules } of ruleFileMap(repo)) {
				for (const rule of rules) {
					if (rule.declarations["text-transform"] === "uppercase") {
						if (rule.declarations["font-family"] !== "var(--font-mono)") {
							violations.push(
								`${file} ${rule.selector}: uppercase without --font-mono`,
							);
						}
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "uppercase a display heading",
				apply: (repo) => ({
					"client/src/assets/styles/index.module.css": replaceOnce(
						repo.read("client/src/assets/styles/index.module.css"),
						".headline {\n\tmargin-top: 1.25rem;",
						".headline {\n\ttext-transform: uppercase;\n\tmargin-top: 1.25rem;",
					),
				}),
			},
		],
	},
	{
		id: "design.focus-ring",
		source: "frontend-design.md § Non-negotiables",
		statement:
			"Every interactive element gets the global 2px --focus :focus-visible ring; no outline reset.",
		check(repo) {
			const rules = parseCssRules(
				repo.read("client/src/assets/styles/main.css"),
			);
			const globalFocus = rules.find(
				(rule) => rule.selector === ":focus-visible",
			);
			const violations: string[] = [];
			if (
				!globalFocus ||
				normalize(globalFocus.declarations.outline ?? "") !==
					"2px solid var(--focus)" ||
				normalize(globalFocus.declarations["outline-offset"] ?? "") !== "2px"
			) {
				violations.push(
					"main.css global :focus-visible ring missing or changed",
				);
			}
			for (const { file, rules } of ruleFileMap(repo)) {
				for (const rule of rules) {
					const outline = rule.declarations.outline;
					if (outline && ["none", "0", "0px"].includes(normalize(outline))) {
						violations.push(
							`${file} ${rule.selector}: outline reset ${outline}`,
						);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "remove the global focus ring",
				apply: (repo) => ({
					"client/src/assets/styles/main.css": replaceOnce(
						repo.read("client/src/assets/styles/main.css"),
						"outline: 2px solid var(--focus);\n\toutline-offset: 2px;",
						"outline: none;",
					),
				}),
			},
		],
	},
	{
		id: "design.light-dark",
		source: "frontend-design.md § Color",
		statement:
			"Light/dark is a light-dark() token swap, not separate per-theme palettes.",
		check(repo) {
			const violations: string[] = [];
			const rules = parseCssRules(
				repo.read("client/src/assets/styles/main.css"),
			);
			const root = rules.find((rule) => rule.selector === ":root");
			if (!root) {
				return ["main.css :root missing"];
			}
			const fixedTokens = new Set([
				"--on-panel",
				"--on-panel-muted",
				"--on-building",
				"--accent-on-panel",
				"--building-main",
				"--building-north",
				"--building-south",
				"--building-west",
			]);
			for (const [name, value] of Object.entries(root.declarations)) {
				if (!name.startsWith("--")) {
					continue;
				}
				const hasLightDark = value.includes("light-dark(");
				if (
					[
						"--tile",
						"--plate",
						"--plate-2",
						"--ink",
						"--muted",
						"--line",
						"--line-strong",
						"--accent",
						"--accent-strong",
						"--on-accent",
						"--fault",
						"--fault-soft",
						"--panel",
						"--panel-2",
						"--scrim",
						"--focus",
					].includes(name)
				) {
					if (!hasLightDark) {
						violations.push(`main.css ${name} must use light-dark()`);
					}
				} else if (!fixedTokens.has(name) && hasLightDark) {
					// Fonts/space/etc cannot legitimately use light-dark.
					violations.push(`main.css ${name} unexpectedly uses light-dark()`);
				}
			}
			if (
				!repo
					.read("client/index.html")
					.includes('<meta name="color-scheme" content="light dark" />')
			) {
				violations.push(
					'index.html must declare <meta name="color-scheme" content="light dark" />',
				);
			}
			for (const selector of [
				':root:has(> head > meta[name="color-scheme"][content="light"])',
				':root:has(> head > meta[name="color-scheme"][content="dark"])',
			]) {
				const rule = rules.find((candidate) => candidate.selector === selector);
				if (!rule) {
					violations.push(`main.css missing ${selector}`);
					continue;
				}
				for (const key of Object.keys(rule.declarations)) {
					if (key !== "color-scheme") {
						violations.push(`main.css ${selector} must only set color-scheme`);
					}
				}
			}
			for (const { file, css } of ruleFileMap(repo)) {
				if (file.endsWith("main.css")) {
					continue;
				}
				if (css.includes("data-theme")) {
					violations.push(
						`${file}: per-theme override instead of light-dark()`,
					);
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "add a dark-mode color override",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css":
						repo.read("client/src/assets/styles/TopBar.module.css") +
						'\n:root[data-theme="dark"] .topbar { background-color: #000; }\n',
				}),
			},
		],
	},
	{
		id: "design.building-meta",
		source: "frontend-design.md § Color",
		statement:
			"BUILDING_META matches the fixed campus-map legend and feeds --building.",
		check(repo) {
			const violations: string[] = [];
			if (
				JSON.stringify(BUILDING_META) !==
				JSON.stringify(DESIGN_SPEC.buildingMeta)
			) {
				violations.push(
					`BUILDING_META drift: expected ${JSON.stringify(DESIGN_SPEC.buildingMeta)}, got ${JSON.stringify(BUILDING_META)}`,
				);
			}
			const metaSource = repo.read(
				"client/src/features/restrooms/buildingMeta.ts",
			);
			for (const [building, meta] of Object.entries(DESIGN_SPEC.buildingMeta)) {
				if (
					!metaSource.includes(
						`${building}: { label: "${meta.label}", short: "${meta.short}", color: "${meta.color}" }`,
					)
				) {
					violations.push(
						`buildingMeta.ts ${building} entry must be ${JSON.stringify(meta)}`,
					);
				}
			}
			for (const file of repo.clientTsx()) {
				const source = repo.read(file);
				if (
					source.includes('"--building"') &&
					!source.includes("BUILDING_META")
				) {
					violations.push(
						`${file}: --building is not sourced from BUILDING_META`,
					);
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "change a building legend color",
				apply: (repo) => ({
					"client/src/features/restrooms/buildingMeta.ts": replaceOnce(
						repo.read("client/src/features/restrooms/buildingMeta.ts"),
						'color: "var(--building-north)"',
						'color: "#0055ff"',
					),
				}),
			},
		],
	},
	{
		id: "design.fault-only",
		source: "frontend-design.md § Non-negotiables",
		statement:
			"--fault stays reserved for closures, faults, and reports; never actions or decoration.",
		check(repo) {
			const violations: string[] = [];
			for (const file of [...repo.cssModules(), ...repo.clientSource()]) {
				if (!file.endsWith(".css") && !/\.tsx$/.test(file)) {
					continue;
				}
				const text = repo.read(file);
				for (const match of text.matchAll(/var\(--fault(?:-soft)?\)/g)) {
					violations.push(
						`${file}: fault token used outside report surfaces (${match[0]})`,
					);
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "use --fault as a button accent",
				apply: (repo) => ({
					"client/src/assets/styles/TopBar.module.css": replaceOnce(
						repo.read("client/src/assets/styles/TopBar.module.css"),
						"background-color: var(--accent);",
						"background-color: var(--fault);",
					),
				}),
			},
		],
	},
	{
		id: "design.max-width",
		source: "frontend-design.md § Layout",
		statement:
			"Content never exceeds the 76rem max width; no pixel max-widths.",
		check(repo) {
			const violations: string[] = [];
			for (const { file, rules } of ruleFileMap(repo)) {
				for (const rule of rules) {
					const value = rule.declarations["max-width"];
					if (!value) {
						continue;
					}
					const normalized = normalize(value);
					if (normalized === "100%" || normalized === "none") {
						continue;
					}
					if (/^[\d.]+ch$/.test(normalized)) {
						continue;
					}
					const match = normalized.match(/^([\d.]+)rem$/);
					if (!match) {
						violations.push(`${file} ${rule.selector}: max-width ${value}`);
						continue;
					}
					if (Number(match[1]) > DESIGN_SPEC.maxContentWidthRem) {
						violations.push(
							`${file} ${rule.selector}: max-width ${value} exceeds 76rem`,
						);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "widen the page shell past 76rem",
				apply: (repo) => ({
					"client/src/assets/styles/page.module.css": replaceOnce(
						repo.read("client/src/assets/styles/page.module.css"),
						"max-width: 42rem;",
						"max-width: 90rem;",
					),
				}),
			},
		],
	},
	{
		id: "design.type-scale",
		source: "frontend-design.md § Typography",
		statement:
			"Key display/type roles keep their documented sizes and leading.",
		check(repo) {
			const violations: string[] = [];
			for (const [fileName, selectors] of Object.entries(
				DESIGN_SPEC.typeScale,
			)) {
				const file = `client/src/assets/styles/${fileName}`;
				const rules = parseCssRules(repo.read(file));
				for (const [selector, expected] of Object.entries(selectors)) {
					const rule = rules.find(
						(candidate) => candidate.selector === selector,
					);
					if (!rule) {
						violations.push(`${file}: missing selector ${selector}`);
						continue;
					}
					for (const [property, expectedValue] of Object.entries(
						expected,
					) as Array<[string, string]>) {
						const actual = rule.declarations[property];
						if (normalize(actual ?? "") !== normalize(expectedValue)) {
							violations.push(
								`${file} ${selector} ${property}: expected ${expectedValue}, got ${actual}`,
							);
						}
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "change the home headline scale",
				apply: (repo) => ({
					"client/src/assets/styles/index.module.css": replaceOnce(
						repo.read("client/src/assets/styles/index.module.css"),
						"font-size: clamp(3.8rem, 8.5vw, 7.5rem);",
						"font-size: clamp(3rem, 7vw, 6rem);",
					),
				}),
			},
		],
	},
	{
		id: "design.layout",
		source: "frontend-design.md § Layout / Components",
		statement:
			"Key layout geometry (shell, two columns, sidebar, card grid, footer, top bar) stays fixed.",
		check(repo) {
			const violations: string[] = [];
			for (const [fileName, selectors] of Object.entries(DESIGN_SPEC.layout)) {
				const file = `client/src/assets/styles/${fileName}`;
				const rules = parseCssRules(repo.read(file));
				for (const [selector, expected] of Object.entries(selectors)) {
					const rule = rules.find(
						(candidate) => candidate.selector === selector,
					);
					if (!rule) {
						violations.push(`${file}: missing selector ${selector}`);
						continue;
					}
					for (const [property, expectedValue] of Object.entries(
						expected,
					) as Array<[string, string]>) {
						const actual = rule.declarations[property];
						if (normalize(actual ?? "") !== normalize(expectedValue)) {
							violations.push(
								`${file} ${selector} ${property}: expected ${expectedValue}, got ${actual}`,
							);
						}
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "shrink the filter sidebar",
				apply: (repo) => ({
					"client/src/assets/styles/filterSidebar.module.css": replaceOnce(
						repo.read("client/src/assets/styles/filterSidebar.module.css"),
						"width: 18rem;",
						"width: 15rem;",
					),
				}),
			},
			{
				name: "change the directory card grid",
				apply: (repo) => ({
					"client/src/assets/styles/directory.module.css": replaceOnce(
						repo.read("client/src/assets/styles/directory.module.css"),
						"grid-template-columns: repeat(auto-fill, minmax(17.25rem, 1fr));",
						"grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));",
					),
				}),
			},
		],
	},
	{
		id: "design.motion",
		source: "frontend-design.md § Interaction and motion",
		statement:
			"Transitions stay 0.12–0.18s on approved properties; no scale/parallax; reduced-motion disables shimmer/drawer/smooth scroll.",
		check(repo) {
			const violations: string[] = [];
			const allowedProps = new Set<string>(
				DESIGN_SPEC.allowedTransitionProperties,
			);
			for (const { file, rules, css } of ruleFileMap(repo)) {
				for (const rule of rules) {
					for (const [property, value] of Object.entries(rule.declarations)) {
						const normalized = normalize(value);
						if (
							property === "transition" ||
							property === "transition-property"
						) {
							const duration = durationSeconds(normalized);
							if (
								property === "transition" &&
								(duration === null ||
									duration < DESIGN_SPEC.transitionSeconds.min ||
									duration > DESIGN_SPEC.transitionSeconds.max)
							) {
								violations.push(
									`${file} ${rule.selector}: transition duration out of range (${normalized})`,
								);
							}
							if (property === "transition") {
								for (const segment of normalized.split(",")) {
									const name = segment.trim().split(/\s+/)[0] ?? "";
									if (!allowedProps.has(name)) {
										violations.push(
											`${file} ${rule.selector}: transition property ${name} is not allowed`,
										);
									}
								}
							} else {
								for (const name of normalized
									.split(",")
									.map((part) => part.trim())) {
									if (name && name !== "none" && !allowedProps.has(name)) {
										violations.push(
											`${file} ${rule.selector}: transition-property ${name} is not allowed`,
										);
									}
								}
							}
						}
						if (property === "animation" || property === "animation-duration") {
							if (normalized === "none") {
								continue;
							}
							const duration = durationSeconds(normalized);
							if (
								duration === null ||
								!DESIGN_SPEC.allowedAnimationSeconds.includes(
									duration as 0.18 | 1.4,
								)
							) {
								violations.push(
									`${file} ${rule.selector}: animation duration ${value} is off-scale`,
								);
							}
						}
						const scaleValues =
							property === "scale"
								? (normalized.match(/-?\d*\.?\d+/g) ?? []).map(Number)
								: [
										...normalized.matchAll(/\bscale\s*\(([^)]*)\)/g),
									].flatMap((match) =>
										(match[1]?.match(/-?\d*\.?\d+/g) ?? []).map(Number),
									);
						if (property === "scale" || scaleValues.length > 0) {
							const isPress = rule.selector.includes(":active");
							const { min, max } = DESIGN_SPEC.pressScale;
							const valid = scaleValues.every(
								(value) => value >= min && value <= max,
							);
							if (!isPress || !valid) {
								violations.push(
									`${file} ${rule.selector}: scale is only allowed as :active press feedback (${normalized})`,
								);
							}
						}
					}
				}
				if (css.includes("@keyframes") || /\banimation\s*:/.test(css)) {
					const hasReduced =
						/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(css);
					const disablesAnimation = /animation\s*:\s*none/.test(css);
					const optIns = prefersReducedMotionOptIn(css);
					if ((!hasReduced || !disablesAnimation) && !optIns) {
						violations.push(
							`${file}: animated surface must respect prefers-reduced-motion`,
						);
					}
				}
			}
			const mainCss = stripCssComments(
				repo.read("client/src/assets/styles/main.css"),
			);
			if (
				!/@media\s*\(prefers-reduced-motion:\s*reduce\)[^{]*\{[\s\S]*scroll-behavior\s*:\s*auto/.test(
					mainCss,
				)
			) {
				violations.push(
					"main.css must disable smooth scroll under prefers-reduced-motion",
				);
			}
			return violations;
		},
		mutations: [
			{
				name: "animate width on a slow transition",
				apply: (repo) => ({
					"client/src/assets/styles/directory.module.css": replaceOnce(
						repo.read("client/src/assets/styles/directory.module.css"),
						"transition: opacity 0.15s ease;",
						"transition: width 0.4s ease;",
					),
				}),
			},
			{
				name: "scale a card on hover",
				apply: (repo) => ({
					"client/src/assets/styles/restroomCard.module.css":
						repo.read("client/src/assets/styles/restroomCard.module.css") +
						"\n.card:hover { transform: scale(1.04); }\n",
				}),
			},
			{
				name: "drop reduced-motion handling for the drawer",
				apply: (repo) => ({
					"client/src/assets/styles/directory.module.css": replaceOnce(
						repo.read("client/src/assets/styles/directory.module.css"),
						"@media (prefers-reduced-motion: reduce) {\n\t.drawer[open],\n\t.drawer::backdrop {\n\t\tanimation: none;\n\t}\n}",
						"",
					),
				}),
			},
		],
	},
	{
		id: "design.css-modules",
		source: "frontend-design.md § Implementation conventions",
		statement:
			"Only main.css is global; component styles live in *.module.css.",
		check(repo) {
			const violations: string[] = [];
			for (const file of repo.allCss()) {
				if (
					file !== "client/src/assets/styles/main.css" &&
					!file.endsWith(".module.css")
				) {
					violations.push(`${file}: global CSS outside main.css`);
				}
			}
			const main = repo.read("client/src/assets/styles/main.css");
			for (const token of Object.values(DESIGN_SPEC.tokens)) {
				if (!main.includes(token)) {
					violations.push(`main.css missing token value ${token}`);
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "add a page-specific global stylesheet",
				apply: (_repo) => ({
					"client/src/assets/styles/extra.css": ".foo { color: var(--ink); }\n",
				}),
			},
		],
	},
	{
		id: "design.class-names",
		source: "frontend-design.md § Implementation conventions",
		statement: "CSS module class names are camelCase.",
		check(repo) {
			const violations: string[] = [];
			for (const { file, rules } of moduleRuleMap(repo)) {
				for (const rule of rules) {
					for (const match of rule.selector.matchAll(
						/\.([a-zA-Z_][a-zA-Z0-9_-]*)/g,
					)) {
						const name = match[1];
						if (name && !/^[a-z][a-zA-Z0-9]*$/.test(name)) {
							violations.push(`${file}: non-camelCase class .${name}`);
						}
					}
				}
			}
			for (const file of repo.clientTsx()) {
				const source = repo.read(file);
				for (const match of source.matchAll(/\bstyles\.([a-zA-Z0-9_]+)/g)) {
					const name = match[1];
					if (name && !/^[a-z][a-zA-Z0-9]*$/.test(name)) {
						violations.push(`${file}: non-camelCase styles.${name}`);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "add a snake_case CSS module class",
				apply: (repo) => ({
					"client/src/assets/styles/restroomCard.module.css":
						repo.read("client/src/assets/styles/restroomCard.module.css") +
						"\n.card_body { padding: 1rem; }\n",
				}),
			},
		],
	},
	{
		id: "design.inline-style",
		source: "frontend-design.md § Implementation conventions",
		statement:
			"Inline style only sets CSS custom properties (--building, --score, --fill).",
		check(repo) {
			const violations: string[] = [];
			for (const file of repo.clientTsx()) {
				const sourceFile = parseTsx(repo.read(file), file);
				for (const element of jsxElements(sourceFile)) {
					const attr = openingElement(element).attributes.properties.find(
						(property): property is ts.JsxAttribute =>
							ts.isJsxAttribute(property) &&
							property.name.getText() === "style",
					);
					if (!attr) {
						continue;
					}
					const init = attr.initializer;
					if (!init || !ts.isJsxExpression(init) || !init.expression) {
						violations.push(`${file}: non-expression inline style`);
						continue;
					}
					let expression: ts.Expression = init.expression;
					while (
						ts.isAsExpression(expression) ||
						ts.isSatisfiesExpression(expression) ||
						ts.isParenthesizedExpression(expression)
					) {
						expression = expression.expression;
					}
					if (!ts.isObjectLiteralExpression(expression)) {
						violations.push(
							`${file}: inline style must be an object literal of custom properties`,
						);
						continue;
					}
					for (const property of expression.properties) {
						if (
							property.name
								?.getText()
								.replace(/^["']|["']$/g, "")
								.startsWith("--")
						) {
							continue;
						}
						violations.push(
							`${file}: inline style sets non-custom property ${property.getText()}`,
						);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "set a literal inline color",
				apply: (repo) => ({
					"client/src/features/restrooms/directory/components/RestroomCard.tsx":
						replaceOnce(
							repo.read(
								"client/src/features/restrooms/directory/components/RestroomCard.tsx",
							),
							'style={{ "--building": building.color } as CSSProperties}',
							"style={{ color: building.color } as CSSProperties}",
						),
				}),
			},
		],
	},
	{
		id: "design.icon-library",
		source: "frontend-design.md § Non-negotiables / README Icons",
		statement:
			"All icons come from lucide-react; no inline SVG icons and no other styling/icon dependencies.",
		check(repo) {
			const violations: string[] = [];
			for (const file of repo.clientTsx()) {
				const sourceFile = parseTsx(repo.read(file), file);
				walk(sourceFile, (node) => {
					if (
						(ts.isJsxOpeningElement(node) ||
							ts.isJsxSelfClosingElement(node)) &&
						node.getText(sourceFile).match(/^<svg\b/)
					) {
						violations.push(
							`${file}: inline <svg> is forbidden; use lucide-react`,
						);
					}
					if (ts.isImportDeclaration(node)) {
						const text = node.getText(sourceFile);
						if (
							/from\s+["'](?:react-icons|@heroicons|@fortawesome|@tabler\/icons-react|feather-icons)(?:\/[^"']*)?["']/.test(
								text,
							)
						) {
							violations.push(`${file}: forbidden icon package import`);
						}
					}
				});
			}
			for (const manifestPath of [
				"package.json",
				"client/package.json",
				"server/package.json",
				"shared/package.json",
			]) {
				const manifest = repo.json<{
					dependencies?: Record<string, string>;
					devDependencies?: Record<string, string>;
				}>(manifestPath);
				const deps = {
					...(manifest.dependencies ?? {}),
					...(manifest.devDependencies ?? {}),
				};
				for (const forbidden of [
					"tailwindcss",
					"styled-components",
					"@emotion/react",
					"@emotion/styled",
					"sass",
					"less",
					"react-icons",
					"@heroicons/react",
					"@fortawesome/react-fontawesome",
				]) {
					if (forbidden in deps) {
						violations.push(
							`${manifestPath}: forbidden styling/icon dependency ${forbidden}`,
						);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "inline an <svg> icon",
				apply: (repo) => ({
					"client/src/features/restrooms/directory/components/EmptyState.tsx":
						replaceOnce(
							repo.read(
								"client/src/features/restrooms/directory/components/EmptyState.tsx",
							),
							"<SearchX />",
							'<svg><path d="M0 0" /></svg>',
						),
				}),
			},
			{
				name: "import an icon from react-icons",
				apply: (repo) => ({
					"client/src/components/SiteFooter.tsx": replaceOnce(
						repo.read("client/src/components/SiteFooter.tsx"),
						'import { Link } from "@tanstack/react-router";',
						'import { Link } from "@tanstack/react-router";\nimport { FaRadar } from "react-icons/fa";',
					),
				}),
			},
			{
				name: "add a CSS framework dependency",
				apply: (repo) => {
					const manifest = repo.json<Record<string, unknown>>(
						"client/package.json",
					);
					const dependencies = {
						...(manifest.dependencies as Record<string, string>),
						tailwindcss: "^4.0.0",
					};
					return {
						"client/package.json": `${JSON.stringify({ ...manifest, dependencies }, null, 2)}\n`,
					};
				},
			},
		],
	},
];
