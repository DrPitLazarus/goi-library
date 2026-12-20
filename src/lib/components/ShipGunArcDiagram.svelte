<script module lang="ts">
	export const GUN_DIAGRAM_COLORS = [
		'#e11d48',
		'#2563eb',
		'#16a34a',
		'#d97706',
		'#9333ea',
		'#0891b2',
		'#ea580c',
		'#db2777',
	] as const;
</script>

<script lang="ts">
	export interface GunDiagramItem {
		slot: string;
		label: string;
		size: string;
		positionX: number;
		positionZ: number;
		facingYaw: number;
		yawMin?: number;
		yawMax?: number;
	}

	let {
		items,
		extentsX,
		extentsZ,
	}: {
		items: GunDiagramItem[];
		extentsX: number;
		extentsZ: number;
	} = $props();

	const SIZE = 220;
	const CENTER = SIZE / 2;
	const HULL_BOX_HALF = 46;
	const ARC_RADIUS = 52;
	const ARROW_LENGTH = 36;

	function dirVector(deg: number): { dx: number; dy: number } {
		const rad = (deg * Math.PI) / 180;
		return { dx: Math.sin(rad), dy: -Math.cos(rad) };
	}

	function buildArcWedgePath(
		cx: number,
		cy: number,
		facingYaw: number,
		yawMin: number,
		yawMax: number,
		radius: number,
	): string {
		const startVec = dirVector(facingYaw + yawMin);
		const endVec = dirVector(facingYaw + yawMax);
		const x1 = cx + startVec.dx * radius;
		const y1 = cy + startVec.dy * radius;
		const x2 = cx + endVec.dx * radius;
		const y2 = cy + endVec.dy * radius;
		const largeArc = yawMax - yawMin > 180 ? 1 : 0;
		return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
	}

	function buildArrowPoints(
		gx: number,
		gy: number,
		dx: number,
		dy: number,
		length: number,
	): { lineX: number; lineY: number; headPoints: string } {
		const tipX = gx + dx * length;
		const tipY = gy + dy * length;
		const baseLen = length - 7;
		const baseX = gx + dx * baseLen;
		const baseY = gy + dy * baseLen;
		const perpX = -dy * 4;
		const perpY = dx * 4;
		const headPoints = `${tipX.toFixed(2)},${tipY.toFixed(2)} ${(baseX + perpX).toFixed(2)},${(baseY + perpY).toFixed(2)} ${(baseX - perpX).toFixed(2)},${(baseY - perpY).toFixed(2)}`;
		return { lineX: baseX, lineY: baseY, headPoints };
	}

	let layout = $derived.by(() => {
		let maxAbsX = extentsX > 0 ? extentsX : 0;
		let maxAbsZ = extentsZ > 0 ? extentsZ : 0;
		for (const item of items) {
			maxAbsX = Math.max(maxAbsX, Math.abs(item.positionX));
			maxAbsZ = Math.max(maxAbsZ, Math.abs(item.positionZ));
		}
		const maxCoord = Math.max(maxAbsX, maxAbsZ, 1);
		const scale = HULL_BOX_HALF / maxCoord;

		const rawHalfW = (extentsX > 0 ? extentsX : maxAbsX * 0.65) * scale;
		const rawHalfL = (extentsZ > 0 ? extentsZ : maxAbsZ * 0.85) * scale;
		const hullHalfW = Math.max(12, Math.min(HULL_BOX_HALF, rawHalfW));
		const hullHalfL = Math.max(22, Math.min(HULL_BOX_HALF, rawHalfL));

		const hullPoints = [
			`${CENTER},${(CENTER - hullHalfL).toFixed(2)}`,
			`${(CENTER + hullHalfW * 0.85).toFixed(2)},${(CENTER - hullHalfL * 0.45).toFixed(2)}`,
			`${(CENTER + hullHalfW).toFixed(2)},${(CENTER + hullHalfL * 0.25).toFixed(2)}`,
			`${(CENTER + hullHalfW * 0.65).toFixed(2)},${(CENTER + hullHalfL).toFixed(2)}`,
			`${CENTER},${(CENTER + hullHalfL * 0.92).toFixed(2)}`,
			`${(CENTER - hullHalfW * 0.65).toFixed(2)},${(CENTER + hullHalfL).toFixed(2)}`,
			`${(CENTER - hullHalfW).toFixed(2)},${(CENTER + hullHalfL * 0.25).toFixed(2)}`,
			`${(CENTER - hullHalfW * 0.85).toFixed(2)},${(CENTER - hullHalfL * 0.45).toFixed(2)}`,
		].join(' ');

		const plotted = items.map((item, idx) => {
			const gx = CENTER + item.positionX * scale;
			const gy = CENTER - item.positionZ * scale;
			const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length];
			const yawMin = item.yawMin ?? 0;
			const yawMax = item.yawMax ?? 0;
			const sweep = yawMax - yawMin;
			const hasArc = (yawMin !== 0 || yawMax !== 0) && sweep > 0;
			const isFullCircle = hasArc && sweep >= 360;
			const facingDir = dirVector(item.facingYaw);
			const isLarge = item.size === 'MEDIUM' || item.size === 'LARGE' || item.size === 'AI_LARGE';

			return {
				item,
				number: idx + 1,
				gx,
				gy,
				color,
				radius: isLarge ? 8.5 : 7,
				hasArc,
				isFullCircle,
				arcPath:
					hasArc && !isFullCircle
						? buildArcWedgePath(gx, gy, item.facingYaw, yawMin, yawMax, ARC_RADIUS)
						: '',
				centerlineX: gx + facingDir.dx * ARC_RADIUS,
				centerlineY: gy + facingDir.dy * ARC_RADIUS,
				arrow: !hasArc ? buildArrowPoints(gx, gy, facingDir.dx, facingDir.dy, ARROW_LENGTH) : null,
			};
		});

		return { hullPoints, hullHalfL, plotted };
	});
</script>

<svg
	viewBox="0 0 {SIZE} {SIZE}"
	class="h-52 w-52 shrink-0 rounded border bg-muted/20"
	role="img"
	aria-label="Top-down gun facing and firing arc diagram"
>
	<line
		x1={CENTER}
		y1={14}
		x2={CENTER}
		y2={SIZE - 10}
		stroke="currentColor"
		stroke-opacity="0.12"
		stroke-dasharray="3 3"
	/>
	<line
		x1={10}
		y1={CENTER}
		x2={SIZE - 10}
		y2={CENTER}
		stroke="currentColor"
		stroke-opacity="0.12"
		stroke-dasharray="3 3"
	/>

	<text
		x={CENTER}
		y={11}
		text-anchor="middle"
		font-size="8"
		font-weight="600"
		fill="currentColor"
		fill-opacity="0.55"
		letter-spacing="0.08em"
	>
		BOW
	</text>

	<polygon
		points={layout.hullPoints}
		fill="currentColor"
		fill-opacity="0.08"
		stroke="currentColor"
		stroke-opacity="0.35"
		stroke-width="1.25"
	/>

	{#each layout.plotted as gun (gun.item.slot)}
		{#if gun.hasArc}
			{#if gun.isFullCircle}
				<circle
					cx={gun.gx}
					cy={gun.gy}
					r={ARC_RADIUS}
					fill={gun.color}
					fill-opacity="0.16"
					stroke={gun.color}
					stroke-opacity="0.6"
					stroke-width="1"
				/>
			{:else}
				<path
					d={gun.arcPath}
					fill={gun.color}
					fill-opacity="0.18"
					stroke={gun.color}
					stroke-opacity="0.65"
					stroke-width="1"
				/>
			{/if}
			<line
				x1={gun.gx}
				y1={gun.gy}
				x2={gun.centerlineX}
				y2={gun.centerlineY}
				stroke={gun.color}
				stroke-opacity="0.7"
				stroke-width="1"
				stroke-dasharray="3 2"
			/>
		{:else if gun.arrow}
			<line
				x1={gun.gx}
				y1={gun.gy}
				x2={gun.arrow.lineX}
				y2={gun.arrow.lineY}
				stroke={gun.color}
				stroke-width="1.75"
			/>
			<polygon points={gun.arrow.headPoints} fill={gun.color} />
		{/if}
	{/each}

	{#each layout.plotted as gun (gun.item.slot)}
		<g>
			<title>#{gun.number} {gun.item.label} ({gun.item.slot})</title>
			<circle
				cx={gun.gx}
				cy={gun.gy}
				r={gun.radius}
				fill={gun.color}
				stroke="white"
				stroke-width="1.25"
			/>
			<text
				x={gun.gx}
				y={gun.gy + 0.5}
				text-anchor="middle"
				dominant-baseline="central"
				font-size={gun.radius > 7.5 ? '9.5' : '8.5'}
				font-weight="700"
				fill="white"
			>
				{gun.number}
			</text>
		</g>
	{/each}
</svg>
