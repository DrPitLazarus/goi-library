import { building, dev } from '$app/env';
import { DB_URL_DEV, DB_URL_PROD } from '$app/env/private';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const dbUrl = dev ? DB_URL_DEV : DB_URL_PROD;
if (!building && !dbUrl) {
	throw new Error(`${dev ? 'DB_URL_DEV' : 'DB_URL_PROD'} is not set`);
}
const client = postgres(dbUrl ?? '');
export const db = drizzle({ client, casing: 'snake_case' });
