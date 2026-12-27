import { expect, test } from "bun:test";
import type { Restroom } from "shared";
import { seedRestrooms } from "../server/src/db/data/restrooms";
import { InMemoryRestroomRepository } from "../server/src/db/in-memory";
import { app } from "../server/src/index";

test("api.list: GET /restrooms returns Restroom[] contract", async () => {
	const response = await app.request("/restrooms");
	expect(response.status).toBe(200);
	expect(response.headers.get("content-type")).toContain("application/json");
	expect(response.headers.get("access-control-allow-origin")).toBe("*");
	const data = (await response.json()) as Restroom[];
	expect(data).toEqual(seedRestrooms);
});

test("api.detail: GET /restrooms/:id returns item or exact 404 message", async () => {
	const found = await app.request("/restrooms/WM301");
	expect(found.status).toBe(200);
	expect(await found.json()).toEqual(
		seedRestrooms.find((item) => item.restroomId === "WM301"),
	);
	const missing = await app.request("/restrooms/NOPE");
	expect(missing.status).toBe(404);
	expect(await missing.json()).toEqual({ message: "Restroom not found" });
});

test("api.repository: in-memory repo clones rows and rejects duplicate ids", async () => {
	const repo = new InMemoryRestroomRepository(seedRestrooms);
	const original = seedRestrooms[0];
	if (!original) throw new Error("seed dataset is empty");
	const listed = await repo.list();
	expect(listed).toEqual(seedRestrooms);
	const listedFirst = listed[0];
	if (!listedFirst) throw new Error("listed dataset is empty");
	listedFirst.name = "mutated outside";
	expect((await repo.getById(original.restroomId))?.name).toBe(original.name);
	const found = await repo.getById(original.restroomId);
	expect(found).toEqual(original);
	if (found) {
		found.name = "mutated found";
	}
	expect((await repo.getById(original.restroomId))?.name).toBe(original.name);
	await expect(repo.create(original)).rejects.toThrow(
		`Restroom already exists: ${original.restroomId}`,
	);
	const fresh: Restroom = {
		...original,
		restroomId: "MM101",
		name: "Main Test",
	};
	expect(await repo.create(fresh)).toEqual(fresh);
	expect(await repo.getById("MM101")).toEqual(fresh);
	expect(await repo.getById("missing")).toBeUndefined();
	expect(await new InMemoryRestroomRepository().list()).toEqual([]);
});
