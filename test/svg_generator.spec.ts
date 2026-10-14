import { describe, expect, it } from "vitest";
import { generateSVG } from "../src/svg_generator";

describe("generateSVG", () => {
	it("renders an SVG", async () => {
		const svg = await generateSVG({
			username: "TEST",
			languages: new Map([
				["TypeScript", 300],
				["Rust", 100],
			]),
			width: 360,
			height: 320,
		});
		expect(svg.startsWith("<svg")).toBe(true);
	});
});
