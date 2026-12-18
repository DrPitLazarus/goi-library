import { i as derived, f as escape_html, k as ensure_array_like } from './index.js-kKVsl7iS.js';
import { p as page, g as goto } from './state-BhvdH_mg.js';
import { f as formatDate } from './shared2-BSN17v0I.js';
import { B as Button } from './button-Bixx7Jiz.js';
import { R as Root, S as Select_trigger, a as Select_content, b as Select_group, c as Select_label, d as Select_item } from './select-bBfGrtp_.js';
import { B as Badge } from './badge-BlWVBKl4.js';

//#region src/lib/components/ServerConfigVersionSelect.svelte
function ServerConfigVersionSelect($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { versions, selectedVersionId, latestVersionId } = $$props;
		let selectedValue = derived(() => selectedVersionId !== null ? String(selectedVersionId) : "");
		let isHistoric = derived(() => selectedVersionId !== null && latestVersionId !== null && selectedVersionId !== latestVersionId);
		let selectedVersion = derived(() => versions.find((v) => v.id === selectedVersionId) ?? null);
		function formatVersionLabel(v) {
			const parts = [`v${v.id}`];
			if (v.id === latestVersionId) parts.push("(Latest)");
			if (v.label) parts.push(`— ${v.label}`);
			parts.push(`(${formatDate(new Date(v.firstSeenAt), true)})`);
			return parts.join(" ");
		}
		function buildUrlForVersion(versionId) {
			const params = new URLSearchParams(page.url.searchParams);
			if (versionId === null || versionId === latestVersionId) params.delete("v");
			else params.set("v", String(versionId));
			return params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname;
		}
		function handleVersionChange(value) {
			const parsed = Number(value);
			if (!Number.isInteger(parsed)) return;
			goto(buildUrlForVersion(parsed));
		}
		if (versions.length === 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="text-muted-foreground my-4 text-sm">No server config versions available.</p>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<div class="my-4 flex flex-wrap items-center gap-3"><span class="text-sm font-medium">Server Config:</span> `);
			if (Root) {
				$$renderer.push("<!--[-->");
				Root($$renderer, {
					type: "single",
					value: selectedValue(),
					onValueChange: handleVersionChange,
					children: ($$renderer) => {
						if (Select_trigger) {
							$$renderer.push("<!--[-->");
							Select_trigger($$renderer, {
								class: "min-w-64",
								children: ($$renderer) => {
									$$renderer.push(`<!---->${escape_html(selectedVersion() ? formatVersionLabel(selectedVersion()) : "Select version")}`);
								},
								$$slots: { default: true }
							});
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
						$$renderer.push(` `);
						if (Select_content) {
							$$renderer.push("<!--[-->");
							Select_content($$renderer, {
								children: ($$renderer) => {
									if (Select_group) {
										$$renderer.push("<!--[-->");
										Select_group($$renderer, {
											children: ($$renderer) => {
												if (Select_label) {
													$$renderer.push("<!--[-->");
													Select_label($$renderer, {
														children: ($$renderer) => {
															$$renderer.push(`<!---->Server Config Versions`);
														},
														$$slots: { default: true }
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
												$$renderer.push(` <!--[-->`);
												const each_array = ensure_array_like(versions);
												for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
													let version = each_array[$$index];
													if (Select_item) {
														$$renderer.push("<!--[-->");
														Select_item($$renderer, {
															value: String(version.id),
															label: formatVersionLabel(version),
															children: ($$renderer) => {
																$$renderer.push(`<!---->${escape_html(formatVersionLabel(version))}`);
															},
															$$slots: { default: true }
														});
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
												}
												$$renderer.push(`<!--]-->`);
											},
											$$slots: { default: true }
										});
										$$renderer.push("<!--]-->");
									} else {
										$$renderer.push("<!--[!-->");
										$$renderer.push("<!--]-->");
									}
								},
								$$slots: { default: true }
							});
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
					},
					$$slots: { default: true }
				});
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
			$$renderer.push(` `);
			if (isHistoric()) {
				$$renderer.push("<!--[0-->");
				Badge($$renderer, {
					variant: "secondary",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Historic version`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> `);
				Button($$renderer, {
					variant: "outline",
					size: "sm",
					href: buildUrlForVersion(latestVersionId),
					children: ($$renderer) => {
						$$renderer.push(`<!---->Switch to latest`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!---->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]-->`);
	});
}

export { ServerConfigVersionSelect as S };
//# sourceMappingURL=ServerConfigVersionSelect-D9FaCmSW.js.map
