import { describe, expect, it } from "vitest";
import { sanitizeSizeParam, sanitizeUsername } from "../src/sanitize_utils";

describe("sanitizeSizeParam", () => {
	it("uses defaults when params are missing", () => {
		expect(sanitizeSizeParam(null, null)).toEqual([480, undefined]);
	});

	it("accepts values within range", () => {
		expect(sanitizeSizeParam("500", "400")).toEqual([500, 400]);
	});

	it("falls back to defaults for invalid or out-of-range values", () => {
		expect(sanitizeSizeParam("abc", "99")).toEqual([480, undefined]);
		expect(sanitizeSizeParam("2001", "-1")).toEqual([480, undefined]);
	});
});

describe("sanitizeUsername", () => {
	it("accepts valid usernames", () => {
		expect(sanitizeUsername("BlueGeckoJP")).toBe("BlueGeckoJP");
		expect(sanitizeUsername("a")).toBe("a");
		expect(sanitizeUsername("  foo-bar  ")).toBe("foo-bar");
	});

	it("rejects invalid usernames", () => {
		expect(sanitizeUsername("")).toBeNull();
		expect(sanitizeUsername("-foo")).toBeNull();
		expect(sanitizeUsername("foo-")).toBeNull();
		expect(sanitizeUsername("foo/bar")).toBeNull();
		expect(sanitizeUsername("a".repeat(40))).toBeNull();
	});
});
