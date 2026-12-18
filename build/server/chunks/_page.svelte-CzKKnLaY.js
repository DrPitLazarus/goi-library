import { f as escape_html, g as attr, t as stringify, i as derived } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { c as clanRoles, b as factionNames, p as parsePlayerName, g as formatLevels, i as formatDuration, f as formatDate, t as timeAgo } from './shared2-BSN17v0I.js';
import './_commonjsHelpers-BFTU3MAI.js';

//#region src/routes/(game-data)/players/[id]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let player = derived(() => data.player.results[0]);
		let playedTime = derived(() => data.player.results[0].playedTime);
		let updatedAt = derived(() => formatDate(player().updatedAt));
		let updatedAtAgo = derived(() => timeAgo(player().updatedAt));
		let joinDate = derived(() => formatDate(player().joinDate));
		let joinDateAgo = derived(() => timeAgo(player().joinDate));
		let lastOnline = derived(() => formatDate(player().lastOnline));
		let lastOnlineAgo = derived(() => timeAgo(player().lastOnline));
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <blockquote>`);
		if (player().title) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`${escape_html(player().title)}<br/>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> ${escape_html(player().description || "No quote set.")}</blockquote> <ul class="mt-2 ml-6 list-disc"><li><a${attr("href", `/faction-leaders/leader-history/${stringify(player().id)}`)}>Leader History</a></li></ul> <div class="mt-4 svelte-1le3ncm"><p class="svelte-1le3ncm">Join date: ${escape_html(joinDate())} (${escape_html(joinDateAgo())})</p> <p class="svelte-1le3ncm">Last online: ${escape_html(lastOnline())} (${escape_html(lastOnlineAgo())})</p> <p class="svelte-1le3ncm">Last scan: ${escape_html(updatedAt())} (${escape_html(updatedAtAgo())})</p></div> <div class="mt-4 svelte-1le3ncm"><p class="svelte-1le3ncm">Clan: `);
		if (player().clanId && player().clanId > 0 && player().clanTag) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<a${attr("href", `/clans/${stringify(player().clanId)}`)}>[${escape_html(player().clanTag)}] ${escape_html(player().clanName)}</a> `);
			if (player().clanRole < 2) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<span>(${escape_html(clanRoles[player().clanRole])})</span>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else if (player().clanId && player().clanId > 0 && player().clanTag === null) {
			$$renderer.push("<!--[1-->");
			$$renderer.push(`N/A`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`None`);
		}
		$$renderer.push(`<!--]--></p> <p class="svelte-1le3ncm">Faction: ${escape_html(factionNames[player().factionId ?? 0])}</p> <p class="svelte-1le3ncm">Platform: ${escape_html(parsePlayerName(player().name).platform ?? "Unknown")}</p></div> <div class="mt-4 svelte-1le3ncm"><h4 class="my-0!">Experience</h4> <p class="svelte-1le3ncm">Levels: ${escape_html(formatLevels(player().ranks))} <span class="text-yellow-900">(Total: ${escape_html(player().ranksTotal.toLocaleString())})</span></p> <p class="svelte-1le3ncm">PvP Matches: ${escape_html(player().skirmishMatches?.toLocaleString())}</p> <p class="svelte-1le3ncm">PvE Matches: ${escape_html(player().allianceMatches?.toLocaleString())}</p></div> <div class="mt-4 svelte-1le3ncm"><h4 class="my-0!">Play Time</h4> <table><tbody><tr class="svelte-1le3ncm"><td class="svelte-1le3ncm">Pilot</td><td class="svelte-1le3ncm">${escape_html(formatDuration(playedTime().Pilot))}</td></tr><tr class="svelte-1le3ncm"><td class="svelte-1le3ncm">Gunner</td><td class="svelte-1le3ncm">${escape_html(formatDuration(playedTime().Gunner))}</td></tr><tr class="svelte-1le3ncm"><td class="svelte-1le3ncm">Engineer</td><td class="svelte-1le3ncm">${escape_html(formatDuration(playedTime().Engineer))}</td></tr><tr class="svelte-1le3ncm"><td class="svelte-1le3ncm">Total</td><td class="svelte-1le3ncm">${escape_html(formatDuration(player().playedTimeTotal))}</td></tr></tbody></table></div>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-CzKKnLaY.js.map
