<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { GUN_DIAGRAM_COLORS } from '#lib/components/ShipGunArcDiagram.svelte';
	import type { ShipModelView } from '#lib/server/server-config/ship-models.ts';
	import { computeSideViewReaches, formatGunSize, type ShipBuilderGun } from '#lib/ship-builder.ts';

	let {
		ship,
		equippedGuns,
		highlightedSlot = $bindable<string | null>(null),
	}: {
		ship: ShipModelView;
		equippedGuns: Array<ShipBuilderGun | null>;
		highlightedSlot?: string | null;
	} = $props();

	type RangeScaleOption = 'auto' | 500 | 1000 | 1500 | 2500 | 3000;
	const RANGE_OPTIONS: Array<{ value: RangeScaleOption; label: string }> = [
		{ value: 'auto', label: 'Auto' },
		{ value: 500, label: '500m' },
		{ value: 1000, label: '1000m' },
		{ value: 1500, label: '1500m' },
		{ value: 2500, label: '2500m' },
		{ value: 3000, label: '3000m' },
	];
	const AUTO_CEILINGS = [500, 750, 1000, 1500, 2000, 2500, 3000];

	let rangeScale = $state<RangeScaleOption>('auto');

	const VIEW_SIZE = 440;
	const CENTER = VIEW_SIZE / 2;
	const MAX_RADIUS = 180;
	const HULL_HALF_MAX = 36;
	const EMPTY_ARROW_LEN = 24;

	let maxEquippedRange = $derived.by(() => {
		let max = 0;
		for (const gun of equippedGuns) {
			if (gun && gun.range > max) max = gun.range;
		}
		return max;
	});

	let displayMaxRange = $derived.by(() => {
		if (rangeScale !== 'auto') return rangeScale;
		if (maxEquippedRange <= 0) return 1000;
		return (
			AUTO_CEILINGS.find((c) => c >= maxEquippedRange) ?? Math.ceil(maxEquippedRange / 500) * 500
		);
	});

	let rangeRings = $derived(
		[0.25, 0.5, 0.75, 1].map((frac) => ({
			r: MAX_RADIUS * frac,
			label: `${Math.round(displayMaxRange * frac)}m`,
		})),
	);

	function topDirVector(deg: number): { dx: number; dy: number } {
		const rad = (deg * Math.PI) / 180;
		return { dx: Math.sin(rad), dy: -Math.cos(rad) };
	}

	function buildTopArcPath(
		cx: number,
		cy: number,
		facingYaw: number,
		minYaw: number,
		maxYaw: number,
		radius: number,
	): string {
		const startVec = topDirVector(facingYaw + minYaw);
		const endVec = topDirVector(facingYaw + maxYaw);
		const x1 = cx + startVec.dx * radius;
		const y1 = cy + startVec.dy * radius;
		const x2 = cx + endVec.dx * radius;
		const y2 = cy + endVec.dy * radius;
		const largeArc = maxYaw - minYaw > 180 ? 1 : 0;
		return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
	}

	function buildSidePitchPath(
		cx: number,
		cy: number,
		direction: 'forward' | 'aft',
		minPitch: number,
		maxPitch: number,
		radius: number,
	): string {
		const toRad = Math.PI / 180;
		const xSign = direction === 'forward' ? 1 : -1;
		// Sweep clockwise from upper-right -> lower-right (forward), or lower-left -> upper-left (aft)
		const startPitch = direction === 'forward' ? maxPitch : minPitch;
		const endPitch = direction === 'forward' ? minPitch : maxPitch;

		const x1 = cx + xSign * Math.cos(startPitch * toRad) * radius;
		const y1 = cy - Math.sin(startPitch * toRad) * radius;
		const x2 = cx + xSign * Math.cos(endPitch * toRad) * radius;
		const y2 = cy - Math.sin(endPitch * toRad) * radius;
		const largeArc = Math.max(0, maxPitch - minPitch) > 180 ? 1 : 0;
		return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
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
		const baseLen = Math.max(0, length - 6);
		const baseX = gx + dx * baseLen;
		const baseY = gy + dy * baseLen;
		const perpX = -dy * 3.5;
		const perpY = dx * 3.5;
		const headPoints = `${tipX.toFixed(2)},${tipY.toFixed(2)} ${(baseX + perpX).toFixed(2)},${(baseY + perpY).toFixed(2)} ${(baseX - perpX).toFixed(2)},${(baseY - perpY).toFixed(2)}`;
		return { lineX: baseX, lineY: baseY, headPoints };
	}

	let topLayout = $derived.by(() => {
		let maxAbsX = ship.extentsX > 0 ? ship.extentsX : 0;
		let maxAbsZ = ship.extentsZ > 0 ? ship.extentsZ : 0;
		for (const slot of ship.gunSlots) {
			maxAbsX = Math.max(maxAbsX, Math.abs(slot.positionX));
			maxAbsZ = Math.max(maxAbsZ, Math.abs(slot.positionZ));
		}
		const maxCoord = Math.max(maxAbsX, maxAbsZ, 1);
		const hullScale = HULL_HALF_MAX / maxCoord;
		const rangeToPx = MAX_RADIUS / displayMaxRange;

		const rawHalfW = (ship.extentsX > 0 ? ship.extentsX : maxAbsX * 0.65) * hullScale;
		const rawHalfL = (ship.extentsZ > 0 ? ship.extentsZ : maxAbsZ * 0.85) * hullScale;
		const halfW = Math.max(10, Math.min(HULL_HALF_MAX, rawHalfW));
		const halfL = Math.max(18, Math.min(HULL_HALF_MAX, rawHalfL));

		const hullPoints = [
			`${CENTER},${(CENTER - halfL).toFixed(2)}`,
			`${(CENTER + halfW * 0.85).toFixed(2)},${(CENTER - halfL * 0.45).toFixed(2)}`,
			`${(CENTER + halfW).toFixed(2)},${(CENTER + halfL * 0.25).toFixed(2)}`,
			`${(CENTER + halfW * 0.65).toFixed(2)},${(CENTER + halfL).toFixed(2)}`,
			`${CENTER},${(CENTER + halfL * 0.92).toFixed(2)}`,
			`${(CENTER - halfW * 0.65).toFixed(2)},${(CENTER + halfL).toFixed(2)}`,
			`${(CENTER - halfW).toFixed(2)},${(CENTER + halfL * 0.25).toFixed(2)}`,
			`${(CENTER - halfW * 0.85).toFixed(2)},${(CENTER - halfL * 0.45).toFixed(2)}`,
		].join(' ');

		const plotted = ship.gunSlots.map((slot, idx) => {
			const gx = CENTER + slot.positionX * hullScale;
			const gy = CENTER - slot.positionZ * hullScale;
			const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length];
			const gun = equippedGuns[idx] ?? null;
			const facingDir = topDirVector(slot.facingYaw);

			if (!gun) {
				return {
					slot,
					gun: null,
					number: idx + 1,
					gx,
					gy,
					color,
					hasArc: false,
					isFullCircle: false,
					arcRadius: 0,
					arcPath: '',
					centerlineX: gx,
					centerlineY: gy,
					arrow: buildArrowPoints(gx, gy, facingDir.dx, facingDir.dy, EMPTY_ARROW_LEN),
				};
			}

			const sweep = gun.maxYaw - gun.minYaw;
			const isFullCircle = sweep >= 360;
			const arcRadius = Math.max(12, gun.range * rangeToPx);

			return {
				slot,
				gun,
				number: idx + 1,
				gx,
				gy,
				color,
				hasArc: sweep > 0,
				isFullCircle,
				arcRadius,
				arcPath:
					!isFullCircle && sweep > 0
						? buildTopArcPath(gx, gy, slot.facingYaw, gun.minYaw, gun.maxYaw, arcRadius)
						: '',
				centerlineX: gx + facingDir.dx * arcRadius,
				centerlineY: gy + facingDir.dy * arcRadius,
				arrow: null,
			};
		});

		return { hullPoints, plotted };
	});

	let sideLayout = $derived.by(() => {
		let maxAbsZ = ship.extentsZ > 0 ? ship.extentsZ : 0;
		let maxAbsY = ship.extentsY > 0 ? ship.extentsY : 0;
		for (const slot of ship.gunSlots) {
			maxAbsZ = Math.max(maxAbsZ, Math.abs(slot.positionZ));
			maxAbsY = Math.max(maxAbsY, Math.abs(slot.positionY));
		}
		const maxCoord = Math.max(maxAbsZ, maxAbsY * 1.1, 1);
		const hullScale = HULL_HALF_MAX / maxCoord;
		const rangeToPx = MAX_RADIUS / displayMaxRange;

		const halfL = Math.max(18, Math.min(HULL_HALF_MAX, (ship.extentsZ || maxAbsZ) * hullScale));
		const halfH = Math.max(
			12,
			Math.min(HULL_HALF_MAX * 0.85, (ship.extentsY || maxAbsY) * hullScale * 0.7),
		);

		const plotted = ship.gunSlots.map((slot, idx) => {
			// Side view: Bow right (+Z -> +x), Up (+Y -> -y)
			const gx = CENTER + slot.positionZ * hullScale;
			const gy = CENTER - slot.positionY * hullScale;
			const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length];
			const gun = equippedGuns[idx] ?? null;
			const facesRight = Math.abs(slot.facingYaw) <= 90;

			if (!gun) {
				return {
					slot,
					gun: null,
					number: idx + 1,
					gx,
					gy,
					color,
					forwardPath: '',
					aftPath: '',
					forwardRange: 0,
					aftRange: 0,
					arrow: buildArrowPoints(gx, gy, facesRight ? 1 : -1, 0, EMPTY_ARROW_LEN),
				};
			}

			const { forwardReach, aftReach } = computeSideViewReaches(
				slot.facingYaw,
				gun.minYaw,
				gun.maxYaw,
			);
			const forwardRange = gun.range * forwardReach;
			const aftRange = gun.range * aftReach;
			const forwardRadius = forwardReach > 0.05 ? Math.max(10, forwardRange * rangeToPx) : 0;
			const aftRadius = aftReach > 0.05 ? Math.max(10, aftRange * rangeToPx) : 0;

			return {
				slot,
				gun,
				number: idx + 1,
				gx,
				gy,
				color,
				forwardPath:
					forwardRadius > 0
						? buildSidePitchPath(gx, gy, 'forward', gun.minPitch, gun.maxPitch, forwardRadius)
						: '',
				aftPath:
					aftRadius > 0
						? buildSidePitchPath(gx, gy, 'aft', gun.minPitch, gun.maxPitch, aftRadius)
						: '',
				forwardRange,
				aftRange,
				arrow: null,
			};
		});

		return { halfL, halfH, plotted };
	});

	function getOpacity(slotName: string, active: number, dimmed: number): number {
		if (!highlightedSlot) return active;
		return highlightedSlot === slotName ? Math.min(1, active + 0.15) : dimmed;
	}
</script>

<div class="mb-3 flex flex-wrap items-center gap-2">
	<span class="text-sm font-medium">Range Scale:</span>
	{#each RANGE_OPTIONS as opt (opt.value)}
		<Button
			variant={rangeScale === opt.value ? 'default' : 'outline'}
			size="sm"
			onclick={() => (rangeScale = opt.value)}
		>
			{opt.label}
		</Button>
	{/each}
	<span class="ml-auto text-xs text-muted-foreground">
		Max ring: {displayMaxRange.toLocaleString()}m
		{#if rangeScale !== 'auto' && maxEquippedRange > displayMaxRange}
			(clipped — longest gun is {Math.round(maxEquippedRange).toLocaleString()}m)
		{/if}
	</span>
</div>

<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
	<div class="flex flex-col items-center">
		<div class="mb-1 text-sm font-medium">Top View (Yaw Arc & Range)</div>
		<svg
			viewBox="0 0 {VIEW_SIZE} {VIEW_SIZE}"
			class="aspect-square w-full max-w-[440px] rounded border bg-muted/20"
			role="img"
			aria-label="Top-down ship gun yaw arc and range diagram"
		>
			<defs>
				<clipPath id="sb-top-clip">
					<rect x="0" y="0" width={VIEW_SIZE} height={VIEW_SIZE} />
				</clipPath>
			</defs>

			<!-- Concentric range rings -->
			{#each rangeRings as ring}
				<circle
					cx={CENTER}
					cy={CENTER}
					r={ring.r}
					fill="none"
					stroke="currentColor"
					stroke-opacity="0.14"
					stroke-dasharray="3 3"
				/>
				<text
					x={CENTER + 4}
					y={CENTER - ring.r + 10}
					font-size="9"
					fill="currentColor"
					fill-opacity="0.55"
				>
					{ring.label}
				</text>
			{/each}

			<!-- Axes -->
			<line
				x1={CENTER}
				y1={24}
				x2={CENTER}
				y2={VIEW_SIZE - 24}
				stroke="currentColor"
				stroke-opacity="0.12"
			/>
			<line
				x1={24}
				y1={CENTER}
				x2={VIEW_SIZE - 24}
				y2={CENTER}
				stroke="currentColor"
				stroke-opacity="0.12"
			/>

			<!-- Orientation labels -->
			<text
				x={CENTER}
				y={16}
				text-anchor="middle"
				font-size="10"
				font-weight="600"
				fill="currentColor"
				fill-opacity="0.65"
				letter-spacing="0.08em"
			>
				BOW
			</text>
			<text
				x={CENTER}
				y={VIEW_SIZE - 8}
				text-anchor="middle"
				font-size="10"
				font-weight="600"
				fill="currentColor"
				fill-opacity="0.55"
				letter-spacing="0.08em"
			>
				STERN
			</text>
			<text
				x={14}
				y={CENTER + 3}
				text-anchor="start"
				font-size="9"
				font-weight="600"
				fill="currentColor"
				fill-opacity="0.55"
			>
				PORT
			</text>
			<text
				x={VIEW_SIZE - 14}
				y={CENTER + 3}
				text-anchor="end"
				font-size="9"
				font-weight="600"
				fill="currentColor"
				fill-opacity="0.55"
			>
				STBD
			</text>

			<!-- Gun arcs -->
			<g clip-path="url(#sb-top-clip)">
				{#each topLayout.plotted as p (p.slot.slot)}
					{#if p.gun && p.hasArc}
						{#if p.isFullCircle}
							<circle
								cx={p.gx}
								cy={p.gy}
								r={p.arcRadius}
								fill={p.color}
								fill-opacity={getOpacity(p.slot.slot, 0.16, 0.04)}
								stroke={p.color}
								stroke-opacity={getOpacity(p.slot.slot, 0.75, 0.2)}
								stroke-width={highlightedSlot === p.slot.slot ? 2 : 1.1}
							/>
						{:else}
							<path
								d={p.arcPath}
								fill={p.color}
								fill-opacity={getOpacity(p.slot.slot, 0.18, 0.04)}
								stroke={p.color}
								stroke-opacity={getOpacity(p.slot.slot, 0.8, 0.2)}
								stroke-width={highlightedSlot === p.slot.slot ? 2 : 1.1}
							/>
						{/if}
						<line
							x1={p.gx}
							y1={p.gy}
							x2={p.centerlineX}
							y2={p.centerlineY}
							stroke={p.color}
							stroke-opacity={getOpacity(p.slot.slot, 0.7, 0.15)}
							stroke-width="1"
							stroke-dasharray="4 3"
						/>
					{:else if p.arrow}
						<line
							x1={p.gx}
							y1={p.gy}
							x2={p.arrow.lineX}
							y2={p.arrow.lineY}
							stroke={p.color}
							stroke-opacity={getOpacity(p.slot.slot, 0.9, 0.25)}
							stroke-width="1.75"
						/>
						<polygon
							points={p.arrow.headPoints}
							fill={p.color}
							fill-opacity={getOpacity(p.slot.slot, 0.9, 0.25)}
						/>
					{/if}
				{/each}
			</g>

			<!-- Ship hull -->
			<polygon
				points={topLayout.hullPoints}
				fill="currentColor"
				fill-opacity="0.1"
				stroke="currentColor"
				stroke-opacity="0.45"
				stroke-width="1.5"
			/>

			<!-- Slot markers -->
			{#each topLayout.plotted as p (p.slot.slot)}
				<g
					class="cursor-pointer"
					role="presentation"
					opacity={getOpacity(p.slot.slot, 1, 0.35)}
					onmouseenter={() => (highlightedSlot = p.slot.slot)}
					onmouseleave={() => {
						if (highlightedSlot === p.slot.slot) highlightedSlot = null;
					}}
				>
					<title>
						#{p.number}
						{p.slot.slot} ({formatGunSize(p.slot.size)}) — {p.gun
							? `${p.gun.nameEn} (${Math.round(p.gun.range)}m, ${p.gun.minYaw}°/${p.gun.maxYaw}°)`
							: 'Empty'}
					</title>
					<circle
						cx={p.gx}
						cy={p.gy}
						r={highlightedSlot === p.slot.slot ? 9.5 : 8}
						fill={p.color}
						stroke="white"
						stroke-width="1.5"
					/>
					<text
						x={p.gx}
						y={p.gy + 0.5}
						text-anchor="middle"
						dominant-baseline="central"
						font-size="9.5"
						font-weight="700"
						fill="white"
					>
						{p.number}
					</text>
				</g>
			{/each}
		</svg>
	</div>

	<div class="flex flex-col items-center">
		<div class="mb-1 text-sm font-medium">Side View (Pitch Arc & Projected Range)</div>
		<svg
			viewBox="0 0 {VIEW_SIZE} {VIEW_SIZE}"
			class="aspect-square w-full max-w-[440px] rounded border bg-muted/20"
			role="img"
			aria-label="Side-profile ship gun pitch arc and projected range diagram"
		>
			<defs>
				<clipPath id="sb-side-clip">
					<rect x="0" y="0" width={VIEW_SIZE} height={VIEW_SIZE} />
				</clipPath>
			</defs>

			<!-- Concentric range rings -->
			{#each rangeRings as ring}
				<circle
					cx={CENTER}
					cy={CENTER}
					r={ring.r}
					fill="none"
					stroke="currentColor"
					stroke-opacity="0.14"
					stroke-dasharray="3 3"
				/>
				<text
					x={CENTER + 4}
					y={CENTER - ring.r + 10}
					font-size="9"
					fill="currentColor"
					fill-opacity="0.55"
				>
					{ring.label}
				</text>
			{/each}

			<!-- Horizon & vertical axis -->
			<line
				x1={24}
				y1={CENTER}
				x2={VIEW_SIZE - 24}
				y2={CENTER}
				stroke="currentColor"
				stroke-opacity="0.18"
				stroke-dasharray="4 3"
			/>
			<line
				x1={CENTER}
				y1={24}
				x2={CENTER}
				y2={VIEW_SIZE - 24}
				stroke="currentColor"
				stroke-opacity="0.12"
			/>

			<!-- Orientation labels -->
			<text
				x={VIEW_SIZE - 14}
				y={CENTER - 6}
				text-anchor="end"
				font-size="10"
				font-weight="600"
				fill="currentColor"
				fill-opacity="0.65"
				letter-spacing="0.08em"
			>
				BOW
			</text>
			<text
				x={14}
				y={CENTER - 6}
				text-anchor="start"
				font-size="10"
				font-weight="600"
				fill="currentColor"
				fill-opacity="0.55"
				letter-spacing="0.08em"
			>
				STERN
			</text>
			<text
				x={CENTER}
				y={16}
				text-anchor="middle"
				font-size="9"
				font-weight="600"
				fill="currentColor"
				fill-opacity="0.55"
			>
				UP
			</text>
			<text
				x={CENTER}
				y={VIEW_SIZE - 8}
				text-anchor="middle"
				font-size="9"
				font-weight="600"
				fill="currentColor"
				fill-opacity="0.55"
			>
				DOWN
			</text>

			<!-- Pitch arcs -->
			<g clip-path="url(#sb-side-clip)">
				{#each sideLayout.plotted as p (p.slot.slot)}
					{#if p.gun}
						{#if p.forwardPath}
							<path
								d={p.forwardPath}
								fill={p.color}
								fill-opacity={getOpacity(p.slot.slot, 0.18, 0.04)}
								stroke={p.color}
								stroke-opacity={getOpacity(p.slot.slot, 0.8, 0.2)}
								stroke-width={highlightedSlot === p.slot.slot ? 2 : 1.1}
							/>
						{/if}
						{#if p.aftPath}
							<path
								d={p.aftPath}
								fill={p.color}
								fill-opacity={getOpacity(p.slot.slot, 0.14, 0.03)}
								stroke={p.color}
								stroke-opacity={getOpacity(p.slot.slot, 0.65, 0.15)}
								stroke-width={highlightedSlot === p.slot.slot ? 2 : 1}
								stroke-dasharray="4 2"
							/>
						{/if}
					{:else if p.arrow}
						<line
							x1={p.gx}
							y1={p.gy}
							x2={p.arrow.lineX}
							y2={p.arrow.lineY}
							stroke={p.color}
							stroke-opacity={getOpacity(p.slot.slot, 0.9, 0.25)}
							stroke-width="1.75"
						/>
						<polygon
							points={p.arrow.headPoints}
							fill={p.color}
							fill-opacity={getOpacity(p.slot.slot, 0.9, 0.25)}
						/>
					{/if}
				{/each}
			</g>

			<!-- Stylized side-profile airship silhouette (balloon + lower hull) -->
			<ellipse
				cx={CENTER}
				cy={CENTER - sideLayout.halfH * 0.45}
				rx={sideLayout.halfL * 0.92}
				ry={sideLayout.halfH * 0.55}
				fill="currentColor"
				fill-opacity="0.08"
				stroke="currentColor"
				stroke-opacity="0.4"
				stroke-width="1.25"
			/>
			<path
				d={`M ${(CENTER - sideLayout.halfL * 0.68).toFixed(2)} ${(CENTER + sideLayout.halfH * 0.18).toFixed(2)} L ${(CENTER + sideLayout.halfL * 0.8).toFixed(2)} ${(CENTER + sideLayout.halfH * 0.18).toFixed(2)} L ${(CENTER + sideLayout.halfL * 0.52).toFixed(2)} ${(CENTER + sideLayout.halfH * 0.72).toFixed(2)} L ${(CENTER - sideLayout.halfL * 0.58).toFixed(2)} ${(CENTER + sideLayout.halfH * 0.72).toFixed(2)} Z`}
				fill="currentColor"
				fill-opacity="0.12"
				stroke="currentColor"
				stroke-opacity="0.45"
				stroke-width="1.5"
			/>

			<!-- Slot markers -->
			{#each sideLayout.plotted as p (p.slot.slot)}
				<g
					class="cursor-pointer"
					role="presentation"
					opacity={getOpacity(p.slot.slot, 1, 0.35)}
					onmouseenter={() => (highlightedSlot = p.slot.slot)}
					onmouseleave={() => {
						if (highlightedSlot === p.slot.slot) highlightedSlot = null;
					}}
				>
					<title>
						#{p.number}
						{p.slot.slot} ({formatGunSize(p.slot.size)}) — {p.gun
							? `${p.gun.nameEn} (pitch ${p.gun.minPitch}°/${p.gun.maxPitch}°, fwd ${Math.round(p.forwardRange)}m / aft ${Math.round(p.aftRange)}m)`
							: 'Empty'}
					</title>
					<circle
						cx={p.gx}
						cy={p.gy}
						r={highlightedSlot === p.slot.slot ? 9.5 : 8}
						fill={p.color}
						stroke="white"
						stroke-width="1.5"
					/>
					<text
						x={p.gx}
						y={p.gy + 0.5}
						text-anchor="middle"
						dominant-baseline="central"
						font-size="9.5"
						font-weight="700"
						fill="white"
					>
						{p.number}
					</text>
				</g>
			{/each}
		</svg>
	</div>
</div>

<p class="mt-2 text-xs text-muted-foreground">
	Side View projects each gun's pitch arc and effective forward/aft range onto the bow-stern plane
	based on its horizontal yaw sweep (dashed wedges indicate aft reach). Hover a slot row or marker
	to isolate it.
</p>
