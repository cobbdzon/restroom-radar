import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

/**
 * Stand-in for the env-driven site origin. `transformIndexHtml` swaps in
 * VITE_SITE_URL (no trailing slash) when set; when blank it drops tags that
 * require an absolute URL (og:url, canonical, JSON-LD) and leaves root-relative
 * asset URLs such as /og-image.png intact for local or demo builds.
 */
const SITE_URL_TOKEN = "__SITE_URL__";
const ABSOLUTE_URL_LINES = [
	/^\s*<meta property="og:url"[^>]*__SITE_URL__[^>]*\/>\s*$/gm,
	/^\s*<link rel="canonical"[^>]*__SITE_URL__[^>]*\/>\s*$/gm,
];
const JSON_LD_SCRIPT = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/;
const SEO_ROUTES = ["", "directory", "about", "contact"] as const;

function resolveSiteUrl(mode: string): string {
	const env = loadEnv(mode, process.cwd(), "");
	return env.VITE_SITE_URL?.replace(/\/+$/, "") ?? "";
}

function robotsTxt(siteUrl: string): string {
	return siteUrl
		? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
		: "User-agent: *\nAllow: /\n";
}

function sitemapXml(siteUrl: string): string {
	const urls = SEO_ROUTES.map((route) => {
		const loc = route ? `${siteUrl}/${route}` : `${siteUrl}/`;
		return `  <url><loc>${loc}</loc></url>`;
	}).join("\n");
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function injectSeoMeta(): Plugin {
	let mode = "production";
	return {
		name: "restroom-radar:seo-meta",
		configResolved(config) {
			mode = config.mode;
		},
		transformIndexHtml(html) {
			const siteUrl = resolveSiteUrl(mode);
			if (siteUrl) {
				return html.replaceAll(SITE_URL_TOKEN, siteUrl);
			}
			let stripped = html;
			for (const pattern of ABSOLUTE_URL_LINES) {
				stripped = stripped.replace(pattern, "");
			}
			const jsonLd = stripped.match(JSON_LD_SCRIPT);
			if (jsonLd) {
				try {
					const data = JSON.parse(jsonLd[1].replaceAll(SITE_URL_TOKEN, ""));
					delete data.url;
					delete data.potentialAction;
					stripped = stripped.replace(
						JSON_LD_SCRIPT,
						`<script type="application/ld+json">${JSON.stringify(data)}</script>`,
					);
				} catch {
					// Leave malformed structured data untouched for the rule check to flag.
				}
			}
			return stripped.replaceAll(SITE_URL_TOKEN, "");
		},
	};
}

function seoFiles(): Plugin {
	let siteUrl = "";
	return {
		name: "restroom-radar:seo-files",
		configResolved(config) {
			siteUrl = resolveSiteUrl(config.mode);
		},
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				if (req.url === "/robots.txt") {
					res.setHeader("Content-Type", "text/plain; charset=utf-8");
					res.end(robotsTxt(siteUrl));
					return;
				}
				if (siteUrl && req.url === "/sitemap.xml") {
					res.setHeader("Content-Type", "application/xml; charset=utf-8");
					res.end(sitemapXml(siteUrl));
					return;
				}
				next();
			});
		},
		generateBundle() {
			this.emitFile({
				type: "asset",
				fileName: "robots.txt",
				source: robotsTxt(siteUrl),
			});
			if (siteUrl) {
				this.emitFile({
					type: "asset",
					fileName: "sitemap.xml",
					source: sitemapXml(siteUrl),
				});
			}
		},
	};
}

export default defineConfig({
	plugins: [
		// Please make sure that '@tanstack/router-plugin' is passed before '@vitejs/plugin-react'
		tanstackRouter({
			target: "react",
			autoCodeSplitting: true,
		}),
		react(),
		injectSeoMeta(),
		seoFiles(),
	],
});
