import { a as derived, s as ensure_array_like, zt as escape_html } from "./server2.js";
import { n as goto } from "./navigation.js";
import { t as page } from "./state.js";
import { t as Badge } from "./badge.js";
import { t as Button } from "./button.js";
import { a as Select_label, i as Select_item, n as Select_trigger, o as Select_group, r as Select_content, t as Root } from "./select.js";
import { i as formatDate } from "./shared2.js";
// src/lib/components/ServerConfigVersionSelect.svelte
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
		let currentUrl = derived(() => page.shallow?.url ?? page.url);
		function buildUrlForVersion(versionId) {
			const params = new URLSearchParams(currentUrl().search);
			if (versionId === null || versionId === latestVersionId) params.delete("v");
			else params.set("v", String(versionId));
			return params.size > 0 ? `${currentUrl().pathname}?${params.toString()}` : currentUrl().pathname;
		}
		function handleVersionChange(value) {
			const parsed = Number(value);
			if (!Number.isInteger(parsed)) return;
			goto(buildUrlForVersion(parsed));
		}
		if (versions.length === 0) $$renderer.push(`<!--[0--><p class="my-4 text-sm text-muted-foreground">No server config versions available.</p>`);
		else {
			$$renderer.push(`<!--[-1--><div class="my-4 flex flex-wrap items-center gap-3"><span class="text-sm font-medium">Server Config:</span> `);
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
export { ServerConfigVersionSelect as t };

//# sourceMappingURL=ServerConfigVersionSelect.js.map