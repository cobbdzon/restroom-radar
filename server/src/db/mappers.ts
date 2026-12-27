import { type Restroom, type RestroomRatings, RATING_DIMENSIONS } from "shared";
import type { buildings, restrooms } from "./schema";

export type BuildingRow = typeof buildings.$inferSelect;
export type RestroomRow = typeof restrooms.$inferSelect;

export function mapRatings(row: RestroomRow): RestroomRatings | null {
	if (row.reviewCount === 0) {
		return null;
	}
	const ratings = {} as RestroomRatings;
	for (const dimension of RATING_DIMENSIONS) {
		const value = row[dimension];
		if (value === null) {
			return null;
		}
		ratings[dimension] = value;
	}
	return ratings;
}

export function mapRestroom(row: RestroomRow, building: BuildingRow): Restroom {
	return {
		restroomId: row.restroomId,
		name: row.name,
		building: building.code,
		floor: row.floor,
		gender: row.gender,
		isPwdAccessible: row.isPwdAccessible,
		tags: row.tags,
		stallCount: row.stallCount,
		ratings: mapRatings(row),
		reviewCount: row.reviewCount,
	};
}
