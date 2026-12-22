import { D as sql, t as db } from "../../../../chunks/client.js";
// src/routes/api/health/+server.ts
var GET = async () => {
	try {
		await db.execute(sql`SELECT 1`);
		return Response.json({
			status: "ok",
			db: "ok",
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		}, { headers: { "Cache-Control": "no-store" } });
	} catch (error) {
		console.error("Healthcheck failed:", error);
		return Response.json({
			status: "error",
			db: "error",
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		}, {
			status: 503,
			headers: { "Cache-Control": "no-store" }
		});
	}
};
export { GET };

//# sourceMappingURL=_server.ts.js.map