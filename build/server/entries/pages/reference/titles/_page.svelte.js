import { a as derived, s as ensure_array_like, zt as escape_html } from "../../../../chunks/server2.js";
import { t as page } from "../../../../chunks/state.js";
import { t as Badge } from "../../../../chunks/badge.js";
import { t as Button } from "../../../../chunks/button.js";
import { t as ServerConfigVersionSelect } from "../../../../chunks/ServerConfigVersionSelect.js";
// src/routes/reference/titles/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let titles = derived(() => data.titles);
		let titlesClass = derived(() => data.titlesClass);
		let pilotTitles = derived(() => titlesClass().filter((item) => item.class === "Pilot"));
		let gunnerTitles = derived(() => titlesClass().filter((item) => item.class === "Gunner"));
		let engineerTitles = derived(() => titlesClass().filter((item) => item.class === "Engineer"));
		function buildExplorerUrl(entityType, entityKey) {
			const params = new URLSearchParams({
				type: entityType,
				key: String(entityKey)
			});
			const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			if (selectedVersionId !== null && selectedVersionId !== latestVersionId) params.set("v", String(selectedVersionId));
			return `/server-config/explorer?${params.toString()}`;
		}
		function classTitleTable($$renderer, heading, rows) {
			$$renderer.push(`<div class="mt-4 mb-2 flex flex-wrap items-center gap-2"><h3 class="my-0!">${escape_html(heading)}</h3> `);
			Button($$renderer, {
				variant: "outline",
				size: "sm",
				href: buildExplorerUrl("AvatarClassSetting", heading),
				children: ($$renderer) => {
					$$renderer.push(`<!---->View Entity`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----></div> <table class="svelte-1uljbce"><!--[-->`);
			const each_array = ensure_array_like(rows);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				$$renderer.push(`<tbody><tr><th class="svelte-1uljbce"><span>${escape_html(item.title)}</span></th></tr></tbody>`);
			}
			$$renderer.push(`<!--]--></table>`);
		}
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
		$$renderer.push(`<!----> <h2>Achievement Titles</h2> <table class="w-full svelte-1uljbce"><!--[-->`);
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
			$$renderer.push(`<!--]--></th><td>`);
			if (item.titleTextEn !== item.name && item.name.length) $$renderer.push(`<!--[0--><span>${escape_html(item.name)}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></td><td class="text-right whitespace-nowrap">`);
			Button($$renderer, {
				variant: "outline",
				size: "sm",
				href: buildExplorerUrl("Item", item.id),
				children: ($$renderer) => {
					$$renderer.push(`<!---->View Entity`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----></td></tr></tbody>`);
		}
		$$renderer.push(`<!--]--></table>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map