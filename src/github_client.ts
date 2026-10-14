import type { LanguageStats } from "./cache";

type LanguageQueryResponse = {
	data?: {
		user: {
			repositories: {
				nodes: Array<{
					languages: {
						edges: Array<{
							size: number;
							node: {
								name: string;
							};
						}>;
					};
				}>;
			};
		} | null;
	};
	errors?: Array<{
		type?: string;
		message: string;
		locations?: Array<{ line: number; column: number }>;
		path?: string[];
	}>;
};

export class UserNotFoundError extends Error {
	constructor(username: string) {
		super(`GitHub user not found: ${username}`);
		this.name = "UserNotFoundError";
	}
}

const languageQuery = `
  query ($login: String!) {
    user(login: $login) {
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
        nodes {
          languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
            edges {
              size
              node {
                name
              }
            }
          }
        }
      }
    }
  }
`;

export async function fetchLanguageStats(username: string, token: string): Promise<LanguageStats> {
	const response = await fetch("https://api.github.com/graphql", {
		method: "POST",
		body: JSON.stringify({
			query: languageQuery,
			variables: { login: username },
		}),
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${token}`,
			// GitHub rejects API requests without a User-Agent, and Workers' fetch does not set one.
			"User-Agent": "langchart-readme-stats",
		},
	});

	if (!response.ok) {
		const responseText = await response.text().catch(() => "");
		const errorData = responseText.length <= 300 ? responseText : `${responseText.slice(0, 300)}...`;
		throw new Error(`GitHub API error: ${errorData}`);
	}

	const result = await response.json<LanguageQueryResponse>();

	if (result.errors?.some((err) => err.type === "NOT_FOUND")) {
		throw new UserNotFoundError(username);
	}

	if (result.errors) {
		const errorMessages = result.errors.map((err) => err.message).join("; ");
		throw new Error(`GitHub API returned errors: ${errorMessages}`);
	}

	if (!result.data) {
		throw new Error("GitHub API returned no data");
	}

	if (!result.data.user) {
		throw new UserNotFoundError(username);
	}

	const languageStats: LanguageStats = new Map();

	for (const repo of result.data.user.repositories.nodes) {
		for (const langEdge of repo.languages.edges) {
			const langName = langEdge.node.name;
			languageStats.set(langName, (languageStats.get(langName) ?? 0) + langEdge.size);
		}
	}

	return languageStats;
}
