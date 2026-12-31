<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';
	import VersionChangeSummary from '#lib/components/VersionChangeSummary.svelte';
	import ShipGunArcDiagram, { GUN_DIAGRAM_COLORS } from '#lib/components/ShipGunArcDiagram.svelte';

	let { data } = $props();

	let currentUrl = $derived(page.shallow?.url ?? page.url);

	let categoryFilter = $derived.by<'all' | 'player' | 'npc'>(() => {
		const raw = currentUrl.searchParams.get('category');
		if (raw === 'player' || raw === 'npc') return raw;
		return 'all';
	});
	let urlSearchQuery = $derived(currentUrl.searchParams.get('q') ?? '');
	let searchQuery = $state(untrack(() => urlSearchQuery));
	let lastSyncedQ = untrack(() => urlSearchQuery);

	let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

	function buildCurrentUrl(updates?: { category?: 'all' | 'player' | 'npc'; q?: string }): string {
		const params = new URLSearchParams(currentUrl.search);

		const nextCategory = updates?.category !== undefined ? updates.category : categoryFilter;
		if (!nextCategory || nextCategory === 'all') params.delete('category');
		else params.set('category', nextCategory);

		const nextQ = (updates?.q !== undefined ? updates.q : searchQuery).trim();

		if (!nextQ) params.delete('q');
		else params.set('q', nextQ);

		return params.size > 0 ? `${currentUrl.pathname}?${params.toString()}` : currentUrl.pathname;
	}

	function setCategoryFilter(next: 'all' | 'player' | 'npc') {
		if (categoryFilter === next) return;
		categoryFilter = next;
		void goto(buildCurrentUrl({ category: next }), {
			shallow: true,
			replace: true,
			state: page.state,
		});
	}

	function handleSearchInput() {
		if (searchDebounceTimer) {
			clearTimeout(searchDebounceTimer);
		}
		searchDebounceTimer = setTimeout(() => {
			searchDebounceTimer = null;
			const trimmed = searchQuery.trim();
			lastSyncedQ = trimmed;
			void goto(buildCurrentUrl({ q: trimmed }), {
				shallow: true,
				replace: true,
				state: page.state,
			});
		}, 200);
	}

	$effect(() => {
		const nextQ = urlSearchQuery;
		if (nextQ !== lastSyncedQ) {
			lastSyncedQ = nextQ;
			searchQuery = nextQ;
			if (searchDebounceTimer) {
				clearTimeout(searchDebounceTimer);
				searchDebounceTimer = null;
			}
		}
	});

	$effect(() => {
		data.serverConfig.selectedVersion?.id;
		return () => {
			if (searchDebounceTimer) {
				clearTimeout(searchDebounceTimer);
				searchDebounceTimer = null;
			}
		};
	});

	let playerCount = $derived(data.ships.filter((s) => s.isPlayerShip).length);
	let npcCount = $derived(data.ships.filter((s) => !s.isPlayerShip).length);

	let addedCount = $derived(data.ships.filter((s) => s.changeType === 'added').length);
	let modifiedCount = $derived(data.ships.filter((s) => s.changeType === 'modified').length);
	let removedCount = $derived(data.removedShips.length);

	let filteredShips = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.ships.filter((ship) => {
			if (categoryFilter === 'player' && !ship.isPlayerShip) return false;
			if (categoryFilter === 'npc' && ship.isPlayerShip) return false;
			if (!q) return true;

			return (
				ship.name.toLowerCase().includes(q) ||
				ship.nameEn.toLowerCase().includes(q) ||
				String(ship.id).includes(q)
			);
		});
	});

	function formatNum(value: number, decimals = 2): string {
		if (!Number.isFinite(value)) return '0';
		return Number(value.toFixed(decimals)).toLocaleString(undefined, {
			maximumFractionDigits: decimals,
		});
	}

	function formatFacing(deg: number): string {
		if (!Number.isFinite(deg)) return '0° (Front)';
		const rounded = Math.round(deg * 10) / 10;
		const cleanDeg = Object.is(rounded, -0) ? 0 : rounded;
		let dir: string;
		if (Math.abs(cleanDeg) <= 22.5) dir = 'Front';
		else if (cleanDeg > 22.5 && cleanDeg <= 67.5) dir = 'Front-Right';
		else if (cleanDeg > 67.5 && cleanDeg <= 112.5) dir = 'Right';
		else if (cleanDeg > 112.5 && cleanDeg <= 157.5) dir = 'Rear-Right';
		else if (cleanDeg < -22.5 && cleanDeg >= -67.5) dir = 'Front-Left';
		else if (cleanDeg < -67.5 && cleanDeg >= -112.5) dir = 'Left';
		else if (cleanDeg < -112.5 && cleanDeg >= -157.5) dir = 'Rear-Left';
		else dir = 'Rear';
		return `${formatNum(cleanDeg, 1)}° (${dir})`;
	}

	function formatArcRange(min: number, max: number): string {
		if (min === 0 && max === 0) return '—';
		const fmt = (n: number) => `${n > 0 ? '+' : ''}${formatNum(n, 1)}°`;
		return `${fmt(min)} / ${fmt(max)}`;
	}

	function buildExplorerUrl(shipId: number): string {
		const params = new URLSearchParams({
			type: 'ShipModel',
			key: String(shipId),
		});
		const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
		const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
		if (selectedVersionId !== null && selectedVersionId !== latestVersionId) {
			params.set('v', String(selectedVersionId));
		}
		return `/server-config/explorer?${params.toString()}`;
	}

	function getBalloonEhpInfo(
		parts: (typeof data.ships)[number]['parts'],
	): { ehp: number; drPct: number } | null {
		const zeppelinParts = parts.filter((p) => p.type === 'ZEPPELIN');
		if (zeppelinParts.length === 0) return null;

		let rawHp = 0;
		let ehp = 0;
		for (const part of zeppelinParts) {
			rawHp += part.maxHealth;
			ehp +=
				part.damageResistance > 0 && part.damageResistance < 1
					? part.maxHealth / (1 - part.damageResistance)
					: part.maxHealth;
		}
		const drPct = rawHp > 0 ? (1 - rawHp / ehp) * 100 : 0;
		if (drPct <= 0.05) return null;
		return { ehp, drPct };
	}
</script>

<h1>{page.data.title}</h1>

<p>All ship models, flight physics stats, engines, and component parts from server config.</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<VersionChangeSummary
	show={Boolean(data.serverConfig.selectedVersion)}
	totalCount={data.ships.length}
	{addedCount}
	{modifiedCount}
	{removedCount}
	isInitialVersion={data.serverConfig.isInitialVersion}
/>

<div class="my-4 flex flex-wrap items-center gap-2">
	<Button
		variant={categoryFilter === 'all' ? 'default' : 'outline'}
		size="sm"
		onclick={() => setCategoryFilter('all')}
	>
		All ({data.ships.length})
	</Button>
	<Button
		variant={categoryFilter === 'player' ? 'default' : 'outline'}
		size="sm"
		onclick={() => setCategoryFilter('player')}
	>
		Player Ships ({playerCount})
	</Button>
	<Button
		variant={categoryFilter === 'npc' ? 'default' : 'outline'}
		size="sm"
		onclick={() => setCategoryFilter('npc')}
	>
		Alliance / NPC ({npcCount})
	</Button>
	<Input
		type="text"
		bind:value={searchQuery}
		oninput={handleSearchInput}
		placeholder="Search by name or ID..."
		class="ml-auto max-w-xs"
	/>
</div>

<p class="mb-4 text-sm text-muted-foreground">
	Showing {filteredShips.length.toLocaleString()} of {data.ships.length.toLocaleString()} ships
</p>

{#snippet partsTable(parts: (typeof data.ships)[number]['parts'])}
	<div class="overflow-x-auto">
		<table class="w-full text-sm">
			<thead>
				<tr>
					<th>ID</th>
					<th>Name</th>
					<th>Type</th>
					<th class="text-right">Max Health</th>
					<th class="text-right">ArmorNum</th>
					<th class="text-right">Dmg Res</th>
					<th class="text-right">Weight</th>
					<th class="text-right">Drag</th>
					<th class="text-right">Disable After</th>
					<th class="text-right">Hitboxes</th>
				</tr>
			</thead>
			<tbody>
				{#each parts as part}
					<tr>
						<td>{part.id}</td>
						<td>{part.name || '—'}</td>
						<td class="font-mono text-xs">{part.type}</td>
						<td class="text-right">{formatNum(part.maxHealth, 0)}</td>
						<td class="text-right">{formatNum(part.armorNum, 0)}</td>
						<td class="text-right">
							{part.damageResistance > 0 ? `${formatNum(part.damageResistance * 100, 1)}%` : '0%'}
						</td>
						<td class="text-right">{formatNum(part.weight, 2)}</td>
						<td class="text-right">{formatNum(part.drag, 2)}</td>
						<td class="text-right">{part.disableAfterStage}</td>
						<td class="text-right">{part.boxCount}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

<div class="space-y-6">
	{#each filteredShips as ship (ship.id)}
		<Card.Root class="p-4">
			<div class="flex flex-wrap items-center gap-2">
				<h2 class="my-0! text-xl font-semibold">
					{ship.nameEn || ship.name}
				</h2>
				{#if ship.nameEn && ship.nameEn !== ship.name}
					<span class="font-mono text-sm text-muted-foreground">({ship.name})</span>
				{/if}
				<span class="font-mono text-sm text-muted-foreground">#{ship.id}</span>
				<Badge variant={ship.isPlayerShip ? 'default' : 'secondary'}>
					{ship.isPlayerShip ? 'Player' : 'Alliance / NPC'}
				</Badge>
				{#if ship.coopOnly}
					<Badge variant="outline">Coop Only</Badge>
				{/if}
				{#if ship.changeType === 'added'}
					<Badge>Added</Badge>
				{:else if ship.changeType === 'modified'}
					<Badge variant="secondary">Modified</Badge>
				{/if}
				<div class="ml-auto flex flex-wrap items-center gap-2">
					<span class="text-sm text-muted-foreground">
						Crew: {ship.crewLimit}
						{#if ship.difficulty}
							· {ship.difficulty}
						{/if}
					</span>
					<Button variant="outline" size="sm" href={buildExplorerUrl(ship.id)}>View Entity</Button>
				</div>
			</div>

			{#if ship.descriptionEn}
				<p class="mt-2 text-sm text-muted-foreground">{ship.descriptionEn}</p>
			{/if}

			<div class="mt-4 flex flex-wrap items-start gap-6">
				<table class="inline-table text-sm">
					<thead>
						<tr>
							<th>Stat</th>
							<th class="text-right">Value</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td>Top Speed</td>
							<td class="text-right">{formatNum(ship.topSpeed, 2)} m/s</td>
						</tr>
						<tr>
							<td>Acceleration</td>
							<td class="text-right">{formatNum(ship.acceleration, 2)} m/s²</td>
						</tr>
						<tr>
							<td>Turn Speed</td>
							<td class="text-right">{formatNum(ship.turnSpeed, 2)} deg/s</td>
						</tr>
						<tr>
							<td>Turn Speed Acceleration</td>
							<td class="text-right">{formatNum(ship.turnAcceleration, 2)} deg/s²</td>
						</tr>
						<tr>
							<td>Vertical Speed</td>
							<td class="text-right">{formatNum(ship.verticalSpeed, 2)} m/s</td>
						</tr>
						<tr>
							<td>Vertical Acceleration</td>
							<td class="text-right">{formatNum(ship.verticalAcceleration, 2)} m/s²</td>
						</tr>
						<tr>
							<td>Mass</td>
							<td class="text-right">{formatNum(ship.massTonnes, 2)} t</td>
						</tr>
					</tbody>
				</table>

				<table class="inline-table text-sm">
					<thead>
						<tr>
							<th>Health / Rebuild</th>
							<th class="text-right">Value</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td>Hull Health</td>
							<td class="text-right">{formatNum(ship.hullHealth, 0)}</td>
						</tr>
						<tr>
							<td>Armor Health</td>
							<td class="text-right">{formatNum(ship.armorHealth, 0)}</td>
						</tr>
						<tr>
							<td>Rebuild Required</td>
							<td class="text-right">{ship.rebuildRequired}</td>
						</tr>
						{#if ship.balloonHealth > 0}
							{@const balloonEhp = getBalloonEhpInfo(ship.parts)}
							<tr>
								<td>Balloon Health</td>
								<td class="text-right">{formatNum(ship.balloonHealth, 0)}</td>
							</tr>
							{#if balloonEhp}
								<tr>
									<td>Balloon EHP ({formatNum(balloonEhp.drPct, 0)}% DR)</td>
									<td class="text-right">{formatNum(balloonEhp.ehp, 0)}</td>
								</tr>
							{/if}
						{/if}
					</tbody>
				</table>

				{#if ship.engines.length > 0}
					<div class="overflow-x-auto">
						<table class="inline-table text-sm">
							<thead>
								<tr>
									<th>Slot</th>
									<th>Engine</th>
									<th>Size</th>
									<th class="text-right">Thrust</th>
									<th class="text-right">Health</th>
									<th class="text-right">Lever Arm |X|</th>
									<th class="text-right">Dmg Res</th>
								</tr>
							</thead>
							<tbody>
								{#each ship.engines as engine}
									<tr>
										<td class="font-mono text-xs">{engine.slot}</td>
										<td>
											{engine.nameEn}
											{#if engine.name !== engine.nameEn}
												<span class="text-xs text-muted-foreground">
													({engine.name})
												</span>
											{/if}
										</td>
										<td>{engine.size}</td>
										<td class="text-right">{engine.maxSpeed.toLocaleString()}</td>
										<td class="text-right">{engine.maxHealth.toLocaleString()}</td>
										<td class="text-right">{formatNum(Math.abs(engine.positionX), 2)}</td>
										<td class="text-right">
											{engine.damageResistance > 0
												? `${formatNum(engine.damageResistance * 100, 1)}%`
												: '0%'}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
				{#if ship.isPlayerShip && ship.gunSlots.length > 0}
					<div class="overflow-x-auto">
						<table class="inline-table text-sm">
							<thead>
								<tr>
									<th>#</th>
									<th>Gun Slot</th>
									<th>Size</th>
									<th>Facing</th>
									<th class="text-right">Dmg Res</th>
								</tr>
							</thead>
							<tbody>
								{#each ship.gunSlots as slot, i}
									<tr>
										<td class="font-mono text-xs whitespace-nowrap">
											<span
												class="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle"
												style:background-color={GUN_DIAGRAM_COLORS[i % GUN_DIAGRAM_COLORS.length]}
											></span>{i + 1}
										</td>
										<td class="font-mono text-xs">{slot.slot}</td>
										<td class="font-mono text-xs">{slot.size}</td>
										<td class="whitespace-nowrap">{formatFacing(slot.facingYaw)}</td>
										<td class="text-right">
											{slot.damageResistance > 0
												? `${formatNum(slot.damageResistance * 100, 1)}%`
												: '0%'}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					<ShipGunArcDiagram
						items={ship.gunSlots.map((slot) => ({
							slot: slot.slot,
							label: `${slot.size} slot`,
							size: slot.size,
							positionX: slot.positionX,
							positionZ: slot.positionZ,
							facingYaw: slot.facingYaw,
						}))}
						extentsX={ship.extentsX}
						extentsZ={ship.extentsZ}
					/>
				{/if}
			</div>

			{#if !ship.isPlayerShip && ship.guns.length > 0}
				<div class="mt-4">
					<h3 class="mt-2 mb-2 text-sm font-semibold">
						Guns ({ship.guns.length})
					</h3>
					<div class="flex flex-wrap items-start gap-4">
						<ShipGunArcDiagram
							items={ship.guns.map((gun) => ({
								slot: gun.slot,
								label: gun.nameEn,
								size: gun.size,
								positionX: gun.positionX,
								positionZ: gun.positionZ,
								facingYaw: gun.facingYaw,
								yawMin: gun.yawMin,
								yawMax: gun.yawMax,
							}))}
							extentsX={ship.extentsX}
							extentsZ={ship.extentsZ}
						/>
						<div class="min-w-0 flex-1 overflow-x-auto">
							<table class="w-full text-sm">
								<thead>
									<tr>
										<th>#</th>
										<th>Slot</th>
										<th>Gun</th>
										<th>Size</th>
										<th>Facing</th>
										<th>Yaw Arc</th>
										<th>Pitch Arc</th>
										<th class="text-right">Health</th>
										<th>Direct</th>
										<th>Burst / AoE</th>
										<th class="text-right">Clip</th>
										<th class="text-right">Cooldown</th>
										<th class="text-right">Reload</th>
										<th class="text-right">Range</th>
										<th class="text-right">Dmg Res</th>
									</tr>
								</thead>
								<tbody>
									{#each ship.guns as gun, i}
										<tr>
											<td class="font-mono text-xs whitespace-nowrap">
												<span
													class="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle"
													style:background-color={GUN_DIAGRAM_COLORS[i % GUN_DIAGRAM_COLORS.length]}
												></span>{i + 1}
											</td>
											<td class="font-mono text-xs">{gun.slot}</td>
											<td>
												{gun.nameEn}
												{#if gun.name !== gun.nameEn}
													<span class="text-xs text-muted-foreground">
														({gun.name})
													</span>
												{/if}
											</td>
											<td class="font-mono text-xs">{gun.size}</td>
											<td class="whitespace-nowrap">{formatFacing(gun.facingYaw)}</td>
											<td class="whitespace-nowrap">{formatArcRange(gun.yawMin, gun.yawMax)}</td>
											<td class="whitespace-nowrap">
												{formatArcRange(gun.pitchMin, gun.pitchMax)}
											</td>
											<td class="text-right">{gun.maxHealth.toLocaleString()}</td>
											<td>
												{gun.directAmount > 0
													? `${formatNum(gun.directAmount, 1)} ${gun.directType}`
													: '—'}
											</td>
											<td>
												{gun.burstAmount > 0
													? `${formatNum(gun.burstAmount, 1)} ${gun.burstType}`
													: '—'}
											</td>
											<td class="text-right">{gun.clipSize}</td>
											<td class="text-right">{formatNum(gun.cooldownTime, 2)}s</td>
											<td class="text-right">{formatNum(gun.reloadTime, 2)}s</td>
											<td class="text-right">{formatNum(gun.range, 0)}m</td>
											<td class="text-right">
												{gun.damageResistance > 0
													? `${formatNum(gun.damageResistance * 100, 1)}%`
													: '0%'}
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					</div>
				</div>
			{/if}

			{#if ship.parts.length > 0}
				<div class="mt-4">
					{#if ship.isPlayerShip}
						<details>
							<summary class="cursor-pointer text-sm font-medium text-muted-foreground">
								Component Parts ({ship.parts.length})
							</summary>
							<div class="mt-2">
								{@render partsTable(ship.parts)}
							</div>
						</details>
					{:else}
						<h3 class="mt-2 mb-2 text-sm font-semibold">
							Component Parts ({ship.parts.length})
						</h3>
						{@render partsTable(ship.parts)}
					{/if}
				</div>
			{/if}
		</Card.Root>
	{/each}
</div>

{#if data.removedShips.length > 0}
	<h3 class="mt-6 mb-2">Removed in this version ({data.removedShips.length})</h3>
	<ul class="ml-6 list-disc">
		{#each data.removedShips as removed}
			<li>{removed.name} (ID {removed.id})</li>
		{/each}
	</ul>
{/if}

<style>
	table {
		& thead th {
			text-align: left;
			border-bottom: 1px solid var(--color-goiyellow-header);
			padding: 0.25rem 0.5rem;
		}
		& tbody td {
			padding: 0.25rem 0.5rem;
		}
	}
</style>
