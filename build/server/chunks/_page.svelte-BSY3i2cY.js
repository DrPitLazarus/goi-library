import { f as escape_html, k as ensure_array_like, g as attr, t as stringify, i as derived } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { p as parsePlayerName, c as clanRoles, t as timeAgo, f as formatDate } from './shared2-BSN17v0I.js';
import { B as Badge } from './badge-BlWVBKl4.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';

//#region src/routes/(game-data)/clans/[id]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let clan = derived(() => data.clan.results[0]);
		let updatedAt = derived(() => formatDate(clan().updatedAt));
		let updatedAtAgo = derived(() => timeAgo(clan().updatedAt));
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <blockquote>${escape_html(clan().quote)}</blockquote> <div class="mt-4">`);
		Badge($$renderer, {
			variant: "outline",
			children: ($$renderer) => {
				$$renderer.push(`<!---->${escape_html(clan().memberCount.toLocaleString())} members`);
			},
			$$slots: { default: true }
		});
		$$renderer.push(`<!----> `);
		Badge($$renderer, {
			variant: "outline",
			children: ($$renderer) => {
				$$renderer.push(`<!---->${escape_html(clan().commendations.toLocaleString())} commendations`);
			},
			$$slots: { default: true }
		});
		$$renderer.push(`<!----></div> <p class="mt-4">Last scan: ${escape_html(updatedAt())} (${escape_html(updatedAtAgo())})</p> `);
		if (clan().message1 && clan().message1.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="overflow-x-auto"><h3>Message 1</h3> <p class="border-l-2 pl-6 leading-7 whitespace-pre-wrap">${escape_html(clan().message1.replaceAll("\r", ""))}</p></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (clan().message2 && clan().message2.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="overflow-x-auto"><h3>Message 2</h3> <p class="border-l-2 pl-6 leading-7 whitespace-pre-wrap">${escape_html(clan().message2.replaceAll("\r", ""))}</p></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.members) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<h3>Members (${escape_html(data.members.results.length?.toLocaleString())} discovered)</h3> <p>Sorted by last online.</p> <ul class="list-inside list-decimal"><!--[-->`);
			const each_array = ensure_array_like(data.members.results);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let member = each_array[$$index];
				$$renderer.push(`<li><a${attr("href", `/players/${stringify(member.id)}`)}>${escape_html(parsePlayerName(member.name).displayName)}</a> `);
				if (member.clanRole < 2) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<span>(${escape_html(clanRoles[member.clanRole])})</span>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <span class="text-yellow-900">(${escape_html(timeAgo(member.lastOnline))})</span></li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-BSY3i2cY.js.map
