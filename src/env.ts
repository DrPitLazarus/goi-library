import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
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
	CUSTOMKIT_TRUSTED_UPLOAD_LIMIT: { schema: (input) => input },
});
