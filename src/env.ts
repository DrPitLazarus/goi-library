import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATAKIT_API_KEY: { schema: (input) => input },
	DB_URL_DEV: { schema: (input) => input },
	DB_URL_PROD: { schema: (input) => input },
});
