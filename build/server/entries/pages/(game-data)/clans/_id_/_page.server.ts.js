import { l as getClanMembers, s as getClan } from "../../../../../chunks/db.js";
import { t as error } from "../../../../../chunks/exports.js";
// src/routes/(game-data)/clans/[id]/+page.server.ts
var load = (async ({ params, url }) => {
	let title = "Clan Detail";
	if (!/^\d+$/.test(params.id)) error(404, "Clan not found...");
	const clanId = Number(params.id);
	if (!Number.isSafeInteger(clanId)) error(404, "Clan not found...");
	const clan = await getClan(clanId);
	if (clan.results.length !== 1) error(404, "Clan not found...");
	title = `Clan: [${clan.results[0].tag}] ${clan.results[0].name}`;
	const members = await getClanMembers(clanId);
	return {
		title,
		breadcrumbs: [{
			name: "Clans",
			href: "/clans"
		}, {
			name: "Clan Detail",
			href: url.pathname
		}],
		clan,
		members
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map