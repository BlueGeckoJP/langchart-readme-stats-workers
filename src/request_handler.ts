import { getCachedLanguageStats, setCachedLanguageStats, type LanguageStats } from "./cache";
import { fetchLanguageStats, UserNotFoundError } from "./github_client";
import { sanitizeSizeParam, sanitizeUsername } from "./sanitize_utils";
import { generateSVG } from "./svg_generator";

const SVG_CACHE_CONTROL = "public, max-age=3600, s-maxage=3600";

async function getLanguageStats(username: string, env: Env, ctx: ExecutionContext): Promise<LanguageStats> {
	const cached = await getCachedLanguageStats(env.CACHE, username);
	if (cached) {
		return cached;
	}

	const stats = await fetchLanguageStats(username, env.GITHUB_TOKEN);
	ctx.waitUntil(
		setCachedLanguageStats(env.CACHE, username, stats).catch((error: unknown) => {
			console.error(`Error caching language stats for user ${username}:`, error);
		}),
	);
	return stats;
}

async function handleStatsRequest(url: URL, env: Env, ctx: ExecutionContext): Promise<Response> {
	const username = url.searchParams.get("username");
	if (!username) {
		return new Response("Username query parameter is required", { status: 400 });
	}

	const [width, height] = sanitizeSizeParam(url.searchParams.get("width"), url.searchParams.get("height"));

	const sanitizedUsername = sanitizeUsername(username);
	if (!sanitizedUsername) {
		return new Response("Invalid username", { status: 400 });
	}

	let stats: LanguageStats;
	try {
		stats = await getLanguageStats(sanitizedUsername, env, ctx);
	} catch (error) {
		if (error instanceof UserNotFoundError) {
			return new Response("User not found", { status: 404 });
		}
		console.error(`Error fetching language stats for user ${sanitizedUsername}:`, error);
		return new Response("Failed to fetch language statistics", { status: 500 });
	}

	let svg: string;
	try {
		svg = await generateSVG({
			username: sanitizedUsername.toUpperCase(),
			languages: stats,
			width,
			height,
		});
	} catch (error) {
		console.error(`Error generating SVG for user ${sanitizedUsername}:`, error);
		return new Response("Failed to generate SVG", { status: 500 });
	}

	return new Response(svg, {
		status: 200,
		headers: {
			"Content-Type": "image/svg+xml",
			"Cache-Control": SVG_CACHE_CONTROL,
		},
	});
}

export async function handleRequest(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
	const url = new URL(request.url);
	const path = url.pathname;

	console.log(`Received request: ${request.method} ${path}`);

	if (path === "/health" && request.method === "GET") {
		return new Response("Health Check OK", { status: 200 });
	}

	if (path === "/" && request.method === "GET") {
		return handleStatsRequest(url, env, ctx);
	}

	return new Response("Not Found", { status: 404 });
}
