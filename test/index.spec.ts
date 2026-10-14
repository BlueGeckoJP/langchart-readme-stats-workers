import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("worker", () => {
	it("responds to health checks", async () => {
		const response = await SELF.fetch("https://example.com/health");
		expect(response.status).toBe(200);
		expect(await response.text()).toBe("Health Check OK");
	});

	it("requires a username", async () => {
		const response = await SELF.fetch("https://example.com/");
		expect(response.status).toBe(400);
		expect(await response.text()).toBe("Username query parameter is required");
	});

	it("rejects invalid usernames", async () => {
		const response = await SELF.fetch("https://example.com/?username=-invalid-");
		expect(response.status).toBe(400);
		expect(await response.text()).toBe("Invalid username");
	});

	it("returns 404 for unknown paths", async () => {
		const response = await SELF.fetch("https://example.com/unknown");
		expect(response.status).toBe(404);
	});
});
