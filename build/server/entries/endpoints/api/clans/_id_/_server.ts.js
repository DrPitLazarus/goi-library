import { s as getClan } from "../../../../../chunks/db.js";
// src/routes/api/clans/[id]/+server.ts
var GET = async ({ params }) => {
	if (!/^\d+$/.test(params.id)) return Response.json({
		success: false,
		message: "Invalid clan ID."
	}, { status: 400 });
	const clanId = Number(params.id);
	if (!Number.isSafeInteger(clanId)) return Response.json({
		success: false,
		message: "Invalid clan ID."
	}, { status: 400 });
	const results = await getClan(clanId);
	return Response.json(results);
};
export { GET };

//# sourceMappingURL=_server.ts.js.map