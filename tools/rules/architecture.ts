import { replaceOnce } from "../lib/repo";
import type { RuleCheck } from "./types";

export const architectureRules: RuleCheck[] = [
	{
		id: "arch.shared-contract",
		source: "architecture.md § Notes / postgres-persistence-plan.md",
		statement:
			"shared is the single source of truth for Restroom, Building, Gender, tags, and rating dimensions.",
		check(repo) {
			const violations: string[] = [];
			const sharedTypes = repo.read("shared/src/types/index.ts");
			for (const symbol of [
				"export const BUILDINGS",
				"export type Building",
				"export const GENDERS",
				"export type Gender",
				"export const RESTROOM_TAGS",
				"export type RestroomTag",
				"export const RATING_DIMENSIONS",
				"export type RatingDimension",
				"export type RestroomRatings",
				"export type Restroom",
			]) {
				if (!sharedTypes.includes(symbol)) {
					violations.push(`shared/src/types/index.ts missing ${symbol}`);
				}
			}
			const clientTypes = repo.read("client/src/features/restrooms/types.ts");
			for (const symbol of [
				"BUILDINGS",
				"GENDERS",
				"RATING_DIMENSIONS",
				"RESTROOM_TAGS",
				"Building",
				"Gender",
				"RatingDimension",
				"Restroom",
				"RestroomRatings",
				"RestroomTag",
			]) {
				if (!clientTypes.includes(symbol)) {
					violations.push(`client types must re-export ${symbol} from shared`);
				}
			}
			if (/\bexport\s+(?:type|interface)\s+Restroom\b/.test(clientTypes)) {
				violations.push(
					"client redefines Restroom instead of re-exporting shared",
				);
			}
			if (
				!/import type \{ Restroom \} from "shared"/.test(
					repo.read("server/src/db/repository.ts"),
				)
			) {
				violations.push(
					"server repository does not import Restroom from shared",
				);
			}
			return violations;
		},
		mutations: [
			{
				name: "redefine Restroom locally in the client",
				apply: (repo) => ({
					"client/src/features/restrooms/types.ts":
						repo.read("client/src/features/restrooms/types.ts") +
						"\nexport type Restroom = { restroomId: string };\n",
				}),
			},
		],
	},
	{
		id: "arch.rpc-client",
		source: "architecture.md § Notes",
		statement:
			"The client imports the typed RPC helper from server/client; the server app itself is type-only and never bundled.",
		check(repo) {
			const violations: string[] = [];
			const serverClient = repo.read("server/src/client.ts");
			if (!serverClient.includes('import type { app } from "./index"')) {
				violations.push("server/src/client.ts must type-import app");
			}
			if (!serverClient.includes("hc<AppType>")) {
				violations.push("server/src/client.ts must expose hcWithType");
			}
			const libClient = repo.read("client/src/lib/client.ts");
			if (!libClient.includes('from "server/client"')) {
				violations.push("client/src/lib/client.ts must import server/client");
			}
			for (const file of repo.clientSource()) {
				const source = repo.read(file);
				for (const match of source.matchAll(
					/from\s+["'](server(?:\/client)?)["']/g,
				)) {
					const specifier = match[1];
					if (specifier === "server") {
						violations.push(
							`${file}: client must not import the server runtime`,
						);
					}
					if (
						specifier === "server/client" &&
						file !== "client/src/lib/client.ts"
					) {
						violations.push(
							`${file}: server/client belongs only in lib/client.ts`,
						);
					}
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "import the server app at runtime from a page",
				apply: (repo) => ({
					"client/src/routes/about.tsx": replaceOnce(
						repo.read("client/src/routes/about.tsx"),
						'import { createFileRoute, Link } from "@tanstack/react-router";',
						'import { createFileRoute, Link } from "@tanstack/react-router";\nimport { app } from "server";',
					),
				}),
			},
		],
	},
	{
		id: "arch.demo-docker",
		source: "architecture.md § Deploy / README Running the demo",
		statement:
			"The demo image is client-only, serves nginx on 8080 with /healthz, and compose exposes only the client service with CLIENT_PORT override.",
		check(repo) {
			const violations: string[] = [];
			const dockerfile = repo.read("docker/Dockerfile.client");
			const runtime = dockerfile.slice(dockerfile.lastIndexOf("FROM "));
			if (!runtime.includes("/app/client/dist")) {
				violations.push("Dockerfile runtime stage must copy client/dist");
			}
			if (/\bCOPY\b[^\n]*\bserver\b/.test(runtime)) {
				violations.push("Dockerfile runtime stage must not copy server");
			}
			const nginx = repo.read("docker/nginx.conf");
			if (!/listen\s+8080;/.test(nginx)) {
				violations.push("nginx.conf must listen on 8080");
			}
			if (
				!/location\s*=\s*\/healthz/.test(nginx) ||
				!/try_files\s+\$uri\s+\$uri\/\s+\/index\.html;/.test(nginx)
			) {
				violations.push("nginx.conf missing /healthz or SPA fallback");
			}
			const compose = repo.read("compose.yaml");
			if (!/^\s{2}client:\s*$/m.test(compose)) {
				violations.push("compose.yaml must define the client service");
			}
			if (
				/^\s{2}(?:db|database|api|server|postgres):\s*$/m.test(compose) ||
				/image:\s*postgres/i.test(compose)
			) {
				violations.push(
					"compose.yaml must stay client-only (no API/DB services)",
				);
			}
			// biome-ignore lint/suspicious/noTemplateCurlyInString: literal compose source
			if (!compose.includes('"${CLIENT_PORT:-8080}:8080"')) {
				violations.push(
					// biome-ignore lint/suspicious/noTemplateCurlyInString: literal compose source
					"compose.yaml must publish ${CLIENT_PORT:-8080}:8080",
				);
			}
			if (!compose.includes("VITE_SITE_URL")) {
				violations.push("compose.yaml must pass VITE_SITE_URL build arg");
			}
			return violations;
		},
		mutations: [
			{
				name: "copy the server into the runtime image",
				apply: (repo) => ({
					"docker/Dockerfile.client":
						repo.read("docker/Dockerfile.client") +
						"\n# mutation\nCOPY --from=builder /app/server /srv/server\n",
				}),
			},
			{
				name: "add a database service to compose",
				apply: (repo) => ({
					"compose.yaml":
						repo.read("compose.yaml") + "\n  db:\n    image: postgres:17\n",
				}),
			},
		],
	},
	{
		id: "arch.workspaces",
		source: "architecture.md / README",
		statement:
			"Bun workspaces + Turborepo + TypeScript + Biome with the standard scripts are configured.",
		check(repo) {
			const violations: string[] = [];
			const root = repo.json<{
				packageManager?: string;
				workspaces?: string[];
				scripts?: Record<string, string>;
			}>("package.json");
			if (!root.packageManager?.startsWith("bun@")) {
				violations.push("package.json must pin bun via packageManager");
			}
			for (const workspace of ["./server", "./client", "./shared"]) {
				if (!root.workspaces?.includes(workspace)) {
					violations.push(`package.json missing workspace ${workspace}`);
				}
			}
			for (const script of [
				"dev",
				"build",
				"lint",
				"type-check",
				"test",
				"check",
			]) {
				if (!root.scripts?.[script]) {
					violations.push(`package.json missing script ${script}`);
				}
			}
			const biome = repo.json<{
				formatter?: { indentStyle?: string };
				javascript?: { formatter?: { quoteStyle?: string } };
			}>("biome.json");
			if (biome.formatter?.indentStyle !== "tab") {
				violations.push("biome.json must format with tabs");
			}
			if (biome.javascript?.formatter?.quoteStyle !== "double") {
				violations.push("biome.json must use double quotes");
			}
			const turbo = repo.json<{ tasks?: Record<string, unknown> }>(
				"turbo.json",
			);
			for (const task of ["build", "dev", "lint", "type-check", "test"]) {
				if (!turbo.tasks?.[task]) {
					violations.push(`turbo.json missing task ${task}`);
				}
			}
			return violations;
		},
		mutations: [
			{
				name: "drop the client workspace",
				apply: (repo) => {
					const manifest = repo.json<Record<string, unknown>>("package.json");
					return {
						"package.json": `${JSON.stringify(
							{
								...manifest,
								workspaces: (manifest.workspaces as string[]).filter(
									(item) => item !== "./client",
								),
							},
							null,
							2,
						)}\n`,
					};
				},
			},
		],
	},
	{
		id: "arch.labels-source",
		source: "frontend-design.md § Implementation conventions",
		statement:
			"UI components render gender/tag/dimension labels through the label maps in types.ts instead of hardcoding them.",
		check(repo) {
			const violations: string[] = [];
			const escapeLabel = (value: string) =>
				value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
			const checkFiles = (
				files: string[],
				labels: string[],
				requiredImport: string,
			) => {
				const pattern = new RegExp(
					`(?:["'>]\\s*)(?:${labels.map(escapeLabel).join("|")})(?:\\s*["'<])`,
				);
				for (const file of files) {
					if (!repo.exists(file)) continue;
					if (pattern.test(repo.read(file))) {
						violations.push(
							`${file}: hardcoded label; import ${requiredImport}`,
						);
					}
				}
			};
			checkFiles(
				[
					"client/src/routes/about.tsx",
					"client/src/routes/index.tsx",
					"client/src/features/restrooms/directory/components/DimensionRatings.tsx",
					"client/src/features/restrooms/directory/components/RestroomCard.tsx",
				],
				["Cleanliness", "Smell", "Privacy", "Comfort", "Accessibility"],
				"DIMENSION_LABELS",
			);
			checkFiles(
				repo.clientTsx(),
				[
					"Men's",
					"Women's",
					"All-Gender",
					"Soap pump",
					"Vending machine",
					"Seat covers",
				],
				"GENDER_LABELS/TAG_LABELS",
			);
			return violations;
		},
		mutations: [
			{
				name: "hardcode a dimension label in a page",
				apply: (repo) => ({
					"client/src/routes/about.tsx": replaceOnce(
						repo.read("client/src/routes/about.tsx"),
						"<dt>{DIMENSION_LABELS[dimension]}</dt>",
						"<dt>Cleanliness</dt>",
					),
				}),
			},
		],
	},
	{
		id: "arch.seo-meta",
		source: "SEO / social embeds",
		statement:
			"The static shell ships complete description, Open Graph, Twitter, canonical, JSON-LD, 1200x630 OG image, apple touch icon, and build-time robots/sitemap generation.",
		check(repo) {
			const violations: string[] = [];
			const html = repo.read("client/index.html");
			const requiredSnippets: Array<[string, string]> = [
				['meta description', 'name="description"'],
				['robots meta', 'name="robots"'],
				['og:title', 'property="og:title"'],
				['og:description', 'property="og:description"'],
				['og:url', 'property="og:url"'],
				[
					'og:image',
					'property="og:image" content="__SITE_URL__/og-image.png"',
				],
				['og:image:width', 'property="og:image:width" content="1200"'],
				['og:image:height', 'property="og:image:height" content="630"'],
				['og:image:alt', 'property="og:image:alt"'],
				['twitter:card', 'name="twitter:card" content="summary_large_image"'],
				['twitter:title', 'name="twitter:title"'],
				['twitter:description', 'name="twitter:description"'],
				[
					'twitter:image',
					'name="twitter:image" content="__SITE_URL__/og-image.png"',
				],
				['twitter:image:alt', 'name="twitter:image:alt"'],
				[
					'canonical link',
					'<link rel="canonical" href="__SITE_URL__/" />',
				],
				['JSON-LD WebSite', '"@type":"WebSite"'],
			];
			for (const [name, needle] of requiredSnippets) {
				if (!html.includes(needle)) {
					violations.push(`index.html missing ${name}`);
				}
			}
			if (!html.includes("<noscript>")) {
				violations.push("index.html missing noscript fallback content");
			}
			for (const asset of [
				"client/public/og-image.svg",
				"client/public/og-image.png",
				"client/public/apple-touch-icon.png",
			]) {
				if (!repo.exists(asset)) {
					violations.push(`missing ${asset}`);
				}
			}
			const ogSvg = repo.exists("client/public/og-image.svg")
				? repo.read("client/public/og-image.svg")
				: "";
			if (!ogSvg.includes('viewBox="0 0 1200 630"')) {
				violations.push("og-image.svg must use a 1200x630 viewBox");
			}
			if (!ogSvg.includes("<title")) {
				violations.push("og-image.svg must expose a title");
			}
			const vite = repo.read("client/vite.config.ts");
			for (const needle of [
				"robots.txt",
				"sitemap.xml",
				"ABSOLUTE_URL_LINES",
				"VITE_SITE_URL",
			]) {
				if (!vite.includes(needle)) {
					violations.push(`vite.config.ts missing ${needle}`);
				}
			}
			const seo = repo.exists("client/src/lib/seo.ts")
				? repo.read("client/src/lib/seo.ts")
				: "";
			if (
				!seo.includes("applyRouteSeo") ||
				!seo.includes("og:title") ||
				!seo.includes('link[rel="canonical"]')
			) {
				violations.push("client/src/lib/seo.ts missing route SEO sync");
			}
			if (
				!repo
					.read("client/src/routes/__root.tsx")
					.includes("applyRouteSeo(pathname)")
			) {
				violations.push("__root.tsx must apply route SEO on navigation");
			}
			return violations;
		},
		mutations: [
			{
				name: "drop the OG image alt text",
				apply: (repo) => ({
					"client/index.html": replaceOnce(
						repo.read("client/index.html"),
						'\n    <meta\n      property="og:image:alt"\n      content="Restroom Radar cover sheet showing a sample rating card for Main All-Gender 3F at Mapúa Intramuros."\n    />',
						"",
					),
				}),
			},
			{
				name: "drop the Twitter image tag",
				apply: (repo) => ({
					"client/index.html": replaceOnce(
						repo.read("client/index.html"),
						'    <meta name="twitter:image" content="__SITE_URL__/og-image.png" />\n',
						"",
					),
				}),
			},
			{
				name: "use a non-1200x630 OG image canvas",
				apply: (repo) => ({
					"client/public/og-image.svg": replaceOnce(
						repo.read("client/public/og-image.svg"),
						'viewBox="0 0 1200 630"',
						'viewBox="0 0 1200 600"',
					),
				}),
			},
		],
	},
	{
		id: "arch.icon-imports",
		source: "README Icons",
		statement:
			"lucide-react is the icon source and icons inherit currentColor via CSS.",
		check(repo) {
			const violations: string[] = [];
			const clientManifest = repo.json<{
				dependencies?: Record<string, string>;
			}>("client/package.json");
			if (!clientManifest.dependencies?.["lucide-react"]) {
				violations.push("client/package.json must depend on lucide-react");
			}
			let iconUsage = 0;
			for (const file of repo.clientTsx()) {
				const source = repo.read(file);
				if (source.includes('from "lucide-react"')) {
					iconUsage += 1;
				}
			}
			if (iconUsage === 0) {
				violations.push("no component imports icons from lucide-react");
			}
			return violations;
		},
		mutations: [
			{
				name: "remove lucide-react dependency",
				apply: (repo) => {
					const manifest = repo.json<Record<string, unknown>>(
						"client/package.json",
					);
					const dependencies = {
						...(manifest.dependencies as Record<string, string>),
					};
					delete dependencies["lucide-react"];
					return {
						"client/package.json": `${JSON.stringify({ ...manifest, dependencies }, null, 2)}\n`,
					};
				},
			},
		],
	},
];
