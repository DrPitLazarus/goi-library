import { sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { db } from '#lib/server/db/client.ts';

export const GET: RequestHandler = async () => {
	try {
		await db.execute(sql`SELECT 1`);
		return Response.json(
			{
				status: 'ok',
				db: 'ok',
				timestamp: new Date().toISOString(),
			},
			{
				headers: {
					'Cache-Control': 'no-store',
				},
			},
		);
	} catch (error) {
		console.error('Healthcheck failed:', error);
		return Response.json(
			{
				status: 'error',
				db: 'error',
				timestamp: new Date().toISOString(),
			},
			{
				status: 503,
				headers: {
					'Cache-Control': 'no-store',
				},
			},
		);
	}
};
