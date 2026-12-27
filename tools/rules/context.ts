import {
	INSTRUCTION_FILES,
	MAX_CONTEXT_TOKENS,
	measureText,
	markdownSections,
	RESIDUAL_LEDGER,
} from "../context-ledger";
import { replaceOnce } from "../lib/repo";
import type { RuleCheck } from "./types";

export const contextRules: RuleCheck[] = [
	{
		id: "context.token-budget",
		source: "context audit",
		statement:
			"Agent-facing instruction prose stays within the measured context budget (chars/4 token estimate).",
		check(repo) {
			const violations: string[] = [];
			let total = 0;
			for (const file of INSTRUCTION_FILES) {
				if (!repo.exists(file)) {
					violations.push(`${file}: missing instruction file`);
					continue;
				}
				total += measureText(repo.read(file)).estimatedTokens;
			}
			if (total > MAX_CONTEXT_TOKENS) {
				violations.push(
					`instruction docs total ~${total} tokens, budget ${MAX_CONTEXT_TOKENS}`,
				);
			}
			return violations;
		},
		mutations: [
			{
				name: "bloat the design guide past the context budget",
				apply: (repo) => ({
					"docs/frontend-design.md":
						repo.read("docs/frontend-design.md") +
						`\n\n${"Long duplicated design note. ".repeat(400)}\n`,
				}),
			},
		],
	},
	{
		id: "context.residual-ledger",
		source: "context audit",
		statement:
			"Every surviving prose section is in the residual ledger with what it earns and a passing-tests counterexample; no rogue sections.",
		check(repo) {
			const violations: string[] = [];
			const ledgerKeys = new Set(
				RESIDUAL_LEDGER.map((entry) => `${entry.file}::${entry.heading}`),
			);
			for (const entry of RESIDUAL_LEDGER) {
				if (!entry.earns.trim() || !entry.counterexample.trim()) {
					violations.push(
						`ledger ${entry.file} ${entry.heading}: missing earns/counterexample`,
					);
				}
				if (!repo.exists(entry.file)) {
					violations.push(`${entry.file}: ledger references missing file`);
				}
			}
			for (const file of INSTRUCTION_FILES) {
				if (!repo.exists(file)) {
					continue;
				}
				for (const section of markdownSections(repo.read(file))) {
					const key = `${file}::${section.heading}`;
					if (!ledgerKeys.has(key)) {
						violations.push(
							`${file} ${section.heading}: prose section is not in RESIDUAL_LEDGER`,
						);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "add an unpaneled prose section to the design guide",
				apply: (repo) => ({
					"docs/frontend-design.md":
						repo.read("docs/frontend-design.md") +
						"\n## Extra rules\n\nShadows are 12px blurred everywhere.\n",
				}),
			},
		],
	},
	{
		id: "context.no-duplicated-tables",
		source: "context audit",
		statement:
			"Docs do not duplicate executable token hex values or code blocks outside the runnable README commands.",
		check(repo) {
			const violations: string[] = [];
			for (const file of INSTRUCTION_FILES) {
				if (!repo.exists(file)) {
					continue;
				}
				const text = repo.read(file);
				if (/#[0-9a-f]{3,8}\b/i.test(text)) {
					violations.push(`${file}: raw hex token duplicated in prose`);
				}
				if (file !== "README.md" && /```[\s\S]*?```/.test(text)) {
					violations.push(
						`${file}: fenced code/spec block belongs in executable code`,
					);
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "paste a token hex table back into the design guide",
				apply: (repo) => ({
					"docs/frontend-design.md":
						repo.read("docs/frontend-design.md") + "\n| Accent | `#1b5c82` |\n",
				}),
			},
			{
				name: "paste an executable CSS block into architecture.md",
				apply: (repo) => ({
					"docs/architecture.md":
						repo.read("docs/architecture.md") +
						"\n```css\n:root { --accent: blue; }\n```\n",
				}),
			},
		],
	},
	{
		id: "context.docs-are-not-oracle",
		source: "context audit",
		statement:
			"Executable rule checks and runtime tests do not read documentation files as their source of truth.",
		check(repo) {
			const violations: string[] = [];
			const sources = [
				...repo.list(
					"tools/rules",
					(path) => path.endsWith(".ts") && !path.endsWith("context.ts"),
				),
				...repo.list(
					"tools",
					(path) =>
						path.endsWith(".test.ts") &&
						!path.endsWith("enforcement.test.ts") &&
						!path.endsWith("context.test.ts") &&
						!path.includes("/lib/"),
				),
			];
			for (const file of sources) {
				const text = repo.read(file);
				if (
					/repo\.read\(\s*["'](?:docs\/|AGENTS\.md|README\.md)/.test(text) ||
					/readFileSync\(\s*["'](?:docs\/|AGENTS\.md|README\.md)/.test(text)
				) {
					violations.push(`${file}: executable check reads prose docs`);
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "make a design check read the markdown guide",
				apply: (repo) => ({
					"tools/rules/design.ts": replaceOnce(
						repo.read("tools/rules/design.ts"),
						"const violations: string[] = [];\n\t\t\tconst root = mainRootDeclarations(repo);",
						'const violations: string[] = [];\n\t\t\tvoid repo.read("docs/frontend-design.md");\n\t\t\tconst root = mainRootDeclarations(repo);',
					),
				}),
			},
		],
	},
];
