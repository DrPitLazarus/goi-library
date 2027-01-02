import { o as getPlayersFromFactionLeaders } from "../../../../../chunks/db.js";
// src/routes/api/faction-leaders/player-search/+server.ts
var GET = async ({ url }) => {
	const search = url.searchParams.get("search") || "";
	const players = await getPlayersFromFactionLeaders(search);
	return Response.json(players);
};
export { GET };

//# sourceMappingURL=_server.ts.js.map