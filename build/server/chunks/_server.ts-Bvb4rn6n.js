import { S as checkServerConfigHash } from './db-CXJa_obt.js';
import { j as json } from './index.js-kKVsl7iS.js';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';

//#region src/routes/api/server-config/check/+server.ts
var SHA256_HEX_RE = /^[a-f0-9]{64}$/i;
var POST = async ({ request }) => {
	let body;
	try {
		body = await request.json();
	} catch {
		return json({
			success: false,
			message: "Invalid JSON body."
		}, { status: 400 });
	}
	const rawHash = body && typeof body === "object" && "rawHash" in body ? body.rawHash : void 0;
	if (typeof rawHash !== "string" || !SHA256_HEX_RE.test(rawHash)) return json({
		success: false,
		message: "rawHash must be a 64-character hex SHA-256 string."
	}, { status: 400 });
	return json({
		success: true,
		...await checkServerConfigHash(rawHash)
	});
};

export { POST };
//# sourceMappingURL=_server.ts-Bvb4rn6n.js.map
