import { expect, test } from "bun:test";
import { repo } from "./lib/repo";
import { RULE_CHECKS } from "./rules";

for (const rule of RULE_CHECKS) {
	test(`${rule.id}: current repo passes`, () => {
		const violations = rule.check(repo);
		expect(
			violations,
			`${rule.source}: ${rule.statement}\n${violations.join("\n")}`,
		).toEqual([]);
	});

	for (const mutation of rule.mutations ?? []) {
		test(`${rule.id}: catches mutation — ${mutation.name}`, () => {
			const mutated = repo.with(mutation.apply(repo));
			const violations = rule.check(mutated);
			expect(
				violations.length,
				`${rule.id} did not catch mutation "${mutation.name}"`,
			).toBeGreaterThan(0);
		});
	}
}
