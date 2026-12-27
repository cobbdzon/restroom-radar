/**
 * Executable design contract. Tests in `tools/` compare CSS, TSX, and data
 * against these values; `docs/frontend-design.md` keeps only the rationale.
 */
export const DESIGN_SPEC = {
	fonts: {
		display: '"Barlow Condensed", "Arial Narrow", sans-serif',
		body: '"Overpass", "Helvetica Neue", Arial, sans-serif',
		mono: '"IBM Plex Mono", "SFMono-Regular", Consolas, monospace',
	},
	googleFontsUrl:
		"https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&family=Overpass:wght@400;500;600;700&display=swap",
	tokens: {
		"--font-display": '"Barlow Condensed", "Arial Narrow", sans-serif',
		"--font-body": '"Overpass", "Helvetica Neue", Arial, sans-serif',
		"--font-mono": '"IBM Plex Mono", "SFMono-Regular", Consolas, monospace',
		"--tile": "light-dark(#f0efe9, #0d1519)",
		"--plate": "light-dark(#fbfaf5, #142026)",
		"--plate-2": "light-dark(#e5e7e2, #1c2c33)",
		"--ink": "light-dark(#15242c, #e7ecea)",
		"--muted": "light-dark(#47565d, #b8c5c9)",
		"--line": "light-dark(#c1cac9, #2c3d45)",
		"--line-strong": "light-dark(#15242c, #dbe5e2)",
		"--accent": "light-dark(#a6192e, #ff8f9b)",
		"--accent-strong": "light-dark(#7d1122, #ffc4ca)",
		"--on-accent": "light-dark(#fbfaf5, #1a0608)",
		"--fault": "light-dark(#b03a2e, #ef7a6b)",
		"--fault-soft": "light-dark(#f3e2dd, #3a211d)",
		"--panel": "light-dark(#12262f, #091216)",
		"--panel-2": "light-dark(#1a343f, #0f1d23)",
		"--on-panel": "#edf2f1",
		"--on-panel-muted": "#a5b6bb",
		"--on-building": "#fbfaf5",
		"--accent-on-panel": "#ff9aa5",
		"--building-main": "#a6192e",
		"--building-north": "#2b5b84",
		"--building-south": "#8c5e00",
		"--building-west": "#2f6b4f",
		"--score-high": "var(--building-west)",
		"--score-mid": "var(--building-south)",
		"--score-low": "var(--building-main)",
		"--scrim": "light-dark(oklch(0 0 0 / 0.45), oklch(0 0 0 / 0.65))",
		"--focus": "light-dark(#a6192e, #ff9aa5)",
		"--radius": "0px",
		"--line-hair": "1px",
		"--line-mid": "2px",
		"--line-heavy": "4px",
		"--shadow-hard": "3px 3px 0 var(--line)",
		"--grid-line": "color-mix(in srgb, var(--ink) 5.5%, transparent)",
		"--grid-line-major": "color-mix(in srgb, var(--ink) 9%, transparent)",
		"--space-xs": "0.25rem",
		"--space-sm": "0.5rem",
		"--space-md": "1rem",
		"--space-lg": "1.5rem",
	},
	gridBackground: {
		minorPx: 48,
		majorPx: 240,
		minorMix: 5.5,
		majorMix: 9,
	},
	minFontSizeRem: 0.5625,
	maxContentWidthRem: 76,
	breakpointsRem: [70, 63.999, 62, 60, 48, 40, 36, 34] as const,
	pageTitles: [
		"Restroom Radar — Campus restroom ratings at Mapúa Intramuros",
		"Restroom Directory — Restroom Radar",
		"About — Restroom Radar",
		"Contact — Restroom Radar",
	] as const,
	ratingScale: { min: 1, max: 5, step: 0.5 } as const,
	scoreTiers: { high: 4, mid: 3 } as const,
	buildingMeta: {
		Main: { label: "Main Building", short: "Main", color: "var(--building-main)" },
		North: { label: "North Building", short: "North", color: "var(--building-north)" },
		South: { label: "South Building", short: "South", color: "var(--building-south)" },
		West: { label: "West Building", short: "West", color: "var(--building-west)" },
	},
	labels: {
		gender: {
			male: "Men's",
			female: "Women's",
			"all-gender": "All-Gender",
		},
		tag: {
			soapPump: "Soap pump",
			vending: "Vending machine",
			bidet: "Bidet",
			seatCover: "Seat covers",
		},
		dimension: {
			cleanliness: "Cleanliness",
			smell: "Smell",
			privacy: "Privacy",
			comfort: "Comfort",
			accessibility: "Accessibility",
		},
	},
	dimensionOrder: [
		"cleanliness",
		"smell",
		"privacy",
		"comfort",
		"accessibility",
	] as const,
	typeScale: {
		"index.module.css": {
			".headline": {
				"font-size": "clamp(3.8rem, 8.5vw, 7.5rem)",
				"line-height": "0.84",
			},
			".sectionHead h2": {
				"font-size": "clamp(2.25rem, 4vw, 3.25rem)",
				"line-height": "0.95",
			},
		},
		"titleBlock.module.css": {
			".title": {
				"font-size": "clamp(3rem, 6.5vw, 5.75rem)",
				"line-height": "0.86",
			},
		},
		"restroomCard.module.css": {
			".cardTitle": { "font-size": "1.4rem", "line-height": "1.05" },
		},
	},
	layout: {
		"page.module.css": {
			".layout": {
				"grid-template-columns": "minmax(0, 1.5fr) minmax(17rem, 0.7fr)",
			},
		},
		"filterSidebar.module.css": {
			".sidebar": {
				width: "18rem",
				top: "calc(4.5rem + 1.5rem)",
			},
		},
		"directory.module.css": {
			".grid": {
				"grid-template-columns": "repeat(auto-fill, minmax(17.25rem, 1fr))",
			},
			".emptyState": {
				"border-left": "var(--line-heavy) solid var(--accent)",
			},
			".busy": { opacity: "0.55", transition: "opacity 0.15s ease" },
		},
		"footer.module.css": {
			".inner": { "grid-template-columns": "1.6fr repeat(3, 1fr)" },
			".footer": {
				"border-top": "var(--line-heavy) solid var(--ink)",
				"background-color": "var(--panel)",
			},
		},
		"TopBar.module.css": {
			".topbar": {
				height: "4.5rem",
				"background-color": "var(--tile)",
				"border-top": "var(--line-mid) solid var(--line-strong)",
				"border-bottom": "var(--line-hair) solid var(--line-strong)",
			},
		},
	},
	typography: {
		headingWeight: 700,
		bodyLineHeightMin: 1.55,
		bodyLineHeightMax: 1.7,
	},
	transitionSeconds: { min: 0.12, max: 0.25 },
	pressScale: { min: 0.92, max: 0.99 },
	allowedTransitionProperties: [
		"color",
		"background",
		"background-color",
		"border",
		"border-color",
		"opacity",
		"transform",
		"translate",
		"scale",
	],
	allowedAnimationSeconds: [0.18, 1.4],
	allowedMotionEasing: "ease",
} as const;

export type DimensionName = (typeof DESIGN_SPEC.dimensionOrder)[number];
