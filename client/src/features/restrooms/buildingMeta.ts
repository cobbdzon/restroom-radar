import type { Building } from "./types";

/**
 * Fixed colours from the campus map legend. Each building keeps one colour
 * wherever it appears — quick-find rows, filter chips, and door plates — so
 * the directory can be scanned by place as well as by name.
 */
export const BUILDING_META: Record<
	Building,
	{ label: string; color: string; short: string }
> = {
	Main: { label: "Main Building", short: "Main", color: "var(--building-main)" },
	North: { label: "North Building", short: "North", color: "var(--building-north)" },
	South: { label: "South Building", short: "South", color: "var(--building-south)" },
	West: { label: "West Building", short: "West", color: "var(--building-west)" },
};
