import { f as escape_html, k as ensure_array_like, i as derived } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { B as Badge } from './badge-BlWVBKl4.js';
import { S as ServerConfigVersionSelect } from './ServerConfigVersionSelect-D9FaCmSW.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';
import './shared2-BSN17v0I.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './button-Bixx7Jiz.js';
import './select-bBfGrtp_.js';
import './Icon-irmqY8TL.js';
import './create-id-C8wVB6oH.js';

//#region src/routes/reference/titles/+page.svelte
function classTitleTable($$renderer, heading, rows) {
	$$renderer.push(`<h3>${escape_html(heading)}</h3> <table class="svelte-1uljbce"><!--[-->`);
	const each_array = ensure_array_like(rows);
	for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
		let item = each_array[$$index];
		$$renderer.push(`<tbody><tr><th class="svelte-1uljbce"><span>${escape_html(item.title)}</span></th></tr></tbody>`);
	}
	$$renderer.push(`<!--]--></table>`);
}
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let titles = derived(() => data.titles);
		let titlesClass = derived(() => data.titlesClass);
		let pilotTitles = derived(() => titlesClass().filter((item) => item.class === "Pilot"));
		let gunnerTitles = derived(() => titlesClass().filter((item) => item.class === "Gunner"));
		let engineerTitles = derived(() => titlesClass().filter((item) => item.class === "Engineer"));
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>Titles sorted by ID. There are ${escape_html(titles().length + titlesClass().length)} titles, ${escape_html(titlesClass().length)}
	are from classes and ${escape_html(titles().length)} are from achievements.</p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> <h2>Class Titles</h2> <p>These are earned by leveling specific classes. Each class has 15 titles.</p> `);
		classTitleTable($$renderer, "Pilot", pilotTitles());
		$$renderer.push(`<!----> `);
		classTitleTable($$renderer, "Gunner", gunnerTitles());
		$$renderer.push(`<!----> `);
		classTitleTable($$renderer, "Engineer", engineerTitles());
		$$renderer.push(`<!----> <h2>Achievement Titles</h2> <table class="svelte-1uljbce"><!--[-->`);
		const each_array_1 = ensure_array_like(titles());
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let item = each_array_1[$$index_1];
			$$renderer.push(`<tbody><tr><th class="svelte-1uljbce"><span>${escape_html(item.titleTextEn)}</span> `);
			if (item.changeType === "added") {
				$$renderer.push("<!--[0-->");
				Badge($$renderer, {
					class: "ml-2",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Added`);
					},
					$$slots: { default: true }
				});
			} else if (item.changeType === "modified") {
				$$renderer.push("<!--[1-->");
				Badge($$renderer, {
					variant: "secondary",
					class: "ml-2",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Modified`);
					},
					$$slots: { default: true }
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></th>`);
			if (item.titleTextEn !== item.name && item.name.length) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<td><span>${escape_html(item.name)}</span></td>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></tr></tbody>`);
		}
		$$renderer.push(`<!--]--></table>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-DTa6TFmL.js.map
