import type { Overlay, Repo } from "../lib/repo";

export type Mutation = {
	name: string;
	apply: (repo: Repo) => Overlay;
};

export type RuleCheck = {
	id: string;
	source: string;
	statement: string;
	check: (repo: Repo) => string[];
	mutations?: Mutation[];
};
