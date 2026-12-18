import { f as escape_html, g as attr, k as ensure_array_like, d as bind_props, _ as __exportAll } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { T as TOC } from './TOC-BJ7d_Gnu.js';
import { g as getToc, a as guns, b as getRangeCategory } from './guns-OYxT8dXx.js';
import { s as slug } from './slug-DXGOF2_Z.js';

//#region src/lib/assets/items/guns-heavy/item1086.webp
var item1086_exports = /* @__PURE__ */ __exportAll({ default: () => item1086_default });
var item1086_default = "/_app/immutable/assets/item1086.CgL-AHue.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item1660.webp
var item1660_exports = /* @__PURE__ */ __exportAll({ default: () => item1660_default });
var item1660_default = "/_app/immutable/assets/item1660.DptGgj48.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item1661.webp
var item1661_exports = /* @__PURE__ */ __exportAll({ default: () => item1661_default });
var item1661_default = "/_app/immutable/assets/item1661.CvHuY8RS.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item173.webp
var item173_exports = /* @__PURE__ */ __exportAll({ default: () => item173_default });
var item173_default = "/_app/immutable/assets/item173.adLcPljy.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item1774.webp
var item1774_exports = /* @__PURE__ */ __exportAll({ default: () => item1774_default });
var item1774_default = "/_app/immutable/assets/item1774.CSEY3FVt.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item1778.webp
var item1778_exports = /* @__PURE__ */ __exportAll({ default: () => item1778_default });
var item1778_default = "/_app/immutable/assets/item1778.CnsCzlhE.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item1779.webp
var item1779_exports = /* @__PURE__ */ __exportAll({ default: () => item1779_default });
var item1779_default = "/_app/immutable/assets/item1779.BP3s63Ff.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item1885.webp
var item1885_exports = /* @__PURE__ */ __exportAll({ default: () => item1885_default });
var item1885_default = "/_app/immutable/assets/item1885.tcZTzIBk.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item203.webp
var item203_exports = /* @__PURE__ */ __exportAll({ default: () => item203_default });
var item203_default = "/_app/immutable/assets/item203.DZGJLUMv.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item2069.webp
var item2069_exports = /* @__PURE__ */ __exportAll({ default: () => item2069_default });
var item2069_default = "/_app/immutable/assets/item1660.DptGgj48.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item838.webp
var item838_exports = /* @__PURE__ */ __exportAll({ default: () => item838_default });
var item838_default = "/_app/immutable/assets/item838.Dp3dEg0X.webp";
//#endregion
//#region src/lib/assets/items/guns-heavy/item920.webp
var item920_exports = /* @__PURE__ */ __exportAll({ default: () => item920_default });
var item920_default = "/_app/immutable/assets/item920.BmkXKFPV.webp";
//#endregion
//#region src/lib/assets/books/wilsons-notes-vol-2.webp
var wilsons_notes_vol_2_default = "/_app/immutable/assets/wilsons-notes-vol-2.DlZenqeW.webp";
//#endregion
//#region src/routes/books/wilsons-notes-vol-2/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const assetsGuns = /* #__PURE__ */ Object.assign({
			"/src/lib/assets/items/guns-heavy/item1086.webp": item1086_exports,
			"/src/lib/assets/items/guns-heavy/item1660.webp": item1660_exports,
			"/src/lib/assets/items/guns-heavy/item1661.webp": item1661_exports,
			"/src/lib/assets/items/guns-heavy/item173.webp": item173_exports,
			"/src/lib/assets/items/guns-heavy/item1774.webp": item1774_exports,
			"/src/lib/assets/items/guns-heavy/item1778.webp": item1778_exports,
			"/src/lib/assets/items/guns-heavy/item1779.webp": item1779_exports,
			"/src/lib/assets/items/guns-heavy/item1885.webp": item1885_exports,
			"/src/lib/assets/items/guns-heavy/item203.webp": item203_exports,
			"/src/lib/assets/items/guns-heavy/item2069.webp": item2069_exports,
			"/src/lib/assets/items/guns-heavy/item838.webp": item838_exports,
			"/src/lib/assets/items/guns-heavy/item920.webp": item920_exports
		});
		function getGunImage(filename) {
			return assetsGuns[`/src/lib/assets/items/${filename}.webp`].default;
		}
		const toc = [{
			name: "Description",
			link: "#description",
			children: []
		}, ...getToc("Heavy")];
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> `);
		TOC($$renderer, { toc });
		$$renderer.push(`<!----> <details class="dashed"><summary>Data Source and Editor Notes</summary> <div><p>Date Accessed: 2023-11-23<br/> Obtained from the game via screenshots. Text copied with Windows' Snipping Tool OCR feature. <br/>Images of the guns extracted from the game.</p></div></details> <h2 id="description">Description</h2> <article><img${attr("src", wilsons_notes_vol_2_default)} alt="Paper inked with handwritten text reads 'Wilson's Notes Volume Two: A Guide to Airship Artillery'." height="683px" width="1024px" class="svelte-1fjphgs"/> <h3>A GUIDE TO AIRSHIP ARTILLERY</h3> <p>This book contains information on Heavy guns. It is a haphazard conglomeration of paper scraps
		glued and sewn together to more or less form pages. The writing is coarse and sprawling, wild at
		times, amongst meticulously sketched Heavy gun diagrams, measurements, and firing angles. Many
		of the pages are singed and smeared with oil stains or black dust that smells of gunpowder.
		Hastily written notes can be read on the back margins of the cover page. Most are illegible.
		However, two stand out, the second being written much larger than the first.</p> <em><p>By Gabe's back hairs! Twenty bloomin rockets? Twenty! I ain't seen that much firepower since
			Mum's third wedding. Or was it the fifth? Reminds me. She's been hassling me again about
			grands. I suppose I could teach the little tykes how to help clean the big guns where I can't
			reach so easy. How do you go about attracting a mate? Ma'am, your eyes are lovely in the light
			of the muzzle flash. Done deal! That would do it for me.</p> <p>That didn't bloody work.</p> <p>-Wilson</p></em></article> <!--[-->`);
		const each_array = ensure_array_like(guns.filter((gun) => gun.type === "Heavy"));
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let gun = each_array[$$index];
			$$renderer.push(`<h2${attr("id", slug(gun.name))}>${escape_html(gun.name)}</h2> <article><img class="gun svelte-1fjphgs"${attr("src", getGunImage(gun.itemIdPath))}${attr("alt", `The gun ${gun.name}.`)} height="512" width="512"/> <p><strong>${escape_html(getRangeCategory(gun.range))}</strong>. ${escape_html(gun.description)}</p> <table class="svelte-1fjphgs"><thead class="svelte-1fjphgs"><tr class="svelte-1fjphgs"><th colspan="2" class="svelte-1fjphgs">Main Properties</th></tr></thead><tbody><tr><th class="svelte-1fjphgs">Effective vs:</th><td>${escape_html(gun.effectiveVs.join(", "))}</td></tr><tr><th class="svelte-1fjphgs">${escape_html(gun.primaryDamageType)}:</th><td>${escape_html(gun.primaryDamageValue)}</td></tr>`);
			if (gun.secondaryDamageType) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<tr><th class="svelte-1fjphgs">${escape_html(gun.secondaryDamageType)}:</th><td>${escape_html(gun.secondaryDamageValue)}</td></tr>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--><tr><th class="svelte-1fjphgs">Rate of Fire:</th><td>${escape_html(gun.rateOfFire)} shots/s</td></tr><tr><th class="svelte-1fjphgs">Reload Time:</th><td>${escape_html(gun.reloadTime)} s</td></tr><tr><th class="svelte-1fjphgs">Magazine Size:</th><td>${escape_html(gun.magazineSize)}</td></tr><tr><th class="svelte-1fjphgs">Projectile Speed:</th><td>${escape_html(gun.projectileSpeed)} m/s</td></tr><tr><th class="svelte-1fjphgs">Range:</th><td>${escape_html(gun.range)} m</td></tr></tbody></table> `);
			if (Object.keys(gun.opt).length) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<table class="svelte-1fjphgs"><thead class="svelte-1fjphgs"><tr class="svelte-1fjphgs"><th colspan="2" class="svelte-1fjphgs">Additional Properties</th></tr></thead><tbody>`);
				if (gun.opt.additionalShellDrop) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<tr><th class="svelte-1fjphgs">Additional Shell Drop:</th><td>${escape_html(gun.opt.additionalShellDrop)} m/s<sup>2</sup></td></tr>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
				if (gun.opt.aoeRadius) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<tr><th class="svelte-1fjphgs">AoE Radius:</th><td>${escape_html(gun.opt.aoeRadius.join("-"))} m</td></tr>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
				if (gun.opt.buckshots) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<tr><th class="svelte-1fjphgs">Buckshots:</th><td>${escape_html(gun.opt.buckshots)}</td></tr>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
				if (gun.opt.fireChance && gun.opt.fireChanceStacks) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<tr><th class="svelte-1fjphgs">Fire Ignition:</th><td>${escape_html(gun.opt.fireChance)}% chance of ${escape_html(gun.opt.fireChanceStacks.join("-"))} fire stacks</td></tr>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
				if (gun.opt.flareDuration && gun.opt.flareIllumination) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<tr><th class="svelte-1fjphgs">Flare Duration:</th><td>${escape_html(gun.opt.flareDuration)} s</td></tr> <tr><th class="svelte-1fjphgs">Flare Illumination:</th><td>${escape_html(gun.opt.flareIllumination)} lux</td></tr>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
				if (gun.opt.knockback) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<tr><th class="svelte-1fjphgs">Knockback:</th><td>${escape_html(gun.opt.knockback)} kN*s</td></tr>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
				if (gun.opt.mineImpulse) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<tr><th class="svelte-1fjphgs">Mine Impulse:</th><td>${escape_html(gun.opt.mineImpulse)} kN*s</td></tr>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
				if (gun.opt.pullDuration && gun.opt.pullStrength) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<tr><th class="svelte-1fjphgs">Pull Duration:</th><td>${escape_html(gun.opt.pullDuration)}s</td></tr> <tr><th class="svelte-1fjphgs">Pull Strength:</th><td>${escape_html(gun.opt.pullStrength)} kN*s</td></tr>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></tbody></table>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <table class="svelte-1fjphgs"><thead class="svelte-1fjphgs"><tr class="svelte-1fjphgs"><th colspan="3" class="svelte-1fjphgs">Movement and Arcs</th></tr></thead><tbody><tr><th class="svelte-1fjphgs">Left/Right:</th><td>${escape_html(gun.angles[0])}°</td><td>${escape_html(gun.angles[1])}°</td></tr><tr><th class="svelte-1fjphgs">Up/Down:</th><td>${escape_html(gun.angles[2])}°</td><td>${escape_html(gun.angles[3])}°</td></tr></tbody></table></article>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { toc });
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-VQAgfH68.js.map
