import {
	BUILDINGS,
	GENDERS,
	RATING_DIMENSIONS,
	RESTROOM_TAGS,
	type Restroom,
} from "shared";
import { DESIGN_SPEC } from "../../client/src/design/spec";

const BUILDING_CODE: Record<string, string> = {
	Main: "M",
	North: "N",
	South: "S",
	West: "W",
};
const GENDER_CODE: Record<string, string> = {
	male: "M",
	female: "F",
	"all-gender": "A",
};

export function validateRestrooms(restroomsInput: Restroom[]): string[] {
	const violations: string[] = [];
	const ids = new Set<string>();
	for (const restroom of restroomsInput) {
		const id = restroom.restroomId;
		if (ids.has(id)) {
			violations.push(`duplicate restroomId ${id}`);
		}
		ids.add(id);
		const idMatch = id.match(/^([MNSW])([MFA])([1-6])(\d{2})$/);
		if (!idMatch) {
			violations.push(`${id}: restroomId must match campus scheme BGFNN`);
		} else {
			if (BUILDING_CODE[restroom.building] !== idMatch[1]) {
				violations.push(
					`${id}: building ${restroom.building} disagrees with code`,
				);
			}
			if (GENDER_CODE[restroom.gender] !== idMatch[2]) {
				violations.push(`${id}: gender ${restroom.gender} disagrees with code`);
			}
			if (restroom.floor !== Number(idMatch[3])) {
				violations.push(`${id}: floor ${restroom.floor} disagrees with code`);
			}
		}
		if (!BUILDINGS.includes(restroom.building)) {
			violations.push(`${id}: unknown building ${restroom.building}`);
		}
		if (!GENDERS.includes(restroom.gender)) {
			violations.push(`${id}: unknown gender ${restroom.gender}`);
		}
		if (
			!Number.isInteger(restroom.floor) ||
			restroom.floor < 1 ||
			restroom.floor > 6
		) {
			violations.push(`${id}: floor must be an integer 1–6`);
		}
		if (
			!Number.isInteger(restroom.stallCount) ||
			restroom.stallCount < 0 ||
			!Number.isInteger(restroom.reviewCount) ||
			restroom.reviewCount < 0
		) {
			violations.push(`${id}: counts must be non-negative integers`);
		}
		if (new Set(restroom.tags).size !== restroom.tags.length) {
			violations.push(`${id}: duplicate tags`);
		}
		for (const tag of restroom.tags) {
			if (!RESTROOM_TAGS.includes(tag)) {
				violations.push(`${id}: unknown tag ${tag}`);
			}
		}
		if (restroom.reviewCount === 0) {
			if (restroom.ratings !== null) {
				violations.push(`${id}: zero reviews must have null ratings`);
			}
		} else if (restroom.ratings === null) {
			violations.push(`${id}: reviews exist, so ratings cannot be null`);
		} else {
			const keys = Object.keys(restroom.ratings).sort();
			const expectedKeys = [...RATING_DIMENSIONS].sort();
			if (JSON.stringify(keys) !== JSON.stringify(expectedKeys)) {
				violations.push(
					`${id}: ratings must contain exactly ${expectedKeys.join(", ")}`,
				);
			}
			for (const dimension of RATING_DIMENSIONS) {
				const value = restroom.ratings[dimension];
				if (
					typeof value !== "number" ||
					value < DESIGN_SPEC.ratingScale.min ||
					value > DESIGN_SPEC.ratingScale.max ||
					(value * 2) % 1 !== 0
				) {
					violations.push(
						`${id}: ${dimension}=${String(value)} must be a 0.5 step in 1–5`,
					);
				}
			}
		}
	}
	return violations;
}

export const DATA_MUTATIONS: Array<{
	name: string;
	mutate: (data: Restroom[]) => Restroom[];
}> = [
	{
		name: "break a campus ID code",
		mutate: (data) => {
			const copy = structuredClone(data);
			const first = copy[0];
			if (!first) throw new Error("empty dataset");
			first.restroomId = "XX999";
			return copy;
		},
	},
	{
		name: "use a non-half rating step",
		mutate: (data) => {
			const copy = structuredClone(data);
			const ratings = copy[0]?.ratings;
			if (!ratings) throw new Error("first restroom has no ratings");
			ratings.cleanliness = 4.2;
			return copy;
		},
	},
	{
		name: "invent ratings when reviews are zero",
		mutate: (data) => {
			const copy = structuredClone(data);
			const target = copy.find((item) => item.reviewCount === 0);
			const source = data[0]?.ratings;
			if (!target || !source) throw new Error("fixture missing ratings target");
			target.ratings = { ...source };
			return copy;
		},
	},
	{
		name: "duplicate a tag",
		mutate: (data) => {
			const copy = structuredClone(data);
			const first = copy[0];
			if (!first) throw new Error("empty dataset");
			first.tags = ["bidet", "bidet"];
			return copy;
		},
	},
];
