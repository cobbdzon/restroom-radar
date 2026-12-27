import { sql } from "drizzle-orm";
import {
	boolean,
	check,
	index,
	integer,
	numeric,
	pgEnum,
	pgTable,
	serial,
	text,
} from "drizzle-orm/pg-core";
import { BUILDINGS, GENDERS, RESTROOM_TAGS } from "shared";

export const buildingEnum = pgEnum("building", BUILDINGS);
export const genderEnum = pgEnum("gender", GENDERS);
export const tagEnum = pgEnum("tag", RESTROOM_TAGS);

/** Fixed Mapúa Intramuros building taxonomy. */
export const buildings = pgTable("buildings", {
	id: serial("id").primaryKey(),
	code: buildingEnum("code").notNull().unique(),
	name: text("name").notNull().unique(),
});

const ratingColumn = (name: string) =>
	numeric(name, { precision: 2, scale: 1, mode: "number" });

export const restrooms = pgTable(
	"restrooms",
	{
		restroomId: text("restroom_id").primaryKey(),
		name: text("name").notNull(),
		buildingId: integer("building_id")
			.notNull()
			.references(() => buildings.id),
		floor: integer("floor").notNull(),
		gender: genderEnum("gender").notNull(),
		isPwdAccessible: boolean("is_pwd_accessible").notNull().default(false),
		tags: tagEnum("tags").array().notNull().default(sql`'{}'::tag[]`),
		stallCount: integer("stall_count").notNull().default(0),
		reviewCount: integer("review_count").notNull().default(0),
		cleanliness: ratingColumn("cleanliness"),
		smell: ratingColumn("smell"),
		privacy: ratingColumn("privacy"),
		comfort: ratingColumn("comfort"),
		accessibility: ratingColumn("accessibility"),
	},
	(t) => [
		index("restrooms_tags_idx").using("gin", t.tags),
		check("restrooms_floor_check", sql`${t.floor} between 1 and 6`),
		check("restrooms_stall_count_check", sql`${t.stallCount} >= 0`),
		check("restrooms_review_count_check", sql`${t.reviewCount} >= 0`),
		check(
			"restrooms_rating_range_check",
			sql`(${t.cleanliness} is null or ${t.cleanliness} between 1 and 5)
				and (${t.smell} is null or ${t.smell} between 1 and 5)
				and (${t.privacy} is null or ${t.privacy} between 1 and 5)
				and (${t.comfort} is null or ${t.comfort} between 1 and 5)
				and (${t.accessibility} is null or ${t.accessibility} between 1 and 5)`,
		),
		check(
			"restrooms_ratings_presence_check",
			sql`(
				${t.reviewCount} = 0
				and ${t.cleanliness} is null
				and ${t.smell} is null
				and ${t.privacy} is null
				and ${t.comfort} is null
				and ${t.accessibility} is null
			) or (
				${t.reviewCount} > 0
				and ${t.cleanliness} is not null
				and ${t.smell} is not null
				and ${t.privacy} is not null
				and ${t.comfort} is not null
				and ${t.accessibility} is not null
			)`,
		),
	],
);
