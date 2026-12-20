import type { RequestHandler } from './$types';
import { compareServerConfigVersionsPage, type DiffChangeType } from '#lib/server/server-config.ts';

const POSITIVE_INT_RE = /^[1-9]\d*$/;
const NON_NEGATIVE_INT_RE = /^\d+$/;
const VALID_CHANGE_TYPES = new Set<string>(['all', 'added', 'modified', 'removed']);

export const GET: RequestHandler = async ({ url }) => {
	const rawFrom = url.searchParams.get('from');
	const rawTo = url.searchParams.get('to');

	if (!rawFrom || !POSITIVE_INT_RE.test(rawFrom)) {
		return Response.json({ message: 'Invalid "from" version.' }, { status: 400 });
	}
	if (!rawTo || !POSITIVE_INT_RE.test(rawTo)) {
		return Response.json({ message: 'Invalid "to" version.' }, { status: 400 });
	}

	const fromVersionId = Number(rawFrom);
	const toVersionId = Number(rawTo);

	const rawType = url.searchParams.get('type')?.trim();
	const entityType = rawType ? rawType : undefined;

	const rawChangeType = url.searchParams.get('changeType') ?? 'all';
	if (!VALID_CHANGE_TYPES.has(rawChangeType)) {
		return Response.json({ message: 'Invalid "changeType" filter.' }, { status: 400 });
	}
	const changeType = rawChangeType as DiffChangeType | 'all';

	const search = url.searchParams.get('q') ?? undefined;

	const rawOffset = url.searchParams.get('offset');
	let offset = 0;
	if (rawOffset !== null && rawOffset !== '') {
		if (!NON_NEGATIVE_INT_RE.test(rawOffset)) {
			return Response.json({ message: 'Invalid "offset" parameter.' }, { status: 400 });
		}
		offset = Number(rawOffset);
	}

	const rawLimit = url.searchParams.get('limit');
	let limit: number | undefined = 50;
	if (rawLimit !== null && rawLimit !== '') {
		if (rawLimit === 'all' || rawLimit === '0') {
			limit = undefined;
		} else if (POSITIVE_INT_RE.test(rawLimit)) {
			limit = Number(rawLimit);
		} else {
			return Response.json({ message: 'Invalid "limit" parameter.' }, { status: 400 });
		}
	}

	const rawIncludeSummary = url.searchParams.get('includeSummary');
	let includeSummary = false;
	if (rawIncludeSummary !== null && rawIncludeSummary !== '') {
		if (rawIncludeSummary === 'true') {
			includeSummary = true;
		} else if (rawIncludeSummary === 'false') {
			includeSummary = false;
		} else {
			return Response.json({ message: 'Invalid "includeSummary" parameter.' }, { status: 400 });
		}
	}

	const result = await compareServerConfigVersionsPage({
		fromVersionId,
		toVersionId,
		entityType,
		changeType,
		search,
		offset,
		limit,
		includeSummary,
	});

	return Response.json(result);
};
