import { t as query } from "../../../../chunks/db.js";
// src/routes/(game-data)/players/+page.server.ts
var load = (async ({ url }) => {
	let title = "Players";
	const rawPage = url.searchParams.get("page");
	const page = rawPage && /^[1-9]\d*$/.test(rawPage) ? Number(rawPage) : 1;
	const search = url.searchParams.get("search") || "";
	const sort = url.searchParams.get("sort") || "totalPlayTime-desc";
	const players = await query.getPlayerList(page, search, sort);
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		players
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map