import ts from "typescript";
import { replaceOnce } from "../lib/repo";
import {
	getJsxAttr,
	hasTextLikeChild,
	jsxAttrString,
	jsxElementName,
	jsxElements,
	openingElement,
	parseTsx,
	walk,
} from "../lib/tsx";
import type { RuleCheck } from "./types";

function lucideImports(sourceFile: ts.SourceFile): Set<string> {
	const names = new Set<string>();
	walk(sourceFile, (node) => {
		if (
			ts.isImportDeclaration(node) &&
			ts.isStringLiteral(node.moduleSpecifier) &&
			node.moduleSpecifier.text === "lucide-react"
		) {
			const clause = node.importClause;
			const bindings = clause?.namedBindings;
			if (bindings && ts.isNamedImports(bindings)) {
				for (const element of bindings.elements) {
					if (!clause?.isTypeOnly) {
						names.add(element.name.text);
					}
				}
			}
		}
	});
	return names;
}

function elementHasAriaHidden(
	element: ts.JsxElement | ts.JsxSelfClosingElement,
): boolean {
	let current: ts.Node | undefined = element;
	while (current) {
		if (
			ts.isJsxElement(current) &&
			jsxAttrString(getJsxAttr(current.openingElement, "aria-hidden")) ===
				"true"
		) {
			return true;
		}
		if (
			ts.isJsxSelfClosingElement(current) &&
			jsxAttrString(getJsxAttr(current, "aria-hidden")) === "true"
		) {
			return true;
		}
		current = current.parent;
	}
	return false;
}

function hasAccessibleName(
	element: ts.JsxElement | ts.JsxSelfClosingElement,
): boolean {
	const opening = openingElement(element);
	if (
		jsxAttrString(getJsxAttr(opening, "aria-label")) ||
		jsxAttrString(getJsxAttr(opening, "aria-labelledby")) ||
		getJsxAttr(opening, "aria-label") ||
		getJsxAttr(opening, "aria-labelledby")
	) {
		return true;
	}
	if (ts.isJsxElement(element)) {
		return hasTextLikeChild(element);
	}
	return false;
}

export const accessibilityRules: RuleCheck[] = [
	{
		id: "a11y.icon-aria-hidden",
		source: "frontend-design.md § Accessibility",
		statement:
			"Decorative lucide icons are aria-hidden (directly or through a hidden wrapper).",
		check(repo) {
			const violations: string[] = [];
			for (const file of repo.clientTsx()) {
				const sourceFile = parseTsx(repo.read(file), file);
				const icons = lucideImports(sourceFile);
				for (const element of jsxElements(sourceFile)) {
					const name = jsxElementName(openingElement(element));
					if (icons.has(name) && !elementHasAriaHidden(element)) {
						violations.push(
							`${file}: lucide icon <${name}> missing aria-hidden="true"`,
						);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "drop aria-hidden from a footer icon",
				apply: (repo) => ({
					"client/src/components/SiteFooter.tsx": replaceOnce(
						repo.read("client/src/components/SiteFooter.tsx"),
						'<ArrowUpRight aria-hidden="true" />',
						"<ArrowUpRight />",
					),
				}),
			},
		],
	},
	{
		id: "a11y.icon-button-label",
		source: "frontend-design.md § Buttons and links / Accessibility",
		statement: "Icon-only buttons and links have an accessible name.",
		check(repo) {
			const violations: string[] = [];
			for (const file of repo.clientTsx()) {
				const sourceFile = parseTsx(repo.read(file), file);
				for (const element of jsxElements(sourceFile)) {
					const name = jsxElementName(openingElement(element));
					if (name !== "button" && name !== "a") {
						continue;
					}
					if (!hasAccessibleName(element)) {
						violations.push(`${file}: <${name}> has no text or aria-label`);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "remove the theme toggle aria-label",
				apply: (repo) => ({
					"client/src/components/TopBar.tsx": replaceOnce(
						repo.read("client/src/components/TopBar.tsx"),
						"\t\t\t\t\taria-label={themeAction}\n\t\t\t\t\ttitle={themeAction}",
						"\t\t\t\t\ttitle={themeAction}",
					),
				}),
			},
		],
	},
	{
		id: "a11y.button-type",
		source: "frontend-design.md § Buttons and links",
		statement: 'Every non-submit button declares type="button".',
		check(repo) {
			const violations: string[] = [];
			for (const file of repo.clientTsx()) {
				const sourceFile = parseTsx(repo.read(file), file);
				for (const element of jsxElements(sourceFile)) {
					if (jsxElementName(openingElement(element)) === "button") {
						if (!getJsxAttr(openingElement(element), "type")) {
							violations.push(`${file}: <button> missing type="button"`);
						}
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "omit type on a button",
				apply: (repo) => ({
					"client/src/features/restrooms/directory/components/EmptyState.tsx":
						replaceOnce(
							repo.read(
								"client/src/features/restrooms/directory/components/EmptyState.tsx",
							),
							'<button type="button" className={styles.emptyReset} onClick={onReset}>',
							"<button className={styles.emptyReset} onClick={onReset}>",
						),
				}),
			},
		],
	},
	{
		id: "a11y.external-link-rel",
		source: "frontend-design.md § Accessibility",
		statement: 'External target="_blank" links carry rel="noreferrer".',
		check(repo) {
			const violations: string[] = [];
			for (const file of repo.clientTsx()) {
				const sourceFile = parseTsx(repo.read(file), file);
				for (const element of jsxElements(sourceFile)) {
					const opening = openingElement(element);
					if (jsxElementName(opening) !== "a") {
						continue;
					}
					if (jsxAttrString(getJsxAttr(opening, "target")) === "_blank") {
						const rel = jsxAttrString(getJsxAttr(opening, "rel")) ?? "";
						if (!rel.split(/\s+/).includes("noreferrer")) {
							violations.push(
								`${file}: target="_blank" link missing rel="noreferrer"`,
							);
						}
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "remove rel from an external link",
				apply: (repo) => ({
					"client/src/components/SiteFooter.tsx": replaceOnce(
						repo.read("client/src/components/SiteFooter.tsx"),
						'<a href={PROJECT_URL} target="_blank" rel="noreferrer">',
						'<a href={PROJECT_URL} target="_blank">',
					),
				}),
			},
		],
	},
	{
		id: "a11y.dialog",
		source: "frontend-design.md § Accessibility",
		statement:
			"The mobile filters drawer uses a native modal <dialog> with a label and showModal().",
		check(repo) {
			const violations: string[] = [];
			const file =
				"client/src/features/restrooms/directory/components/MobileFilters.tsx";
			const source = repo.read(file);
			const sourceFile = parseTsx(source, file);
			let found = false;
			for (const element of jsxElements(sourceFile)) {
				const opening = openingElement(element);
				if (jsxElementName(opening) === "dialog") {
					found = true;
					const labelledBy = jsxAttrString(
						getJsxAttr(opening, "aria-labelledby"),
					);
					const label = jsxAttrString(getJsxAttr(opening, "aria-label"));
					if (!labelledBy && !label) {
						violations.push("filters dialog missing accessible label");
					}
				}
			}
			if (!found) {
				violations.push("MobileFilters has no native <dialog> element");
			}
			if (!source.includes("showModal()")) {
				violations.push("filters dialog must open with showModal()");
			}
			if (/role="dialog"|aria-modal=/.test(source)) {
				violations.push(
					"native dialog must not add role=dialog or aria-modal",
				);
			}
			return violations;
		},
		mutations: [
			{
				name: "drop the filters dialog label",
				apply: (repo) => ({
					"client/src/features/restrooms/directory/components/MobileFilters.tsx":
						replaceOnce(
							repo.read(
								"client/src/features/restrooms/directory/components/MobileFilters.tsx",
							),
							'\t\t\t\taria-labelledby="filters-drawer-title"\n',
							"",
						),
				}),
			},
		],
	},
	{
		id: "a11y.escape-focus-return",
		source: "frontend-design.md § Accessibility",
		statement:
			"Custom menus close on Escape and return focus; modal drawers use native <dialog> dismissal.",
		check(repo) {
			const violations: string[] = [];
			const topBar =
				"client/src/components/TopBar.tsx";
			const topBarSource = repo.read(topBar);
			if (!topBarSource.includes('event.key === "Escape"')) {
				violations.push(`${topBar}: missing Escape close handler`);
			}
			if (!/\.focus\(\)/.test(topBarSource)) {
				violations.push(`${topBar}: focus is not returned to the trigger`);
			}
			if (!topBarSource.includes("useRef<HTMLButtonElement>")) {
				violations.push(`${topBar}: missing trigger ref`);
			}
			const drawer =
				"client/src/features/restrooms/directory/components/MobileFilters.tsx";
			const drawerSource = repo.read(drawer);
			if (!drawerSource.includes("showModal()")) {
				violations.push(`${drawer}: must open the native <dialog> with showModal()`);
			}
			if (!drawerSource.includes("<dialog")) {
				violations.push(`${drawer}: missing native <dialog>`);
			}
			return violations;
		},
		mutations: [
			{
				name: "stop returning focus to the menu trigger",
				apply: (repo) => ({
					"client/src/components/TopBar.tsx": replaceOnce(
						repo.read("client/src/components/TopBar.tsx"),
						"menuButtonRef.current?.focus();",
						"",
					),
				}),
			},
			{
				name: "open the mobile filter drawer non-modally",
				apply: (repo) => ({
					"client/src/features/restrooms/directory/components/MobileFilters.tsx":
						replaceOnce(
							repo.read(
								"client/src/features/restrooms/directory/components/MobileFilters.tsx",
							),
							"dialogRef.current.showModal();",
							"dialogRef.current.show();",
						),
				}),
			},
		],
	},
	{
		id: "a11y.aria-state",
		source: "frontend-design.md § Accessibility",
		statement:
			"Navigation, toggles, menus, combobox, busy and status regions expose their ARIA state.",
		check(repo) {
			const violations: string[] = [];
			const expectations: Array<[string, string[]]> = [
				[
					"client/src/components/TopBar.tsx",
					["aria-current=", "aria-expanded=", "aria-controls=", "aria-label="],
				],
				[
					"client/src/features/restrooms/directory/components/FilterPanel.tsx",
					[
						"aria-pressed=",
						'role="combobox"',
						'aria-autocomplete="list"',
						"aria-expanded=",
						"aria-controls=",
					],
				],
				["client/src/routes/directory.tsx", ["aria-busy=", 'role="status"']],
				[
					"client/src/features/restrooms/directory/components/MobileFilters.tsx",
					[
						'aria-haspopup="dialog"',
						"aria-expanded=",
						'aria-label="Close filters"',
					],
				],
			];
			for (const [file, needles] of expectations) {
				const source = repo.read(file);
				for (const needle of needles) {
					if (!source.includes(needle)) {
						violations.push(`${file}: missing ${needle}`);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "remove aria-current from active nav",
				apply: (repo) => ({
					"client/src/components/TopBar.tsx": replaceOnce(
						repo.read("client/src/components/TopBar.tsx"),
						'aria-current={isActive ? "page" : undefined}',
						"",
					),
				}),
			},
		],
	},
	{
		id: "a11y.rating-alt",
		source: "frontend-design.md § Ratings",
		statement:
			"Rating visuals have a text alternative and the poop emoji is decorative only.",
		check(repo) {
			const violations: string[] = [];
			const cardFile =
				"client/src/features/restrooms/directory/components/RestroomCard.tsx";
			const meterFile =
				"client/src/features/restrooms/components/PoopMeter.tsx";
			const card = repo.read(cardFile);
			const meter = repo.read(meterFile);
			if (!meter.includes('role="img"')) {
				violations.push(`${meterFile}: rating lacks role="img"`);
			}
			// biome-ignore lint/suspicious/noTemplateCurlyInString: checking literal JSX source
			if (!meter.includes("Rated ${rating.toFixed(1)} out of 5")) {
				violations.push(
					`${meterFile}: rating aria-label missing one-decimal alternative`,
				);
			}
			if (!card.includes("<PoopMeter")) {
				violations.push(`${cardFile}: card must render the shared PoopMeter`);
			}
			if (
				!card.includes("No student ratings yet.") ||
				!card.includes("scoreNew")
			) {
				violations.push(
					`${cardFile}: missing-ratings state must show New and copy`,
				);
			}
			for (const file of repo.clientTsx()) {
				const sourceFile = parseTsx(repo.read(file), file);
				walk(sourceFile, (node) => {
					if (!ts.isJsxText(node) || !node.text.includes("💩")) {
						return;
					}
					let current: ts.Node | undefined = node.parent;
					let hidden = false;
					while (current) {
						if (
							(ts.isJsxElement(current) &&
								jsxAttrString(
									getJsxAttr(current.openingElement, "aria-hidden"),
								) === "true") ||
							(ts.isJsxSelfClosingElement(current) &&
								jsxAttrString(getJsxAttr(current, "aria-hidden")) === "true")
						) {
							hidden = true;
							break;
						}
						current = current.parent;
					}
					if (!hidden) {
						violations.push(`${file}: 💩 outside aria-hidden text`);
					}
				});
			}
			return violations;
		},
		mutations: [
			{
				name: "remove the rating text alternative",
				apply: (repo) => ({
					"client/src/features/restrooms/components/PoopMeter.tsx":
						replaceOnce(
							repo.read(
								"client/src/features/restrooms/components/PoopMeter.tsx",
							),
							// biome-ignore lint/suspicious/noTemplateCurlyInString: literal JSX source
							'role="img"\n\t\t\taria-label={`Rated ${rating.toFixed(1)} out of 5`}',
							"",
						),
				}),
			},
			{
				name: "expose a raw emoji without aria-hidden",
				apply: (repo) => ({
					"client/src/routes/index.tsx": replaceOnce(
						repo.read("client/src/routes/index.tsx"),
						'<span aria-hidden="true">💩</span>{" "}',
						"💩 ",
					),
				}),
			},
		],
	},
	{
		id: "a11y.heading-one",
		source: "frontend-design.md § Accessibility / Content voice",
		statement: "Each page has exactly one h1 and uses the shared TitleBlock.",
		check(repo) {
			const violations: string[] = [];
			const titleBlockFile = "client/src/components/TitleBlock.tsx";
			const titleBlock = repo.read(titleBlockFile);
			if ((titleBlock.match(/<h1\b/g) ?? []).length !== 1) {
				violations.push(`${titleBlockFile}: must contain exactly one <h1>`);
			}
			for (const file of [
				"client/src/routes/about.tsx",
				"client/src/routes/contact.tsx",
				"client/src/features/restrooms/directory/components/DirectoryHeader.tsx",
			]) {
				const source = repo.read(file);
				if (!source.includes("<TitleBlock")) {
					violations.push(`${file}: must use <TitleBlock>`);
				}
				if (/<h1\b/.test(source)) {
					violations.push(`${file}: owns an extra <h1> outside TitleBlock`);
				}
			}
			for (const file of [
				"client/src/routes/about.tsx",
				"client/src/routes/contact.tsx",
				"client/src/routes/directory.tsx",
			]) {
				if (/<h1\b/.test(repo.read(file))) {
					violations.push(`${file}: owns an extra <h1> outside TitleBlock`);
				}
			}
			if (
				!repo
					.read("client/src/routes/directory.tsx")
					.includes("<DirectoryHeader")
			) {
				violations.push(
					"client/src/routes/directory.tsx must render <DirectoryHeader>",
				);
			}
			const index = repo.read("client/src/routes/index.tsx");
			if ((index.match(/<h1\b/g) ?? []).length !== 1) {
				violations.push(
					"client/src/routes/index.tsx: must contain exactly one <h1>",
				);
			}
			return violations;
		},
		mutations: [
			{
				name: "add a second h1 to the about page",
				apply: (repo) => ({
					"client/src/routes/about.tsx": replaceOnce(
						repo.read("client/src/routes/about.tsx"),
						"<h2>What you'll find</h2>",
						"<h1>Extra</h1>\n\t\t\t\t\t\t<h2>What you'll find</h2>",
					),
				}),
			},
		],
	},
	{
		id: "content.no-exclamation",
		source: "frontend-design.md § Content voice",
		statement: "User-facing copy uses no exclamation marks.",
		check(repo) {
			const violations: string[] = [];
			for (const file of repo.clientTsx()) {
				const sourceFile = parseTsx(repo.read(file), file);
				walk(sourceFile, (node) => {
					if (ts.isJsxText(node) && node.text.includes("!")) {
						violations.push(`${file}: exclamation mark in JSX text`);
					}
					if (ts.isStringLiteral(node) && node.text.includes("!")) {
						violations.push(`${file}: exclamation mark in string`);
					}
				});
			}
			return violations;
		},
		mutations: [
			{
				name: "add an exclamation mark to a heading",
				apply: (repo) => ({
					"client/src/routes/about.tsx": replaceOnce(
						repo.read("client/src/routes/about.tsx"),
						"<h2>What you'll find</h2>",
						"<h2>What you'll find!</h2>",
					),
				}),
			},
		],
	},
	{
		id: "content.no-placeholders",
		source: "frontend-design.md § Content voice",
		statement:
			"Missing fields read Unknown/—; no lorem ipsum, N/A, TBD, or stray zero-rated placeholders.",
		check(repo) {
			const violations: string[] = [];
			for (const file of repo.clientTsx()) {
				const source = repo.read(file);
				for (const forbidden of ["Lorem ipsum", "TBD", "N/A", "TODO"]) {
					if (source.includes(forbidden)) {
						violations.push(`${file}: placeholder text ${forbidden}`);
					}
				}
			}
			const header = repo.read(
				"client/src/features/restrooms/directory/components/DirectoryHeader.tsx",
			);
			if (!header.includes('"—"')) {
				violations.push("DirectoryHeader must render — while loading");
			}
			return violations;
		},
		mutations: [
			{
				name: "put a TBD placeholder in a page",
				apply: (repo) => ({
					"client/src/routes/about.tsx": replaceOnce(
						repo.read("client/src/routes/about.tsx"),
						"<dd>1–5</dd>",
						"<dd>TBD</dd>",
					),
				}),
			},
		],
	},
];
