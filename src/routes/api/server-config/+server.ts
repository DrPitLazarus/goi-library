import type { RequestHandler } from './$types';
import { gunzipSync } from 'node:zlib';
import {
	ConfigValidationError,
	ingestServerConfig,
	listServerConfigVersions,
	sha256Hex,
} from '#lib/server/server-config.ts';

const MAX_COMPRESSED_BYTES = 15 * 1024 * 1024;
const MAX_DECOMPRESSED_BYTES = 50 * 1024 * 1024;

function parseOptionalInt(value: unknown): number | null {
	if (value === null || value === undefined || value === '') return null;
	const parsed = Number(value);
	return Number.isInteger(parsed) ? parsed : null;
}

export const GET: RequestHandler = async () => {
	const versions = await listServerConfigVersions();
	return Response.json({ success: true, versions });
};

export const POST: RequestHandler = async ({ request }) => {
	const contentLengthHeader = request.headers.get('content-length');
	if (contentLengthHeader) {
		const contentLength = Number(contentLengthHeader);
		if (Number.isFinite(contentLength) && contentLength > MAX_COMPRESSED_BYTES) {
			return Response.json({ success: false, message: 'Payload too large.' }, { status: 413 });
		}
	}

	const rawBuffer = Buffer.from(await request.arrayBuffer());
	if (rawBuffer.length === 0) {
		return Response.json({ success: false, message: 'Empty request body.' }, { status: 400 });
	}
	if (rawBuffer.length > MAX_COMPRESSED_BYTES) {
		return Response.json({ success: false, message: 'Payload too large.' }, { status: 413 });
	}

	const contentEncoding = request.headers.get('content-encoding')?.toLowerCase() ?? '';
	const hasGzipMagic = rawBuffer.length >= 2 && rawBuffer[0] === 0x1f && rawBuffer[1] === 0x8b;

	let jsonBuffer: Buffer;
	try {
		jsonBuffer =
			contentEncoding.includes('gzip') || hasGzipMagic
				? gunzipSync(rawBuffer, { maxOutputLength: MAX_DECOMPRESSED_BYTES })
				: rawBuffer;
	} catch (err) {
		if (
			err !== null &&
			typeof err === 'object' &&
			'code' in err &&
			(err as { code?: string }).code === 'ERR_BUFFER_TOO_LARGE'
		) {
			return Response.json(
				{ success: false, message: 'Decompressed payload too large.' },
				{ status: 413 },
			);
		}
		return Response.json(
			{ success: false, message: 'Failed to decompress gzip payload.' },
			{ status: 400 },
		);
	}

	if (jsonBuffer.length > MAX_DECOMPRESSED_BYTES) {
		return Response.json(
			{ success: false, message: 'Decompressed payload too large.' },
			{ status: 413 },
		);
	}

	const computedRawHash = sha256Hex(jsonBuffer);

	let parsed: unknown;
	try {
		parsed = JSON.parse(jsonBuffer.toString('utf8'));
	} catch {
		return Response.json({ success: false, message: 'Invalid JSON payload.' }, { status: 400 });
	}

	const isWrapped =
		parsed !== null &&
		typeof parsed === 'object' &&
		!Array.isArray(parsed) &&
		'data' in parsed &&
		(parsed as { data?: unknown }).data !== null &&
		typeof (parsed as { data?: unknown }).data === 'object' &&
		!Array.isArray((parsed as { data?: unknown }).data);

	const wrapped = isWrapped ? (parsed as Record<string, unknown>) : null;
	const rawData = wrapped ? wrapped.data : parsed;

	const headerRawHash = request.headers.get('x-raw-hash');
	if (headerRawHash && headerRawHash.toLowerCase() !== computedRawHash) {
		return Response.json(
			{ success: false, message: 'X-Raw-Hash does not match decompressed payload.' },
			{ status: 400 },
		);
	}

	const submitterId =
		parseOptionalInt(request.headers.get('x-submitter-id')) ??
		parseOptionalInt(wrapped?.submitterId);

	const dataSetIdHeader = request.headers.get('x-dataset-id');
	const dataSetId =
		dataSetIdHeader && dataSetIdHeader.length > 0
			? dataSetIdHeader
			: typeof wrapped?.dataSetId === 'string' && wrapped.dataSetId.length > 0
				? wrapped.dataSetId
				: null;

	const labelHeader = request.headers.get('x-label');
	const label =
		labelHeader && labelHeader.length > 0
			? labelHeader
			: typeof wrapped?.label === 'string' && wrapped.label.length > 0
				? wrapped.label
				: null;

	const seenAtRaw =
		request.headers.get('x-seen-at') ??
		(typeof wrapped?.seenAt === 'string' ? wrapped.seenAt : null);

	let seenAt: Date | null = null;
	if (seenAtRaw) {
		const parsedDate = new Date(seenAtRaw);
		if (Number.isNaN(parsedDate.getTime())) {
			return Response.json(
				{ success: false, message: 'Invalid seenAt timestamp.' },
				{ status: 400 },
			);
		}
		seenAt = parsedDate;
	}

	try {
		const result = await ingestServerConfig({
			rawData,
			rawHash: computedRawHash,
			dataSetId,
			submitterId,
			label,
			seenAt,
		});
		return Response.json({ success: true, ...result });
	} catch (err) {
		if (err instanceof ConfigValidationError) {
			return Response.json({ success: false, message: err.message }, { status: 400 });
		}
		throw err;
	}
};
