export type RouteSeo = {
	title: string;
	description: string;
};

export const DEFAULT_SEO: RouteSeo = {
	title: "Restroom Radar — Campus restroom ratings at Mapúa Intramuros",
	description:
		"Student ratings for every restroom at Mapúa University, Intramuros. Check the building, floor, amenities, PWD access, and what you're walking into.",
};

const ROUTE_SEO: Record<string, RouteSeo> = {
	"/": DEFAULT_SEO,
	"/directory": {
		title: "Restroom Directory — Restroom Radar",
		description:
			"Filter every restroom at Mapúa University Intramuros by building, gender, amenities, PWD access, and student rating.",
	},
	"/about": {
		title: "About — Restroom Radar",
		description:
			"How Restroom Radar rates restrooms at Mapúa Intramuros by cleanliness, smell, privacy, comfort, and accessibility.",
	},
	"/contact": {
		title: "Contact — Restroom Radar",
		description:
			"Report a missing restroom, changed fixture, or closed stall at Mapúa Intramuros through GitHub issues.",
	},
};

export function seoForPath(pathname: string): RouteSeo {
	const route = ROUTE_SEO[pathname];
	if (route) {
		return route;
	}
	if (pathname.startsWith("/restroom/")) {
		const restroomId = decodeURIComponent(
			pathname.slice("/restroom/".length),
		);
		return {
			title: `Restroom ${restroomId} — Restroom Radar`,
			description: `Details, amenities, accessibility, and student ratings for restroom ${restroomId} at Mapúa Intramuros.`,
		};
	}
	return DEFAULT_SEO;
}

function siteOrigin(): string {
	const configured = import.meta.env.VITE_SITE_URL?.replace(/\/+$/, "");
	if (configured) {
		return configured;
	}
	return window.location.origin;
}

function setMeta(
	attribute: "name" | "property",
	key: string,
	content: string,
) {
	let element = document.head.querySelector<HTMLMetaElement>(
		`meta[${attribute}="${key}"]`,
	);
	if (!element) {
		element = document.createElement("meta");
		element.setAttribute(attribute, key);
		document.head.appendChild(element);
	}
	element.setAttribute("content", content);
}

export function applyRouteSeo(pathname: string) {
	if (typeof document === "undefined") {
		return;
	}
	const seo = seoForPath(pathname);
	const origin = siteOrigin();
	const url = `${origin}${pathname === "/" ? "/" : pathname}`;
	const image = `${origin}/og-image.png`;

	document.title = seo.title;
	setMeta("name", "description", seo.description);
	setMeta("property", "og:title", seo.title);
	setMeta("property", "og:description", seo.description);
	setMeta("property", "og:url", url);
	setMeta("property", "og:image", image);
	setMeta("name", "twitter:title", seo.title);
	setMeta("name", "twitter:description", seo.description);
	setMeta("name", "twitter:image", image);

	let canonical = document.querySelector<HTMLLinkElement>(
		'link[rel="canonical"]',
	);
	if (!canonical) {
		canonical = document.createElement("link");
		canonical.rel = "canonical";
		document.head.appendChild(canonical);
	}
	canonical.href = url;
}
