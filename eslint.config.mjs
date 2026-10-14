// @ts-check
import eslint from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
	globalIgnores(["node_modules/", ".wrangler/", "coverage/", "worker-configuration.d.ts"]),
	eslint.configs.recommended,
	tseslint.configs.recommended,
	{
		files: ["src/**/*.{ts,tsx}", "test/**/*.{ts,tsx}"],
		extends: [tseslint.configs.recommendedTypeChecked],
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
	},
	eslintConfigPrettier,
);
