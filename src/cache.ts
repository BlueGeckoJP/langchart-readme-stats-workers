import { UPDATE_INTERVAL_SECONDS } from "./constants";

export type LanguageStats = Map<string, number>;

// GitHub usernames are case-insensitive, so normalize to avoid duplicate entries.
function cacheKey(username: string): string {
	return `languages:${username.toLowerCase()}`;
}

export async function getCachedLanguageStats(kv: KVNamespace, username: string): Promise<LanguageStats | null> {
	const record = await kv.get<Record<string, number>>(cacheKey(username), "json");
	return record ? new Map(Object.entries(record)) : null;
}

export async function setCachedLanguageStats(kv: KVNamespace, username: string, stats: LanguageStats): Promise<void> {
	// Map is not JSON-serializable, so store it as a plain object.
	await kv.put(cacheKey(username), JSON.stringify(Object.fromEntries(stats)), {
		expirationTtl: UPDATE_INTERVAL_SECONDS,
	});
}
