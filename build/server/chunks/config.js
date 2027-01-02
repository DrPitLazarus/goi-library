import { d as env_invalid } from "./server-errors.js";
// node_modules/.pnpm/@sveltejs+kit@3.5.3_@svelte_b07e199555e16786e5beef132ce9fa5f/node_modules/@sveltejs/kit/src/exports/env/index.js
/** @import { StandardSchemaV1 } from '@standard-schema/spec' */
/** @import { DefinedEnvVars, EnvVarConfig } from '@sveltejs/kit/env' */
/**
* Utility for defining [environment variables](https://svelte.dev/docs/kit/environment-variables),
* which are made available via `$app/env/public` and `$app/env/private`.
*
* @example
* ```js
* import { defineEnvVars } from '@sveltejs/kit/env';
* import * as v from 'valibot';
*
* export const variables = defineEnvVars({
* 	API_URL: {
* 		schema: v.pipe(v.string(), v.url())
* 	},
* 	PORT: {
* 		schema: (value) => {
* 			if (value === undefined) return 3000;
* 			const port = Number(value);
* 			if (!Number.isInteger(port)) throw new Error('PORT must be an integer');
* 			return port;
* 		}
* 	}
* });
* ```
*
* @template {Record<string, EnvVarConfig<any>>} T
* @param {T} variables
* @returns {DefinedEnvVars<T>}
*/
function defineEnvVars(variables) {
	/** @type {Record<string, EnvVarConfig<any>>} */
	const normalized = {};
	for (const [name, config] of Object.entries(variables)) normalized[name] = typeof config.schema === "function" && !("~standard" in config.schema) ? {
		...config,
		schema: normalize_env_schema(config.schema)
	} : config;
	return normalized;
}
/**
* @param {(value: string | undefined) => any} fn
* @returns {StandardSchemaV1<string | undefined, any>}
*/
function normalize_env_schema(fn) {
	return { "~standard": { validate(value) {
		let result;
		try {
			result = fn(value);
		} catch (error) {
			return { issues: [{ message: error instanceof Error ? error.message || "Invalid value" : String(error) }] };
		}
		if (result instanceof Promise) return result;
		return { value: result };
	} } };
}
// src/env.ts
var variables = defineEnvVars({
	DATAKIT_API_KEY: { schema: (input) => input },
	DB_URL_DEV: { schema: (input) => input },
	DB_URL_PROD: { schema: (input) => input },
	STEAM_API_KEY: { schema: (input) => input },
	ADMIN_SECRET: { schema: (input) => input },
	CUSTOMKIT_ADMIN_SECRET: { schema: (input) => input },
	CUSTOMKIT_STORAGE_DIR: { schema: (input) => input },
	CUSTOMKIT_MAX_UPLOAD_BYTES: { schema: (input) => input },
	CUSTOMKIT_MAX_TOTAL_BYTES: { schema: (input) => input },
	CUSTOMKIT_ALLOW_ASSETBUNDLE: { schema: (input) => input },
	CUSTOMKIT_TRUSTED_USERS: { schema: (input) => input },
	CUSTOMKIT_UPLOAD_LIMIT: { schema: (input) => input },
	CUSTOMKIT_TRUSTED_UPLOAD_LIMIT: { schema: (input) => input }
});
// node_modules/.pnpm/@sveltejs+kit@3.5.3_@svelte_b07e199555e16786e5beef132ce9fa5f/node_modules/@sveltejs/kit/src/utils/format.js
/**
* Joins a list as `a`, `a or b` or `a, b or c`, for use in diagnostics
* @param {string[]} items
*/
function join_or(items) {
	return items.length > 1 ? `${items.slice(0, -1).join(", ")} or ${items.at(-1)}` : items[0];
}
/**
* Formats a list with one indented `- item` per line, for use in diagnostics
* @param {string[]} items
*/
function bullet_list(items) {
	return items.map((item) => `  - ${item}`).join("\n");
}
// node_modules/.pnpm/@sveltejs+kit@3.5.3_@svelte_b07e199555e16786e5beef132ce9fa5f/node_modules/@sveltejs/kit/src/exports/internal/env.js
/** @import { StandardSchemaV1 } from '@standard-schema/spec' */
/** @import { EnvVarConfig } from '@sveltejs/kit/env' */
var MISSING = { message: `Value is missing. If it is optional, add a validator declaring it as such.` };
var BAD_VALIDATOR = { message: "Variable was configured with a validator that does not implement Standard Schema" };
var ASYNC_VALIDATOR = { message: "Variable uses an async validator, which is not supported" };
/**
* @param {Record<string, EnvVarConfig<any> | undefined>} variables
* @param {string | undefined} value
* @param {string} name
* @param {Record<string, StandardSchemaV1.Issue[]>} issues
* @returns
*/
function validate(variables, value, name, issues) {
	const validator = (variables[name] ?? {}).schema;
	if (!validator) {
		if (value === void 0) issues[name] = [MISSING];
		return value;
	}
	if (!validator["~standard"]) {
		issues[name] = [BAD_VALIDATOR];
		return;
	}
	const result = validator["~standard"].validate(value);
	if (result instanceof Promise) {
		issues[name] = [ASYNC_VALIDATOR];
		return;
	}
	if (result.issues) {
		issues[name] = [...result.issues];
		return;
	}
	return result.value;
}
/**
* @param {Record<string, StandardSchemaV1.Issue[]>} issues
*/
function handle_issues(issues) {
	const entries = Object.entries(issues);
	if (entries.length === 0) return;
	const list = entries.map(([name, issues]) => `${name}\n${bullet_list(issues.map((issue) => issue.message))}`).join("\n\n");
	env_invalid({ issues: `\n${list}\n` }, { stackless: true });
}
// .svelte-kit/generated/build/env/config.js
var issues = {};
var dynamic_private_env = {};
var explicit_public_env = {};
var rendered_env = {};
handle_issues(issues);
function set_env(env) {
	const issues = {};
	dynamic_private_env.DATAKIT_API_KEY = validate(variables, env.DATAKIT_API_KEY, "DATAKIT_API_KEY", issues);
	dynamic_private_env.DB_URL_DEV = validate(variables, env.DB_URL_DEV, "DB_URL_DEV", issues);
	dynamic_private_env.DB_URL_PROD = validate(variables, env.DB_URL_PROD, "DB_URL_PROD", issues);
	dynamic_private_env.STEAM_API_KEY = validate(variables, env.STEAM_API_KEY, "STEAM_API_KEY", issues);
	dynamic_private_env.ADMIN_SECRET = validate(variables, env.ADMIN_SECRET, "ADMIN_SECRET", issues);
	dynamic_private_env.CUSTOMKIT_ADMIN_SECRET = validate(variables, env.CUSTOMKIT_ADMIN_SECRET, "CUSTOMKIT_ADMIN_SECRET", issues);
	dynamic_private_env.CUSTOMKIT_STORAGE_DIR = validate(variables, env.CUSTOMKIT_STORAGE_DIR, "CUSTOMKIT_STORAGE_DIR", issues);
	dynamic_private_env.CUSTOMKIT_MAX_UPLOAD_BYTES = validate(variables, env.CUSTOMKIT_MAX_UPLOAD_BYTES, "CUSTOMKIT_MAX_UPLOAD_BYTES", issues);
	dynamic_private_env.CUSTOMKIT_MAX_TOTAL_BYTES = validate(variables, env.CUSTOMKIT_MAX_TOTAL_BYTES, "CUSTOMKIT_MAX_TOTAL_BYTES", issues);
	dynamic_private_env.CUSTOMKIT_ALLOW_ASSETBUNDLE = validate(variables, env.CUSTOMKIT_ALLOW_ASSETBUNDLE, "CUSTOMKIT_ALLOW_ASSETBUNDLE", issues);
	dynamic_private_env.CUSTOMKIT_TRUSTED_USERS = validate(variables, env.CUSTOMKIT_TRUSTED_USERS, "CUSTOMKIT_TRUSTED_USERS", issues);
	dynamic_private_env.CUSTOMKIT_UPLOAD_LIMIT = validate(variables, env.CUSTOMKIT_UPLOAD_LIMIT, "CUSTOMKIT_UPLOAD_LIMIT", issues);
	dynamic_private_env.CUSTOMKIT_TRUSTED_UPLOAD_LIMIT = validate(variables, env.CUSTOMKIT_TRUSTED_UPLOAD_LIMIT, "CUSTOMKIT_TRUSTED_UPLOAD_LIMIT", issues);
	handle_issues(issues);
}
export { join_or as a, set_env as i, explicit_public_env as n, variables as o, rendered_env as r, dynamic_private_env as t };

//# sourceMappingURL=config.js.map