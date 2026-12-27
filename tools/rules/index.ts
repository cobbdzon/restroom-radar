import { accessibilityRules } from "./accessibility";
import { architectureRules } from "./architecture";
import { contextRules } from "./context";
import { designRules } from "./design";
import type { RuleCheck } from "./types";

export const RULE_CHECKS: RuleCheck[] = [
	...designRules,
	...accessibilityRules,
	...architectureRules,
	...contextRules,
];

export type RuntimeRule = {
	id: string;
	source: string;
	statement: string;
	testFile: string;
	testName: string;
	mutations?: number;
};

export const RUNTIME_RULES: RuntimeRule[] = [
	{
		id: "data.restroom-invariants",
		source: "frontend-design.md / postgres-persistence-plan.md",
		statement:
			"Fixtures satisfy the campus restroom ID scheme, enum ranges, tag uniqueness, and 0.5-step ratings with null iff unrated.",
		testFile: "tools/data.test.ts",
		testName:
			"data.restroom-invariants: both datasets satisfy contract and campus ID scheme",
		mutations: 4,
	},
	{
		id: "data.mock-server-parity",
		source: "architecture.md",
		statement: "Client mock data and server seed data are identical.",
		testFile: "tools/data.test.ts",
		testName:
			"data.mock-server-parity: client mock and server seed are identical",
	},
	{
		id: "data.labels",
		source: "frontend-design.md § Non-negotiables / Implementation conventions",
		statement:
			"Label maps, dimension order, and building metadata match the executable design contract.",
		testFile: "tools/data.test.ts",
		testName:
			"data.labels: label maps and dimension order match the design contract",
	},
	{
		id: "data.directory-filters",
		source: "frontend-design.md § Ratings / Filters",
		statement:
			"Directory search/filter behavior covers query, gender, PWD, building, tags, and minimum rating.",
		testFile: "tools/data.test.ts",
		testName:
			"data.directory-filters: query, gender, PWD, building, tags, rating",
	},
	{
		id: "data.directory-sorting",
		source: "frontend-design.md § Ratings / Filters",
		statement:
			"Unrated items sort last; counts, reset, and URL search parsing keep documented defaults.",
		testFile: "tools/data.test.ts",
		testName:
			"data.directory-sorting: unrated restrooms stay last; counts/reset/parse",
	},
	{
		id: "data.schema",
		source: "postgres-persistence-plan.md",
		statement:
			"Drizzle enums, columns, checks, and GIN index match the shared contract.",
		testFile: "tools/data.test.ts",
		testName: "data.schema: Drizzle enums/columns/index match shared contract",
	},
	{
		id: "data.mappers",
		source: "postgres-persistence-plan.md",
		statement: "Flat database rows map to the nested Restroom contract.",
		testFile: "tools/data.test.ts",
		testName:
			"data.mappers: flat DB rows map to nested Restroom and ratings null rules",
	},
	{
		id: "api.list",
		source: "architecture.md / postgres-persistence-plan.md",
		statement:
			"GET /restrooms returns 200 application/json Restroom[] with CORS.",
		testFile: "tools/api.test.ts",
		testName: "api.list: GET /restrooms returns Restroom[] contract",
	},
	{
		id: "api.detail",
		source: "postgres-persistence-plan.md",
		statement:
			"GET /restrooms/:id returns the item or 404 with the exact message.",
		testFile: "tools/api.test.ts",
		testName:
			"api.detail: GET /restrooms/:id returns item or exact 404 message",
	},
	{
		id: "api.repository",
		source: "postgres-persistence-plan.md",
		statement:
			"In-memory repository clones rows, supports create, and rejects duplicate ids.",
		testFile: "tools/api.test.ts",
		testName:
			"api.repository: in-memory repo clones rows and rejects duplicate ids",
	},
	{
		id: "types.contract",
		source: "architecture.md",
		statement:
			"Client Restroom type equals shared Restroom, invalid enum literals are rejected, and the typed RPC client exposes GET /restrooms.",
		testFile: "tools/type-invariants.ts",
		testName: "_ClientContractMatchesShared",
	},
	{
		id: "context.ablation",
		source: "context audit",
		statement:
			"Executable rules pass with all prose docs hidden, proving docs are not an input to enforcement.",
		testFile: "tools/context.test.ts",
		testName:
			"context.ablation: executable rules still pass with all prose docs removed",
	},
	{
		id: "arch.demo-bundle",
		source: "architecture.md § Deploy",
		statement:
			"The built client bundle keeps mock data and tree-shakes all server/API markers.",
		testFile: "tools/demo-build.test.ts",
		testName:
			"arch.demo-bundle: built client contains mock data but no server/API code",
	},
];
