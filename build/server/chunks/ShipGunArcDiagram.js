import { a as derived, kt as attr, s as ensure_array_like, zt as escape_html } from "./server2.js";
// src/lib/components/ShipGunArcDiagram.svelte
var GUN_DIAGRAM_COLORS = [
	"#e11d48",
	"#2563eb",
	"#16a34a",
	"#d97706",
	"#9333ea",
	"#0891b2",
	"#ea580c",
	"#db2777"
];
function ShipGunArcDiagram($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { items, extentsX, extentsZ } = $$props;
		const CENTER = 110;
		const HULL_BOX_HALF = 46;
		const ARC_RADIUS = 52;
		const ARROW_LENGTH = 36;
		function dirVector(deg) {
			const rad = deg * Math.PI / 180;
			return {
				dx: Math.sin(rad),
				dy: -Math.cos(rad)
			};
		}
		function buildArcWedgePath(cx, cy, facingYaw, yawMin, yawMax, radius) {
			const startVec = dirVector(facingYaw + yawMin);
			const endVec = dirVector(facingYaw + yawMax);
			const x1 = cx + startVec.dx * radius;
			const y1 = cy + startVec.dy * radius;
			const x2 = cx + endVec.dx * radius;
			const y2 = cy + endVec.dy * radius;
			const largeArc = yawMax - yawMin > 180 ? 1 : 0;
			return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
		}
		function buildArrowPoints(gx, gy, dx, dy, length) {
			const tipX = gx + dx * length;
			const tipY = gy + dy * length;
			const baseLen = length - 7;
			const baseX = gx + dx * baseLen;
			const baseY = gy + dy * baseLen;
			const perpX = -dy * 4;
			const perpY = dx * 4;
			return {
				lineX: baseX,
				lineY: baseY,
				headPoints: `${tipX.toFixed(2)},${tipY.toFixed(2)} ${(baseX + perpX).toFixed(2)},${(baseY + perpY).toFixed(2)} ${(baseX - perpX).toFixed(2)},${(baseY - perpY).toFixed(2)}`
			};
		}
		let layout = derived(() => {
			let maxAbsX = extentsX > 0 ? extentsX : 0;
			let maxAbsZ = extentsZ > 0 ? extentsZ : 0;
			for (const item of items) {
				maxAbsX = Math.max(maxAbsX, Math.abs(item.positionX));
				maxAbsZ = Math.max(maxAbsZ, Math.abs(item.positionZ));
			}
			const scale = HULL_BOX_HALF / Math.max(maxAbsX, maxAbsZ, 1);
			const rawHalfW = (extentsX > 0 ? extentsX : maxAbsX * .65) * scale;
			const rawHalfL = (extentsZ > 0 ? extentsZ : maxAbsZ * .85) * scale;
			const hullHalfW = Math.max(12, Math.min(HULL_BOX_HALF, rawHalfW));
			const hullHalfL = Math.max(22, Math.min(HULL_BOX_HALF, rawHalfL));
			return {
				hullPoints: [
					`${CENTER},${(CENTER - hullHalfL).toFixed(2)}`,
					`${(CENTER + hullHalfW * .85).toFixed(2)},${(CENTER - hullHalfL * .45).toFixed(2)}`,
					`${(CENTER + hullHalfW).toFixed(2)},${(CENTER + hullHalfL * .25).toFixed(2)}`,
					`${(CENTER + hullHalfW * .65).toFixed(2)},${(CENTER + hullHalfL).toFixed(2)}`,
					`${CENTER},${(CENTER + hullHalfL * .92).toFixed(2)}`,
					`${(CENTER - hullHalfW * .65).toFixed(2)},${(CENTER + hullHalfL).toFixed(2)}`,
					`${(CENTER - hullHalfW).toFixed(2)},${(CENTER + hullHalfL * .25).toFixed(2)}`,
					`${(CENTER - hullHalfW * .85).toFixed(2)},${(CENTER - hullHalfL * .45).toFixed(2)}`
				].join(" "),
				hullHalfL,
				plotted: items.map((item, idx) => {
					const gx = CENTER + item.positionX * scale;
					const gy = CENTER - item.positionZ * scale;
					const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length];
					const yawMin = item.yawMin ?? 0;
					const yawMax = item.yawMax ?? 0;
					const sweep = yawMax - yawMin;
					const hasArc = (yawMin !== 0 || yawMax !== 0) && sweep > 0;
					const isFullCircle = hasArc && sweep >= 360;
					const facingDir = dirVector(item.facingYaw);
					const isLarge = item.size === "MEDIUM" || item.size === "LARGE" || item.size === "AI_LARGE";
					return {
						item,
						number: idx + 1,
						gx,
						gy,
						color,
						radius: isLarge ? 8.5 : 7,
						hasArc,
						isFullCircle,
						arcPath: hasArc && !isFullCircle ? buildArcWedgePath(gx, gy, item.facingYaw, yawMin, yawMax, ARC_RADIUS) : "",
						centerlineX: gx + facingDir.dx * ARC_RADIUS,
						centerlineY: gy + facingDir.dy * ARC_RADIUS,
						arrow: !hasArc ? buildArrowPoints(gx, gy, facingDir.dx, facingDir.dy, ARROW_LENGTH) : null
					};
				})
			};
		});
		$$renderer.push(`<svg viewBox="0 0 220 220" class="h-52 w-52 shrink-0 rounded border bg-muted/20" role="img" aria-label="Top-down gun facing and firing arc diagram"><line${attr("x1", CENTER)}${attr("y1", 14)}${attr("x2", CENTER)}${attr("y2", 210)} stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="3 3"></line><line${attr("x1", 10)}${attr("y1", CENTER)}${attr("x2", 210)}${attr("y2", CENTER)} stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="3 3"></line><text${attr("x", CENTER)}${attr("y", 11)} text-anchor="middle" font-size="8" font-weight="600" fill="currentColor" fill-opacity="0.55" letter-spacing="0.08em">BOW</text><polygon${attr("points", layout().hullPoints)} fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.25"></polygon><!--[-->`);
		const each_array = ensure_array_like(layout().plotted);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let gun = each_array[$$index];
			if (gun.hasArc) {
				$$renderer.push("<!--[0-->");
				if (gun.isFullCircle) $$renderer.push(`<!--[0--><circle${attr("cx", gun.gx)}${attr("cy", gun.gy)}${attr("r", ARC_RADIUS)}${attr("fill", gun.color)} fill-opacity="0.16"${attr("stroke", gun.color)} stroke-opacity="0.6" stroke-width="1"></circle>`);
				else $$renderer.push(`<!--[-1--><path${attr("d", gun.arcPath)}${attr("fill", gun.color)} fill-opacity="0.18"${attr("stroke", gun.color)} stroke-opacity="0.65" stroke-width="1"></path>`);
				$$renderer.push(`<!--]--><line${attr("x1", gun.gx)}${attr("y1", gun.gy)}${attr("x2", gun.centerlineX)}${attr("y2", gun.centerlineY)}${attr("stroke", gun.color)} stroke-opacity="0.7" stroke-width="1" stroke-dasharray="3 2"></line>`);
			} else if (gun.arrow) $$renderer.push(`<!--[1--><line${attr("x1", gun.gx)}${attr("y1", gun.gy)}${attr("x2", gun.arrow.lineX)}${attr("y2", gun.arrow.lineY)}${attr("stroke", gun.color)} stroke-width="1.75"></line><polygon${attr("points", gun.arrow.headPoints)}${attr("fill", gun.color)}></polygon>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--><!--[-->`);
		const each_array_1 = ensure_array_like(layout().plotted);
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let gun = each_array_1[$$index_1];
			$$renderer.push(`<g><title>#${escape_html(gun.number)}${escape_html(gun.item.label)} (${escape_html(gun.item.slot)})</title><circle${attr("cx", gun.gx)}${attr("cy", gun.gy)}${attr("r", gun.radius)}${attr("fill", gun.color)} stroke="white" stroke-width="1.25"></circle><text${attr("x", gun.gx)}${attr("y", gun.gy + .5)} text-anchor="middle" dominant-baseline="central"${attr("font-size", gun.radius > 7.5 ? "9.5" : "8.5")} font-weight="700" fill="white">${escape_html(gun.number)}</text></g>`);
		}
		$$renderer.push(`<!--]--></svg>`);
	});
}
export { ShipGunArcDiagram as n, GUN_DIAGRAM_COLORS as t };

//# sourceMappingURL=ShipGunArcDiagram.js.map