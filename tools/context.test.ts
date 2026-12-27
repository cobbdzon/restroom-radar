import { expect, test } from "bun:test";
import {
	BASELINE,
	INSTRUCTION_FILES,
	MAX_CONTEXT_TOKENS,
	measureText,
} from "./context-ledger";
import { repo } from "./lib/repo";
import { RULE_CHECKS, RUNTIME_RULES } from "./rules";

test("context.runtime-catalog: every runtime rule points at a real test", () => {
	const missing = RUNTIME_RULES.filter((rule) => {
		if (!repo.exists(rule.testFile)) {
			return true;
		}
		return !repo.read(rule.testFile).includes(rule.testName);
	});
	expect(missing).toEqual([]);
});

test("context.baseline: current prose stays below budget and baseline was larger", () => {
	const current = INSTRUCTION_FILES.reduce(
		(sum, file) =>
			sum +
			(repo.exists(file) ? measureText(repo.read(file)).estimatedTokens : 0),
		0,
	);
	expect(current).toBeLessThanOrEqual(MAX_CONTEXT_TOKENS);
	expect(current).toBeLessThan(BASELINE.total.estimatedTokens);
});

test("context.ablation: executable rules still pass with all prose docs removed", () => {
	const ablated = repo.without([...INSTRUCTION_FILES, "docs/context-audit.md"]);
	const violations: string[] = [];
	for (const rule of RULE_CHECKS) {
		if (rule.id.startsWith("context.")) {
			continue;
		}
		for (const violation of rule.check(ablated)) {
			violations.push(`${rule.id}: ${violation}`);
		}
	}
	expect(violations).toEqual([]);
});
