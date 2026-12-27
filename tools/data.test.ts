import { expect, test } from "bun:test";
import { getTableConfig } from "drizzle-orm/pg-core";
import { BUILDINGS, GENDERS, RATING_DIMENSIONS, RESTROOM_TAGS } from "shared";
import { DESIGN_SPEC } from "../client/src/design/spec";
import { BUILDING_META } from "../client/src/features/restrooms/buildingMeta";
import {
	buildingCounts,
	filterAndSort,
	isFilterActive,
	overallRating,
	resetFilters,
	tagCounts,
} from "../client/src/features/restrooms/directory/directoryLogic";
import {
	DEFAULT_DIRECTORY_SEARCH,
	parseDirectorySearch,
} from "../client/src/features/restrooms/directory/searchParams";
import { MOCK_RESTROOMS } from "../client/src/features/restrooms/mock";
import {
	DIMENSION_LABELS,
	GENDER_LABELS,
	TAG_LABELS,
} from "../client/src/features/restrooms/types";
import { seedRestrooms } from "../server/src/db/data/restrooms";
import {
	type BuildingRow,
	mapRatings,
	mapRestroom,
	type RestroomRow,
} from "../server/src/db/mappers";
import {
	buildingEnum,
	buildings,
	genderEnum,
	restrooms,
	tagEnum,
} from "../server/src/db/schema";
import { DATA_MUTATIONS, validateRestrooms } from "./lib/restroom-validator";

test("data.restroom-invariants: both datasets satisfy contract and campus ID scheme", () => {
	expect(validateRestrooms(MOCK_RESTROOMS)).toEqual([]);
	expect(validateRestrooms(seedRestrooms)).toEqual([]);
});

test("data.restroom-invariants: validator catches mutations", () => {
	for (const mutation of DATA_MUTATIONS) {
		const mutated = mutation.mutate(MOCK_RESTROOMS);
		expect(
			validateRestrooms(mutated).length,
			`validator missed mutation: ${mutation.name}`,
		).toBeGreaterThan(0);
	}
});

test("data.mock-server-parity: client mock and server seed are identical", () => {
	expect(MOCK_RESTROOMS).toEqual(seedRestrooms);
});

test("data.labels: label maps and dimension order match the design contract", () => {
	expect(GENDER_LABELS).toEqual(DESIGN_SPEC.labels.gender);
	expect(TAG_LABELS).toEqual(DESIGN_SPEC.labels.tag);
	expect(DIMENSION_LABELS).toEqual(DESIGN_SPEC.labels.dimension);
	expect([...RATING_DIMENSIONS]).toEqual([...DESIGN_SPEC.dimensionOrder]);
	expect(BUILDING_META).toEqual(DESIGN_SPEC.buildingMeta);
});

test("data.directory-filters: query, gender, PWD, building, tags, rating", () => {
	const byMain = filterAndSort(MOCK_RESTROOMS, {
		...DEFAULT_DIRECTORY_SEARCH,
		building: ["Main"],
	});
	expect(byMain.length).toBeGreaterThan(0);
	expect(byMain.every((item) => item.building === "Main")).toBe(true);

	const allGender = filterAndSort(MOCK_RESTROOMS, {
		...DEFAULT_DIRECTORY_SEARCH,
		gender: "all-gender",
	});
	expect(allGender.every((item) => item.gender === "all-gender")).toBe(true);

	const pwd = filterAndSort(MOCK_RESTROOMS, {
		...DEFAULT_DIRECTORY_SEARCH,
		pwd: true,
	});
	expect(pwd.every((item) => item.isPwdAccessible)).toBe(true);

	const tags = filterAndSort(MOCK_RESTROOMS, {
		...DEFAULT_DIRECTORY_SEARCH,
		tags: ["bidet", "vending"],
	});
	expect(
		tags.every(
			(item) => item.tags.includes("bidet") && item.tags.includes("vending"),
		),
	).toBe(true);

	const rated = filterAndSort(MOCK_RESTROOMS, {
		...DEFAULT_DIRECTORY_SEARCH,
		minRating: 4,
	});
	expect(
		rated.every((item) => item.ratings !== null && overallRating(item) >= 4),
	).toBe(true);

	const query = filterAndSort(MOCK_RESTROOMS, {
		...DEFAULT_DIRECTORY_SEARCH,
		q: "WM301",
	});
	expect(query.map((item) => item.restroomId)).toEqual(["WM301"]);
});

test("data.directory-sorting: unrated restrooms stay last; counts/reset/parse", () => {
	for (const sort of ["highest-rated", "lowest-rated"] as const) {
		const sorted = filterAndSort(MOCK_RESTROOMS, {
			...DEFAULT_DIRECTORY_SEARCH,
			sort,
		});
		const firstUnrated = sorted.findIndex((item) => item.ratings === null);
		const lastRated = sorted.findLastIndex((item) => item.ratings !== null);
		expect(firstUnrated).toBeGreaterThan(lastRated);
	}
	const byBuilding = filterAndSort(MOCK_RESTROOMS, {
		...DEFAULT_DIRECTORY_SEARCH,
		sort: "building-floor",
	});
	expect(byBuilding[0]?.building).toBe("Main");
	expect(buildingCounts(MOCK_RESTROOMS).Main).toBeGreaterThan(0);
	expect(tagCounts(MOCK_RESTROOMS).bidet).toBeGreaterThan(0);
	expect(isFilterActive(DEFAULT_DIRECTORY_SEARCH)).toBe(false);
	expect(isFilterActive({ ...DEFAULT_DIRECTORY_SEARCH, pwd: true })).toBe(true);
	expect(resetFilters()).toEqual({
		q: "",
		building: [],
		gender: "all",
		pwd: false,
		tags: [],
		minRating: 1,
	});
	expect(parseDirectorySearch({})).toEqual(DEFAULT_DIRECTORY_SEARCH);
	expect(
		parseDirectorySearch({
			building: "Main,West",
			tags: "bidet",
			minRating: "4",
			pwd: "true",
			gender: "female",
			sort: "highest-rated",
			q: "west",
		}),
	).toEqual({
		q: "west",
		sort: "highest-rated",
		building: ["Main", "West"],
		gender: "female",
		pwd: true,
		tags: ["bidet"],
		minRating: 4,
	});
	expect(
		parseDirectorySearch({
			building: "East",
			gender: "robot",
			sort: "random",
			minRating: "9",
		}),
	).toEqual(DEFAULT_DIRECTORY_SEARCH);
});

test("data.schema: Drizzle enums/columns/index match shared contract", () => {
	expect([...genderEnum.enumValues]).toEqual([...GENDERS]);
	expect([...tagEnum.enumValues]).toEqual([...RESTROOM_TAGS]);
	expect([...buildingEnum.enumValues]).toEqual([...BUILDINGS]);
	const config = getTableConfig(restrooms);
	expect(config.columns.map((column) => column.name)).toEqual([
		"restroom_id",
		"name",
		"building_id",
		"floor",
		"gender",
		"is_pwd_accessible",
		"tags",
		"stall_count",
		"review_count",
		"cleanliness",
		"smell",
		"privacy",
		"comfort",
		"accessibility",
	]);
	const ratingConfig = (
		config.columns.find((column) => column.name === "cleanliness") as
			| { config?: { precision?: number; scale?: number } }
			| undefined
	)?.config;
	expect(ratingConfig?.precision).toBe(2);
	expect(ratingConfig?.scale).toBe(1);
	expect(
		config.columns.find((column) => column.name === "name")?.isUnique,
	).toBe(false);
	expect(
		config.indexes.some(
			(index) =>
				index.config.name === "restrooms_tags_idx" &&
				index.config.method === "gin",
		),
	).toBe(true);
	expect(config.checks.map((check) => check.name)).toContain(
		"restrooms_ratings_presence_check",
	);
	expect(
		getTableConfig(buildings).columns.map((column) => column.name),
	).toEqual(["id", "code", "name"]);
});

test("data.mappers: flat DB rows map to nested Restroom and ratings null rules", () => {
	const sample = seedRestrooms[0];
	if (!sample) throw new Error("seed dataset is empty");
	const row: RestroomRow = {
		restroomId: sample.restroomId,
		name: sample.name,
		buildingId: 1,
		floor: sample.floor,
		gender: sample.gender,
		isPwdAccessible: sample.isPwdAccessible,
		tags: sample.tags,
		stallCount: sample.stallCount,
		reviewCount: sample.reviewCount,
		cleanliness: sample.ratings?.cleanliness ?? null,
		smell: sample.ratings?.smell ?? null,
		privacy: sample.ratings?.privacy ?? null,
		comfort: sample.ratings?.comfort ?? null,
		accessibility: sample.ratings?.accessibility ?? null,
	};
	const building: BuildingRow = {
		id: 1,
		code: sample.building,
		name: BUILDING_META[sample.building].label,
	};
	expect(mapRestroom(row, building)).toEqual(sample);
	const unrated = seedRestrooms.find((item) => item.reviewCount === 0);
	if (!unrated) throw new Error("seed dataset has no unrated restroom");
	const unratedRow: RestroomRow = {
		...row,
		restroomId: unrated.restroomId,
		reviewCount: 0,
		cleanliness: null,
		smell: null,
		privacy: null,
		comfort: null,
		accessibility: null,
	};
	expect(mapRatings(unratedRow)).toBeNull();
	expect(mapRestroom(unratedRow, building).ratings).toBeNull();
});
