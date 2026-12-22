import { s as checkServerConfigHash } from "../../../../../chunks/server-config.js";
// src/routes/api/server-config/check/+server.ts
var SHA256_HEX_RE = /^[a-f0-9]{64}$/i;
var POST = async ({ request }) => {
	let body;
	try {
		body = await request.json();
	} catch {
		return Response.json({
			success: false,
			message: "Invalid JSON body."
		}, { status: 400 });
	}
	const rawHash = body && typeof body === "object" && "rawHash" in body ? body.rawHash : void 0;
	if (typeof rawHash !== "string" || !SHA256_HEX_RE.test(rawHash)) return Response.json({
		success: false,
		message: "rawHash must be a 64-character hex SHA-256 string."
	}, { status: 400 });
	const result = await checkServerConfigHash(rawHash);
	return Response.json({
		success: true,
		...result
	});
};
export { POST };

//# sourceMappingURL=_server.ts.js.map