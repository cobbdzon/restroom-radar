export type FileMetrics = {
	chars: number;
	words: number;
	estimatedTokens: number;
};

export function measureText(text: string): FileMetrics {
	const trimmed = text.trim();
	return {
		chars: text.length,
		words: trimmed ? trimmed.split(/\s+/).length : 0,
		estimatedTokens: Math.ceil(text.length / 4),
	};
}

export type Section = {
	heading: string;
	text: string;
	estimatedTokens: number;
};

/**
 * Split a markdown file into its heading-delimited sections. A `#` heading
 * starts a new section; a `##` heading also starts a new section until the
 * next heading of any level, which matches the small ledger granularity.
 */
export function markdownSections(text: string): Section[] {
	const lines = text.split("\n");
	const sections: Section[] = [];
	let heading = "(preamble)";
	let buffer: string[] = [];
	const flush = () => {
		const body = buffer.join("\n").trim();
		if (!body && !sections.length && heading === "(preamble)") {
			return;
		}
		sections.push({
			heading,
			text: buffer.join("\n"),
			estimatedTokens: Math.ceil(buffer.join("\n").length / 4),
		});
	};
	for (const line of lines) {
		if (/^#{1,3}\s+/.test(line)) {
			if (buffer.length > 0) {
				flush();
			}
			heading = line.trim();
			buffer = [line];
		} else {
			buffer.push(line);
		}
	}
	if (buffer.length > 0) {
		flush();
	}
	return sections;
}

/** Measured before this audit (chars/4 token estimate). */
export const BASELINE = {
	files: {
		"AGENTS.md": { chars: 252, words: 36, estimatedTokens: 63 },
		"README.md": { chars: 1103, words: 165, estimatedTokens: 276 },
		"docs/frontend-design.md": {
			chars: 19306,
			words: 2885,
			estimatedTokens: 4827,
		},
		"docs/architecture.md": { chars: 2309, words: 248, estimatedTokens: 578 },
		"docs/postgres-persistence-plan.md": {
			chars: 12515,
			words: 1564,
			estimatedTokens: 3129,
		},
		"server/README.md": { chars: 106, words: 16, estimatedTokens: 27 },
	} satisfies Record<string, FileMetrics>,
	total: { chars: 35596, words: 4914, estimatedTokens: 8899 },
};

export const INSTRUCTION_FILES = [
	"AGENTS.md",
	"README.md",
	"docs/frontend-design.md",
	"docs/architecture.md",
	"docs/postgres-persistence-plan.md",
] as const;

export const MAX_CONTEXT_TOKENS = 1400;

export type LedgerEntry = {
	file: (typeof INSTRUCTION_FILES)[number];
	heading: string;
	earns: string;
	counterexample: string;
};

export const RESIDUAL_LEDGER: LedgerEntry[] = [
	{
		file: "AGENTS.md",
		heading: "# Agent instructions",
		earns:
			"Entry point: names the single verification command and where executable rules live. Tests cannot force an agent to run them.",
		counterexample:
			"Editing a component and skipping `bun run check` leaves every automated check green.",
	},
	{
		file: "README.md",
		heading: "# Restroom Radar",
		earns:
			"Project identity and what the demo is (curated Mapúa Intramuros restrooms).",
		counterexample:
			"Rewriting the title to a different product still passes every test.",
	},
	{
		file: "README.md",
		heading: "## Running the demo",
		earns:
			"Human/agent entry command, published URL, proxy/TLS boundary, and CLIENT_PORT override. Compose/Docker checks verify mechanics, not the instruction.",
		counterexample:
			"Deleting the run instructions leaves CI green but nobody knows how to launch the demo.",
	},
	{
		file: "README.md",
		heading: "## Checks",
		earns:
			"Names the one command that runs every gate and points to executable deploy/bundle checks.",
		counterexample:
			"A contributor runs only `bun test` and misses Biome/type/audit failures.",
	},
	{
		file: "docs/frontend-design.md",
		heading: "# Frontend Design Guide",
		earns:
			"Routes readers to the executable contract and explains that the guide is residual rationale.",
		counterexample:
			"Without this pointer, agents re-add token tables here and let code/tests drift.",
	},
	{
		file: "docs/frontend-design.md",
		heading: "## Design thesis",
		earns:
			"Subjective product taste (as-built drawing, not SaaS dashboard) that static checks cannot judge.",
		counterexample:
			"Recasting cards as a rounded dashboard theme with newly blessed tokens still passes the spec checks if the spec is updated.",
	},
	{
		file: "docs/frontend-design.md",
		heading: "## Voice",
		earns:
			"Tone and copy judgment not fully reducible to lint: campus-grounded, dry humor allowed, empty states name the next action.",
		counterexample:
			"Replacing page prose with generic marketing copy passes sentence-case/no-exclamation/no-placeholder checks.",
	},
	{
		file: "docs/architecture.md",
		heading: "# Architecture",
		earns:
			"Orientation map of workspaces and the shelved-persistence status; tests enforce boundaries but not the mental model or why.",
		counterexample:
			"Deleting the status note can send a future agent into implementing Postgres work that is intentionally shelved.",
	},
	{
		file: "docs/postgres-persistence-plan.md",
		heading: "# Backend Persistence Status",
		earns:
			"Explicit shelved status, code map for the executable schema/mappers, open work, and driver rationale not captured by code.",
		counterexample:
			"Swapping to bun-sql and implementing the repo passes current tests while discarding the agreed reliability trade-off.",
	},
];
