import { _ as getServerConfigVersionsSummary, p as getWorldLocationsForVersion } from "../../../../../chunks/game-data.js";
import "../../../../../chunks/server-config.js";
// src/routes/api/server-config/world-locations/+server.ts
var POSITIVE_INT_RE = /^[1-9]\d*$/;
var GET = async ({ url }) => {
	const versions = await getServerConfigVersionsSummary();
	if (versions.length === 0) return Response.json({
		success: true,
		version: null,
		results: []
	});
	const latestVersion = versions[0];
	const vParam = url.searchParams.get("v");
	let selectedVersion = latestVersion;
	let isHistoric = false;
	if (vParam !== null && vParam !== "") {
		if (!POSITIVE_INT_RE.test(vParam)) return Response.json({
			success: false,
			message: "Invalid server config version."
		}, { status: 400 });
		const matched = versions.find((v) => v.id === Number(vParam));
		if (!matched) return Response.json({
			success: false,
			message: "Server config version not found."
		}, { status: 404 });
		selectedVersion = matched;
		isHistoric = matched.id !== latestVersion.id;
	}
	const results = await getWorldLocationsForVersion(selectedVersion.id);
	return Response.json({
		success: true,
		version: {
			id: selectedVersion.id,
			label: selectedVersion.label,
			dataSetId: selectedVersion.dataSetId,
			firstSeenAt: selectedVersion.firstSeenAt.toISOString(),
			lastSeenAt: selectedVersion.lastSeenAt.toISOString()
		},
		results
	}, { headers: { "cache-control": isHistoric ? "public, max-age=3600, stale-while-revalidate=86400" : "public, max-age=300, stale-while-revalidate=600" } });
};
export { GET };

//# sourceMappingURL=_server.ts.js.map