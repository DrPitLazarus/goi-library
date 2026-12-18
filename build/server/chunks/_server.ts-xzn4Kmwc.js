import { z as listServerConfigVersions, O as sha256Hex, P as ingestServerConfig, Q as ConfigValidationError } from './db-CXJa_obt.js';
import { j as json } from './index.js-kKVsl7iS.js';
import { gunzipSync } from 'node:zlib';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';

//#region src/routes/api/server-config/+server.ts
var MAX_COMPRESSED_BYTES = 15 * 1024 * 1024;
var MAX_DECOMPRESSED_BYTES = 50 * 1024 * 1024;
function parseOptionalInt(value) {
	if (value === null || value === void 0 || value === "") return null;
	const parsed = Number(value);
	return Number.isInteger(parsed) ? parsed : null;
}
var GET = async () => {
	return json({
		success: true,
		versions: await listServerConfigVersions()
	});
};
var POST = async ({ request }) => {
	const contentLengthHeader = request.headers.get("content-length");
	if (contentLengthHeader) {
		const contentLength = Number(contentLengthHeader);
		if (Number.isFinite(contentLength) && contentLength > MAX_COMPRESSED_BYTES) return json({
			success: false,
			message: "Payload too large."
		}, { status: 413 });
	}
	const rawBuffer = Buffer.from(await request.arrayBuffer());
	if (rawBuffer.length === 0) return json({
		success: false,
		message: "Empty request body."
	}, { status: 400 });
	if (rawBuffer.length > MAX_COMPRESSED_BYTES) return json({
		success: false,
		message: "Payload too large."
	}, { status: 413 });
	const contentEncoding = request.headers.get("content-encoding")?.toLowerCase() ?? "";
	const hasGzipMagic = rawBuffer.length >= 2 && rawBuffer[0] === 31 && rawBuffer[1] === 139;
	let jsonBuffer;
	try {
		jsonBuffer = contentEncoding.includes("gzip") || hasGzipMagic ? gunzipSync(rawBuffer, { maxOutputLength: MAX_DECOMPRESSED_BYTES }) : rawBuffer;
	} catch (err) {
		if (err !== null && typeof err === "object" && "code" in err && err.code === "ERR_BUFFER_TOO_LARGE") return json({
			success: false,
			message: "Decompressed payload too large."
		}, { status: 413 });
		return json({
			success: false,
			message: "Failed to decompress gzip payload."
		}, { status: 400 });
	}
	if (jsonBuffer.length > MAX_DECOMPRESSED_BYTES) return json({
		success: false,
		message: "Decompressed payload too large."
	}, { status: 413 });
	const computedRawHash = sha256Hex(jsonBuffer);
	let parsed;
	try {
		parsed = JSON.parse(jsonBuffer.toString("utf8"));
	} catch {
		return json({
			success: false,
			message: "Invalid JSON payload."
		}, { status: 400 });
	}
	const wrapped = parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) && "data" in parsed && parsed.data !== null && typeof parsed.data === "object" && !Array.isArray(parsed.data) ? parsed : null;
	const rawData = wrapped ? wrapped.data : parsed;
	const headerRawHash = request.headers.get("x-raw-hash");
	if (headerRawHash && headerRawHash.toLowerCase() !== computedRawHash) return json({
		success: false,
		message: "X-Raw-Hash does not match decompressed payload."
	}, { status: 400 });
	const submitterId = parseOptionalInt(request.headers.get("x-submitter-id")) ?? parseOptionalInt(wrapped?.submitterId);
	const dataSetIdHeader = request.headers.get("x-dataset-id");
	const dataSetId = dataSetIdHeader && dataSetIdHeader.length > 0 ? dataSetIdHeader : typeof wrapped?.dataSetId === "string" && wrapped.dataSetId.length > 0 ? wrapped.dataSetId : null;
	const labelHeader = request.headers.get("x-label");
	const label = labelHeader && labelHeader.length > 0 ? labelHeader : typeof wrapped?.label === "string" && wrapped.label.length > 0 ? wrapped.label : null;
	const seenAtRaw = request.headers.get("x-seen-at") ?? (typeof wrapped?.seenAt === "string" ? wrapped.seenAt : null);
	let seenAt = null;
	if (seenAtRaw) {
		const parsedDate = new Date(seenAtRaw);
		if (Number.isNaN(parsedDate.getTime())) return json({
			success: false,
			message: "Invalid seenAt timestamp."
		}, { status: 400 });
		seenAt = parsedDate;
	}
	try {
		return json({
			success: true,
			...await ingestServerConfig({
				rawData,
				rawHash: computedRawHash,
				dataSetId,
				submitterId,
				label,
				seenAt
			})
		});
	} catch (err) {
		if (err instanceof ConfigValidationError) return json({
			success: false,
			message: err.message
		}, { status: 400 });
		throw err;
	}
};

export { GET, POST };
//# sourceMappingURL=_server.ts-xzn4Kmwc.js.map
