<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import * as Table from '#lib/components/ui/table/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';
	import {
		calculateGunDamage,
		COMPONENT_HP_REFERENCE,
		DAMAGE_MULTIPLIERS,
		DAMAGE_TYPE_LABELS,
		DAMAGE_TYPE_ORDER,
		getEffectiveTargets,
		percentDelta,
		TARGET_TYPE_LABELS,
		TARGET_TYPE_ORDER,
		type CalculatorAmmo,
		type CalculatorGun,
		type DamageByTarget,
		type DamageMetrics,
		type DamageTypeKey,
	} from '#lib/damage-calculator.ts';

	let { data } = $props();

	const skillAssets = import.meta.glob('#lib/assets/items/equipment/*.png', { eager: true });
	const gunLightAssets = import.meta.glob('#lib/assets/items/guns-light/*.webp', { eager: true });
	const gunHeavyAssets = import.meta.glob('#lib/assets/items/guns-heavy/*.webp', { eager: true });

	function getSkillIcon(id: number | null): string | undefined {
		if (id === null) return undefined;
		return (
			skillAssets[`/src/lib/assets/items/equipment/skill${id}.png`] as
				{ default: string } | undefined
		)?.default;
	}

	function getGunIcon(id: number | null, size: string): string | undefined {
		if (id === null) return undefined;
		const lightKey = `/src/lib/assets/items/guns-light/item${id}.webp`;
		const heavyKey = `/src/lib/assets/items/guns-heavy/item${id}.webp`;
		const primary = size === 'MEDIUM' ? gunHeavyAssets[heavyKey] : gunLightAssets[lightKey];
		const fallback = size === 'MEDIUM' ? gunLightAssets[lightKey] : gunHeavyAssets[heavyKey];
		return ((primary ?? fallback) as { default: string } | undefined)?.default;
	}

	function parsePositiveIntParam(raw: string | null): number | null {
		if (!raw || !/^[1-9]\d*$/.test(raw)) return null;
		return Number(raw);
	}

	let currentUrl = $derived(page.shallow?.url ?? page.url);

	let defaultGunId = $derived(
		(data.guns.find((g) => g.isPlayerGun) ?? data.guns[0] ?? null)?.id ?? null,
	);
	let urlGun = $derived.by(() => {
		const parsed = parsePositiveIntParam(currentUrl.searchParams.get('gun'));
		return parsed !== null ? (data.guns.find((g) => g.id === parsed) ?? null) : null;
	});
	let scope = $derived.by<'player' | 'all'>(() => {
		const rawScope = currentUrl.searchParams.get('scope');
		if (rawScope === 'all') return 'all';
		if (rawScope === 'player') return 'player';
		if (urlGun && !urlGun.isPlayerGun) return 'all';
		return 'player';
	});
	let selectedGunId = $derived<number | null>(urlGun?.id ?? defaultGunId);
	let selectedAmmoId = $derived.by<number | null>(() => {
		const parsed = parsePositiveIntParam(currentUrl.searchParams.get('ammo'));
		if (parsed === null) return null;
		return data.ammoTypes.some((a) => a.activationId === parsed) ? parsed : null;
	});
	let buffEnabled = $derived<boolean>(currentUrl.searchParams.get('buff') === '1');
	let targetDistance = $state<number>(0);

	let playerGuns = $derived(data.guns.filter((g) => g.isPlayerGun));
	let visibleGuns = $derived(scope === 'player' ? playerGuns : data.guns);

	let lightGuns = $derived(visibleGuns.filter((g) => g.size === 'SMALL'));
	let heavyGuns = $derived(visibleGuns.filter((g) => g.size === 'MEDIUM'));
	let otherGuns = $derived(visibleGuns.filter((g) => g.size !== 'SMALL' && g.size !== 'MEDIUM'));
	let selectedGun = $derived(
		data.guns.find((g) => g.id === selectedGunId) ?? visibleGuns[0] ?? data.guns[0] ?? null,
	);

	let selectedAmmo = $derived(
		selectedAmmoId !== null
			? (data.ammoTypes.find((a) => a.activationId === selectedAmmoId) ?? null)
			: null,
	);
	let selectedGunIcon = $derived(
		selectedGun ? getGunIcon(selectedGun.id, selectedGun.size) : undefined,
	);
	let selectedAmmoIcon = $derived(
		selectedAmmo ? getSkillIcon(selectedAmmo.activationId) : undefined,
	);

	let lastGunIdForDistance: number | null = null;
	$effect(() => {
		if (!selectedGun) return;
		if (selectedGun.id !== lastGunIdForDistance) {
			lastGunIdForDistance = selectedGun.id;
			targetDistance =
				selectedGun.damageFalloff > 0
					? Math.round(selectedGun.damageFalloffStart * selectedGun.muzzleSpeed)
					: 0;
		}
	});

	let calcOptions = $derived({
		buffEnabled,
		targetDistance:
			selectedGun && selectedGun.damageFalloff > 0
				? Math.max(0, Number.isFinite(Number(targetDistance)) ? Number(targetDistance) : 0)
				: undefined,
	});

	let normalResult = $derived(
		selectedGun ? calculateGunDamage(selectedGun, null, calcOptions) : null,
	);
	let ammoResult = $derived(
		selectedGun && selectedAmmo ? calculateGunDamage(selectedGun, selectedAmmo, calcOptions) : null,
	);
	let activeResult = $derived(ammoResult ?? normalResult);
	let maxTargetDistance = $derived(
		Math.max(
			100,
			Math.ceil(Math.max(normalResult?.effectiveRange ?? 0, ammoResult?.effectiveRange ?? 0)),
		),
	);

	const TARGET_COLUMNS: Array<{ key: keyof DamageByTarget; label: string }> = [
		{ key: 'raw', label: 'Raw' },
		{ key: 'balloon', label: 'Balloon' },
		{ key: 'hull', label: 'Hull' },
		{ key: 'armor', label: 'Armor' },
		{ key: 'components', label: 'Components' },
	];

	function buildCurrentUrl(updates: {
		scope?: 'player' | 'all';
		gun?: number | null;
		ammo?: number | null;
		buff?: boolean;
	}): string {
		const params = new URLSearchParams(currentUrl.search);

		const nextScope = updates.scope !== undefined ? updates.scope : scope;
		if (nextScope === 'player') params.delete('scope');
		else params.set('scope', nextScope);

		const nextGun = updates.gun !== undefined ? updates.gun : selectedGunId;
		if (nextGun === null) params.delete('gun');
		else params.set('gun', String(nextGun));

		const nextAmmo = updates.ammo !== undefined ? updates.ammo : selectedAmmoId;
		if (nextAmmo === null) params.delete('ammo');
		else params.set('ammo', String(nextAmmo));

		const nextBuff = updates.buff !== undefined ? updates.buff : buffEnabled;

		if (!nextBuff) params.delete('buff');
		else params.set('buff', '1');

		return params.size > 0 ? `${currentUrl.pathname}?${params.toString()}` : currentUrl.pathname;
	}

	function toggleBuff() {
		const next = !buffEnabled;
		buffEnabled = next;
		navigateUrl(buildCurrentUrl({ buff: next }));
	}

	function navigateUrl(url: string) {
		goto(url, { shallow: true, replace: true, state: page.state });
	}

	function setScope(nextScope: 'player' | 'all') {
		if (scope === nextScope) return;
		scope = nextScope;

		let nextGunId = selectedGunId;
		if (nextScope === 'player') {
			const current = data.guns.find((g) => g.id === selectedGunId);
			if (!current || !current.isPlayerGun) {
				nextGunId = playerGuns[0]?.id ?? data.guns[0]?.id ?? null;
				selectedGunId = nextGunId;
			}
		}

		navigateUrl(buildCurrentUrl({ scope: nextScope, gun: nextGunId }));
	}

	function handleGunChange(value: string) {
		const parsed = Number(value);
		if (!Number.isInteger(parsed)) return;
		selectedGunId = parsed;
		navigateUrl(buildCurrentUrl({ gun: parsed }));
	}

	function handleAmmoChange(value: string) {
		if (value === 'none') {
			selectedAmmoId = null;
			navigateUrl(buildCurrentUrl({ ammo: null }));
			return;
		}
		const parsed = Number(value);
		if (!Number.isInteger(parsed)) return;
		selectedAmmoId = parsed;
		navigateUrl(buildCurrentUrl({ ammo: parsed }));
	}

	function formatGunLabel(gun: CalculatorGun): string {
		return gun.nameEn || gun.name;
	}

	function formatSizeLabel(size: string): string {
		if (size === 'SMALL') return 'Light';
		if (size === 'MEDIUM') return 'Heavy';
		return size || 'Unknown';
	}

	function formatDamageNum(value: number): string {
		if (!Number.isFinite(value) || Math.abs(value) < 1e-9) return '0';
		return value.toLocaleString(undefined, {
			minimumFractionDigits: 1,
			maximumFractionDigits: 1,
		});
	}

	function formatStatNum(value: number, decimals = 2): string {
		if (!Number.isFinite(value) || Math.abs(value) < 1e-9) return '0';
		return Number(value.toFixed(decimals)).toLocaleString(undefined, {
			maximumFractionDigits: decimals,
		});
	}

	function formatDelta(delta: number | null): string {
		if (delta === null) return '—';
		if (Math.abs(delta) < 0.05) return '0%';
		const sign = delta > 0 ? '+' : '';
		return `${sign}${delta.toFixed(1)}%`;
	}

	function deltaColorClass(delta: number | null): string {
		if (delta === null || Math.abs(delta) < 0.05) return 'text-muted-foreground';
		return delta > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
	}

	function formatSignedPercent(fraction: number): string {
		const pct = Number((fraction * 100).toFixed(1));
		return `${pct > 0 ? '+' : ''}${pct}%`;
	}

	const EXTRA_EFFECT_LABELS: Record<string, { label: string; isPercent: boolean }> = {
		ModifyRotationSpeed: { label: 'Turn Speed', isPercent: true },
		ModifyRecoil: { label: 'Jitter / Recoil', isPercent: true },
		ModifyIgnitionChance: { label: 'Ignition Chance', isPercent: true },
		AddChanceOfFire: { label: 'Fire Chance', isPercent: true },
		AccelerateFires: { label: 'Fire Acceleration', isPercent: false },
		ExtinguishFire: { label: 'Extinguish Fires', isPercent: false },
		DamageOnFire: { label: 'Self Gun Damage', isPercent: false },
	};

	function formatAmmoModifiers(ammo: CalculatorAmmo): string[] {
		const parts: string[] = [];
		if (ammo.modifyDamage !== 0) {
			parts.push(`${formatSignedPercent(ammo.modifyDamage)} Damage`);
		}
		if (ammo.modifyPrimaryDamage !== 0) {
			parts.push(`${formatSignedPercent(ammo.modifyPrimaryDamage)} Direct Damage`);
		}
		if (ammo.modifySecondaryDamage !== 0) {
			parts.push(`${formatSignedPercent(ammo.modifySecondaryDamage)} AoE Damage`);
		}
		if (ammo.modifyAmmoCount !== 0) {
			parts.push(`${formatSignedPercent(ammo.modifyAmmoCount)} Clip Size`);
		}
		if (ammo.modifyRateOfFire !== 0) {
			parts.push(`${formatSignedPercent(ammo.modifyRateOfFire)} Rate of Fire`);
		}
		if (ammo.modifyReloadTime !== 0) {
			parts.push(`${formatSignedPercent(ammo.modifyReloadTime)} Reload Speed`);
		}
		if (ammo.modifyAreaOfEffect !== 0) {
			parts.push(`${formatSignedPercent(ammo.modifyAreaOfEffect)} AoE Radius`);
		}
		if (ammo.modifyProjectileSpeed !== 0) {
			parts.push(`${formatSignedPercent(ammo.modifyProjectileSpeed)} Projectile Speed`);
		}
		if (ammo.modifyArmingTime !== 0) {
			parts.push(`${formatSignedPercent(ammo.modifyArmingTime)} Arming Time`);
		}
		if (ammo.modifyLifetime !== 0) {
			parts.push(`${formatSignedPercent(ammo.modifyLifetime)} Shell Lifetime`);
		}
		for (const eff of ammo.extraEffects) {
			const meta = EXTRA_EFFECT_LABELS[eff.type];
			if (!meta) continue;
			if (meta.isPercent) {
				parts.push(`${formatSignedPercent(eff.strength)} ${meta.label}`);
			} else if (eff.strength !== 0) {
				parts.push(`${meta.label}: ${formatStatNum(eff.strength, 1)}`);
			}
		}
		return parts;
	}

	function effectivenessCellClass(multiplier: number | null): string {
		if (multiplier === null) return '';
		if (multiplier >= 1.5) return 'bg-emerald-500/20';
		if (multiplier > 1.0) return 'bg-emerald-500/10';
		if (multiplier >= 0.5) return 'bg-amber-500/10';
		if (multiplier > 0) return 'bg-red-500/12';
		return 'bg-red-500/25 text-muted-foreground';
	}

	function formatEffectiveVs(dmgType: DamageTypeKey): string {
		const targets = getEffectiveTargets(dmgType);
		if (targets.length === 0) return '';
		return targets.map((t) => `${t.label} (${t.multiplier}×)`).join(', ');
	}

	function hasStatChanged(nextVal: number, baseVal: number): boolean {
		return Math.abs(nextVal - baseVal) > 1e-6;
	}

	function statChangeColorClass(nextVal: number, baseVal: number, invert = false): string {
		if (!hasStatChanged(nextVal, baseVal)) return '';
		const isPositive = invert ? nextVal < baseVal : nextVal > baseVal;
		return isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
	}

	function buildExplorerUrl(entityType: string, entityKey: string): string {
		const params = new URLSearchParams({
			type: entityType,
			key: entityKey,
		});
		const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
		const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
		if (selectedVersionId !== null && selectedVersionId !== latestVersionId) {
			params.set('v', String(selectedVersionId));
		}
		return `/server-config/explorer?${params.toString()}`;
	}
</script>

{#snippet statCompare(
	normVal: number,
	modVal: number | null,
	decimals: number,
	suffix = '',
	scale = 1,
	invert = false,
)}
	{@const scaledNorm = normVal * scale}
	{@const scaledMod = modVal !== null ? modVal * scale : null}
	{#if scaledMod !== null && hasStatChanged(scaledMod, scaledNorm)}
		{formatStatNum(scaledNorm, decimals)}{suffix} →
		<strong class={statChangeColorClass(scaledMod, scaledNorm, invert)}>
			{formatStatNum(scaledMod, decimals)}{suffix}
		</strong>
	{:else}
		{formatStatNum(scaledNorm, decimals)}{suffix}
	{/if}
{/snippet}

{#snippet damageMetricsTable(
	heading: string,
	badgeText: string | null,
	norm: DamageMetrics,
	mod: DamageMetrics | null,
)}
	<div class="mt-3 first:mt-0">
		<div class="mb-1 flex items-center gap-2">
			<h3 class="my-0! text-sm font-semibold">{heading}</h3>
			{#if badgeText}
				<Badge variant="outline" class="text-[11px]">{badgeText}</Badge>
			{/if}
		</div>

		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="h-7 px-2 py-1 text-xs">Metric</Table.Head>
					{#each TARGET_COLUMNS as col}
						<Table.Head class="h-7 px-2 py-1 text-right text-xs">{col.label}</Table.Head>
					{/each}
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each [{ label: 'Damage per Shot', norm: norm.perShot, mod: mod?.perShot ?? null }, { label: 'Damage per Clip', norm: norm.perClip, mod: mod?.perClip ?? null }, { label: 'DPS', norm: norm.dps, mod: mod?.dps ?? null }, { label: 'DPS (with Reload)', norm: norm.dpsWithReload, mod: mod?.dpsWithReload ?? null }] as row}
					<Table.Row>
						<Table.Cell class="px-2 py-1 text-xs font-medium whitespace-nowrap">
							{row.label}
						</Table.Cell>
						{#each TARGET_COLUMNS as col}
							{@const normVal = row.norm[col.key]}
							{@const modVal = row.mod ? row.mod[col.key] : null}
							{@const effMult =
								col.key !== 'raw' && norm.perShot.raw > 0
									? norm.perShot[col.key] / norm.perShot.raw
									: null}
							<Table.Cell
								class={`px-2 py-1 text-right align-top font-mono text-xs ${effectivenessCellClass(effMult)}`}
								title={effMult !== null ? `${formatStatNum(effMult, 2)}× effectiveness` : undefined}
							>
								{#if modVal !== null}
									{@const delta = percentDelta(modVal, normVal)}
									<div class="font-semibold">
										{formatDamageNum(modVal)}
										<span class={`font-medium ${deltaColorClass(delta)}`}>
											({formatDelta(delta)})
										</span>
									</div>
									<div class="text-[11px] text-muted-foreground">
										Normal: {formatDamageNum(normVal)}
									</div>
								{:else}
									<span class="font-semibold">{formatDamageNum(normVal)}</span>
								{/if}
							</Table.Cell>
						{/each}
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
{/snippet}

<h1>{page.data.title}</h1>

<p class="my-1 text-sm">
	Calculate gun damage per shot, per clip, DPS, and sustained DPS (with reload) across target
	components, with ammo comparison against Normal rounds.
</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

{#if data.guns.length === 0}
	<p class="text-sm text-muted-foreground">No gun data available for this server config version.</p>
{:else}
	<Card.Root class="my-2.5 py-3">
		<Card.Content class="space-y-2.5 px-4">
			<div class="flex flex-wrap items-center gap-2">
				<span class="text-sm font-medium">Gun Pool:</span>
				<Button
					variant={scope === 'player' ? 'default' : 'outline'}
					size="sm"
					onclick={() => setScope('player')}
				>
					Player Guns ({playerGuns.length})
				</Button>
				<Button
					variant={scope === 'all' ? 'default' : 'outline'}
					size="sm"
					onclick={() => setScope('all')}
				>
					All Guns ({data.guns.length})
				</Button>

				<div class="ml-auto">
					<Button variant={buffEnabled ? 'default' : 'outline'} size="sm" onclick={toggleBuff}>
						Buffed (+10% dmg &amp; reload)
					</Button>
				</div>
			</div>

			<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
				<div class="space-y-1">
					<Label for="gun-select">Gun</Label>
					<Select.Root
						type="single"
						value={selectedGun ? String(selectedGun.id) : ''}
						onValueChange={handleGunChange}
					>
						<Select.Trigger id="gun-select" class="w-full">
							<span class="flex min-w-0 items-center gap-2">
								{#if selectedGunIcon}
									<img
										src={selectedGunIcon}
										alt=""
										class="h-6 w-6 shrink-0 rounded bg-[#170c0b] object-contain"
									/>
								{/if}
								<span class="truncate">
									{selectedGun ? formatGunLabel(selectedGun) : 'Select a gun'}
								</span>
							</span>
						</Select.Trigger>
						<Select.Content class="max-h-96">
							{#if lightGuns.length > 0}
								<Select.Group>
									<Select.Label>Light Guns</Select.Label>
									{#each lightGuns as gun (gun.id)}
										{@const optionIcon = getGunIcon(gun.id, gun.size)}
										<Select.Item value={String(gun.id)} label={formatGunLabel(gun)}>
											<span class="flex items-center gap-2">
												{#if optionIcon}
													<img
														src={optionIcon}
														alt=""
														class="h-6 w-6 shrink-0 rounded bg-[#170c0b] object-contain"
													/>
												{/if}
												<span>{formatGunLabel(gun)}</span>
											</span>
										</Select.Item>
									{/each}
								</Select.Group>
							{/if}
							{#if heavyGuns.length > 0}
								<Select.Group>
									<Select.Label>Heavy Guns</Select.Label>
									{#each heavyGuns as gun (gun.id)}
										{@const optionIcon = getGunIcon(gun.id, gun.size)}
										<Select.Item value={String(gun.id)} label={formatGunLabel(gun)}>
											<span class="flex items-center gap-2">
												{#if optionIcon}
													<img
														src={optionIcon}
														alt=""
														class="h-6 w-6 shrink-0 rounded bg-[#170c0b] object-contain"
													/>
												{/if}
												<span>{formatGunLabel(gun)}</span>
											</span>
										</Select.Item>
									{/each}
								</Select.Group>
							{/if}
							{#if otherGuns.length > 0}
								<Select.Group>
									<Select.Label>Other / AI Guns</Select.Label>
									{#each otherGuns as gun (gun.id)}
										{@const optionIcon = getGunIcon(gun.id, gun.size)}
										<Select.Item value={String(gun.id)} label={formatGunLabel(gun)}>
											<span class="flex items-center gap-2">
												{#if optionIcon}
													<img
														src={optionIcon}
														alt=""
														class="h-6 w-6 shrink-0 rounded bg-[#170c0b] object-contain"
													/>
												{/if}
												<span>{formatGunLabel(gun)} ({gun.size})</span>
											</span>
										</Select.Item>
									{/each}
								</Select.Group>
							{/if}
						</Select.Content>
					</Select.Root>
				</div>

				<div class="space-y-1">
					<Label for="ammo-select">Ammo Type</Label>
					<div class="flex items-center gap-2">
						<Select.Root
							type="single"
							value={selectedAmmo ? String(selectedAmmo.activationId) : 'none'}
							onValueChange={handleAmmoChange}
						>
							<Select.Trigger id="ammo-select" class="w-full">
								<span class="flex min-w-0 items-center gap-2">
									{#if selectedAmmoIcon}
										<img src={selectedAmmoIcon} alt="" class="h-5 w-5 shrink-0 object-contain" />
									{/if}
									<span class="truncate">
										{selectedAmmo ? selectedAmmo.nameEn || selectedAmmo.name : 'Normal'}
									</span>
								</span>
							</Select.Trigger>
							<Select.Content>
								<Select.Group>
									<Select.Label>Ammunition</Select.Label>
									<Select.Item value="none" label="Normal">Normal</Select.Item>
									{#each data.ammoTypes as ammo (ammo.activationId)}
										{@const optionIcon = getSkillIcon(ammo.activationId)}
										<Select.Item value={String(ammo.activationId)} label={ammo.nameEn || ammo.name}>
											<span class="flex items-center gap-2">
												{#if optionIcon}
													<img src={optionIcon} alt="" class="h-5 w-5 shrink-0 object-contain" />
												{/if}
												<span>{ammo.nameEn || ammo.name}</span>
											</span>
										</Select.Item>
									{/each}
								</Select.Group>
							</Select.Content>
						</Select.Root>

						{#if selectedAmmo}
							<Button variant="outline" size="sm" onclick={() => handleAmmoChange('none')}>
								Clear
							</Button>
						{/if}
					</div>
				</div>
			</div>

			{#if selectedGun && selectedGun.damageFalloff > 0 && activeResult}
				<div class="flex flex-wrap items-center gap-2.5 border-t pt-2.5">
					<Label for="target-distance" class="whitespace-nowrap">Target Distance (m):</Label>
					<input
						id="target-distance"
						type="range"
						min={0}
						max={maxTargetDistance}
						step={10}
						bind:value={targetDistance}
						class="min-w-40 flex-1 accent-current"
					/>
					<Input
						type="number"
						min={0}
						max={maxTargetDistance}
						bind:value={targetDistance}
						class="h-8 w-24 font-mono text-xs"
					/>
					<span class="text-xs text-muted-foreground">
						Ideal ≤ {formatStatNum(activeResult.falloffStartDistance, 0)}m · Falloff modifier:
						<strong class="text-foreground">
							{formatStatNum(activeResult.distanceModifier * 100, 1)}%
						</strong>
					</span>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>

	{#if selectedGun && normalResult && activeResult}
		<Card.Root class="my-2.5 py-3">
			<Card.Content class="space-y-2.5 px-4">
				<div class="flex flex-wrap items-center gap-2">
					{#if selectedGunIcon}
						<img
							src={selectedGunIcon}
							alt=""
							class="h-10 w-10 shrink-0 rounded border bg-[#170c0b] object-contain"
						/>
					{/if}
					<h2 class="my-0! text-lg font-semibold">{formatGunLabel(selectedGun)}</h2>
					<Badge variant={selectedGun.size === 'SMALL' ? 'default' : 'secondary'}>
						{formatSizeLabel(selectedGun.size)}
					</Badge>
					{#if selectedGun.gameType}
						<Badge variant="outline">{selectedGun.gameType}</Badge>
					{/if}
					{#if selectedGun.projectileNote}
						<Badge variant="outline">{selectedGun.projectileNote}</Badge>
					{/if}
					<Button
						variant="outline"
						size="sm"
						class="ml-auto"
						href={buildExplorerUrl('Item', String(selectedGun.id))}
					>
						View Entity
					</Button>
				</div>

				{#if selectedGun.descriptionEn}
					<p class="my-0 text-xs text-muted-foreground">{selectedGun.descriptionEn}</p>
				{/if}

				<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
					<div class="rounded border p-2.5">
						<div class="mb-1.5 text-xs font-semibold">Base Hit Breakdown (per Shot)</div>
						<div class="space-y-1 text-xs">
							<div class="flex justify-between gap-2">
								<span class="text-muted-foreground">Direct Hit:</span>
								{#if selectedGun.directAmountPerProjectile > 0 && selectedGun.directType}
									{@const effectiveVs = formatEffectiveVs(selectedGun.directType)}
									<div class="text-right">
										<div class="font-mono">
											{@render statCompare(
												normalResult.directDamage,
												ammoResult?.directDamage ?? null,
												2,
											)}
											<span class="font-sans">{DAMAGE_TYPE_LABELS[selectedGun.directType]}</span>
											{#if selectedGun.projectilesPerShot > 1}
												<span class="font-sans text-[11px] text-muted-foreground">
													({formatStatNum(selectedGun.directAmountPerProjectile, 2)} ×
													{selectedGun.projectilesPerShot})
												</span>
											{/if}
										</div>
										{#if effectiveVs}
											<div class="text-[11px] text-emerald-600 dark:text-emerald-400">
												Effective vs {effectiveVs}
											</div>
										{/if}
									</div>
								{:else}
									<span class="text-right font-mono">—</span>
								{/if}
							</div>
							<div class="flex justify-between gap-2">
								<span class="text-muted-foreground">Burst / AoE Hit:</span>
								{#if selectedGun.burstAmountPerProjectile > 0 && selectedGun.burstType}
									{@const effectiveVs = formatEffectiveVs(selectedGun.burstType)}
									<div class="text-right">
										<div class="font-mono">
											{@render statCompare(
												normalResult.burstDamage,
												ammoResult?.burstDamage ?? null,
												2,
											)}
											<span class="font-sans">{DAMAGE_TYPE_LABELS[selectedGun.burstType]}</span>
											{#if selectedGun.projectilesPerShot > 1}
												<span class="font-sans text-[11px] text-muted-foreground">
													({formatStatNum(selectedGun.burstAmountPerProjectile, 2)} ×
													{selectedGun.projectilesPerShot})
												</span>
											{/if}
										</div>
										{#if effectiveVs}
											<div class="text-[11px] text-emerald-600 dark:text-emerald-400">
												Effective vs {effectiveVs}
											</div>
										{/if}
									</div>
								{:else}
									<span class="text-right font-mono">—</span>
								{/if}
							</div>
						</div>

						{#if selectedAmmo}
							{@const modList = formatAmmoModifiers(selectedAmmo)}
							<div class="mt-2 border-t pt-2">
								<div class="flex flex-wrap items-center justify-between gap-2">
									<div class="flex items-center gap-2 text-xs font-semibold">
										{#if selectedAmmoIcon}
											<img
												src={selectedAmmoIcon}
												alt=""
												class="h-6 w-6 shrink-0 rounded border border-goiyellow-header/45 bg-[#1c1b18] object-contain p-0.5"
											/>
										{/if}
										<span>Ammo: {selectedAmmo.nameEn || selectedAmmo.name}</span>
									</div>
									<Button
										variant="outline"
										size="sm"
										href={buildExplorerUrl('SkillConfig', String(selectedAmmo.activationId))}
									>
										View Entity
									</Button>
								</div>
								{#if modList.length > 0}
									<div class="mt-1 flex flex-wrap gap-1">
										{#each modList as mod}
											<Badge variant="outline" class="text-[11px]">{mod}</Badge>
										{/each}
									</div>
								{/if}
							</div>
						{/if}
					</div>

					<div class="rounded border p-2.5">
						<div class="mb-1.5 text-xs font-semibold">Firing &amp; Reload Timing</div>
						<div class="grid grid-cols-1 gap-x-4 gap-y-0.5 text-xs sm:grid-cols-2">
							<div class="flex justify-between gap-2">
								<span class="text-muted-foreground">Clip Size:</span>
								<span class="font-mono">
									{@render statCompare(normalResult.clipSize, ammoResult?.clipSize ?? null, 0)}
								</span>
							</div>
							<div class="flex justify-between gap-2">
								<span class="text-muted-foreground">Rate of Fire:</span>
								<span class="font-mono">
									{@render statCompare(
										normalResult.rateOfFire,
										ammoResult?.rateOfFire ?? null,
										2,
										'/s',
									)}
								</span>
							</div>
							<div class="flex justify-between gap-2">
								<span class="text-muted-foreground">Reload Time:</span>
								<span class="font-mono">
									{@render statCompare(
										normalResult.reloadTime,
										ammoResult?.reloadTime ?? null,
										2,
										's',
										1,
										true,
									)}
								</span>
							</div>
							<div class="flex justify-between gap-2">
								<span class="text-muted-foreground">Clip Fire Time:</span>
								<span class="font-mono">
									{@render statCompare(
										normalResult.clipFireTime,
										ammoResult?.clipFireTime ?? null,
										2,
										's',
										1,
										true,
									)}
								</span>
							</div>
							<div class="flex justify-between gap-2">
								<span class="text-muted-foreground">Cycle Time:</span>
								<span class="font-mono">
									{@render statCompare(
										normalResult.cycleTime,
										ammoResult?.cycleTime ?? null,
										2,
										's',
										1,
										true,
									)}
								</span>
							</div>
							<div class="flex justify-between gap-2">
								<span class="text-muted-foreground">Range:</span>
								<span class="font-mono">
									{@render statCompare(
										normalResult.effectiveRange,
										ammoResult?.effectiveRange ?? null,
										0,
										'm',
									)}
								</span>
							</div>
							{#if selectedGun.armingDelay > 0}
								<div class="flex justify-between gap-2">
									<span class="text-muted-foreground">Arming Dist.:</span>
									<span class="font-mono">
										{@render statCompare(
											normalResult.armingDistance,
											ammoResult?.armingDistance ?? null,
											1,
											'm',
										)}
									</span>
								</div>
							{/if}
							{#if selectedGun.aoeRadius > 0}
								<div class="flex justify-between gap-2">
									<span class="text-muted-foreground">AoE Radius:</span>
									<span class="font-mono">
										{@render statCompare(
											normalResult.effectiveAoeRadius,
											ammoResult?.effectiveAoeRadius ?? null,
											1,
											'm',
										)}
									</span>
								</div>
							{/if}
							{#if selectedGun.chargeUpTime > 0}
								<div class="flex justify-between gap-2">
									<span class="text-muted-foreground">Warmup:</span>
									<span class="font-mono">{formatStatNum(activeResult.warmupTime, 2)}s</span>
								</div>
							{/if}
							{#if activeResult.chargeupModifier !== 1}
								<div class="flex justify-between gap-2">
									<span class="text-muted-foreground">Ramp-up Mod:</span>
									<span class="font-mono">
										{@render statCompare(
											normalResult.chargeupModifier,
											ammoResult?.chargeupModifier ?? null,
											1,
											'%',
											100,
										)}
									</span>
								</div>
							{/if}
							{#if selectedGun.damageFalloff > 0}
								<div class="flex justify-between gap-2">
									<span class="text-muted-foreground">Falloff Mod:</span>
									<span class="font-mono">
										{@render statCompare(
											normalResult.distanceModifier,
											ammoResult?.distanceModifier ?? null,
											1,
											'%',
											100,
										)}
									</span>
								</div>
							{/if}
						</div>
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<Card.Root class="my-2.5 py-3">
			<Card.Content class="px-4">
				<div class="mb-2 flex flex-wrap items-baseline justify-between gap-2">
					<h2 class="my-0! text-lg font-semibold">
						{#if selectedAmmo}
							{selectedAmmo.nameEn || selectedAmmo.name} vs Normal
						{:else}
							Damage Output (Normal Ammo)
						{/if}
					</h2>
					<span class="text-xs text-muted-foreground">
						DPS (1 clip) = Damage/Clip ÷ Clip Time · DPS (with Reload) = Damage/Clip ÷ Cycle Time
					</span>
				</div>

				{@const hasPrimary =
					selectedGun.directAmountPerProjectile > 0 && selectedGun.directType !== null}
				{@const hasAoe = selectedGun.burstAmountPerProjectile > 0 && selectedGun.burstType !== null}

				{#if hasPrimary || !hasAoe}
					{@render damageMetricsTable(
						'Primary (Direct) Damage',
						selectedGun.directType ? DAMAGE_TYPE_LABELS[selectedGun.directType] : null,
						normalResult.primary,
						ammoResult?.primary ?? null,
					)}
				{/if}

				{#if hasAoe}
					{@render damageMetricsTable(
						'AoE (Burst) Damage',
						selectedGun.burstType ? DAMAGE_TYPE_LABELS[selectedGun.burstType] : null,
						normalResult.aoe,
						ammoResult?.aoe ?? null,
					)}
				{:else}
					<p class="mt-2.5 mb-0 text-xs text-muted-foreground">AoE / Burst Damage: None</p>
				{/if}

				{#if hasPrimary && hasAoe}
					{@render damageMetricsTable(
						'Combined Total (Primary + AoE)',
						null,
						normalResult.total,
						ammoResult?.total ?? null,
					)}
				{/if}
			</Card.Content>
		</Card.Root>
	{/if}
{/if}

<div class="my-2.5 flex flex-wrap items-start gap-3">
	<Card.Root class="w-fit max-w-full py-3">
		<Card.Content class="px-4">
			<h3 class="mt-0! mb-1.5 text-base font-semibold">Damage Type Multipliers</h3>
			<Table.Root class="w-auto">
				<Table.Header>
					<Table.Row>
						<Table.Head class="h-7 px-2 py-1 text-xs">Damage Type</Table.Head>
						{#each TARGET_TYPE_ORDER as target}
							<Table.Head class="h-7 px-2 py-1 text-right text-xs">
								{TARGET_TYPE_LABELS[target]}
							</Table.Head>
						{/each}
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each DAMAGE_TYPE_ORDER as dmgType}
						<Table.Row>
							<Table.Cell class="px-2 py-1 text-xs font-medium">
								{DAMAGE_TYPE_LABELS[dmgType]}
							</Table.Cell>
							{#each TARGET_TYPE_ORDER as target}
								{@const mult = DAMAGE_MULTIPLIERS[dmgType][target]}
								<Table.Cell
									class={`px-2 py-1 text-right font-mono text-xs ${effectivenessCellClass(mult)}`}
								>
									{mult}×
								</Table.Cell>
							{/each}
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
			<div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
				<span class="inline-flex items-center gap-1">
					<span class="inline-block h-3 w-3 rounded-xs border bg-emerald-500/20"></span> ≥1.5×
				</span>
				<span class="inline-flex items-center gap-1">
					<span class="inline-block h-3 w-3 rounded-xs border bg-emerald-500/10"></span> &gt;1×
				</span>
				<span class="inline-flex items-center gap-1">
					<span class="inline-block h-3 w-3 rounded-xs border bg-amber-500/10"></span> 0.5–1×
				</span>
				<span class="inline-flex items-center gap-1">
					<span class="inline-block h-3 w-3 rounded-xs border bg-red-500/12"></span> &lt;0.5×
				</span>
				<span class="inline-flex items-center gap-1">
					<span class="inline-block h-3 w-3 rounded-xs border bg-red-500/25"></span> 0×
				</span>
			</div>
		</Card.Content>
	</Card.Root>

	<Card.Root class="w-fit max-w-full py-3">
		<Card.Content class="px-4">
			<h3 class="mt-0! mb-1.5 text-base font-semibold">Component HP Reference</h3>
			<Table.Root class="w-auto">
				<Table.Header>
					<Table.Row>
						<Table.Head class="h-7 px-2 py-1 text-xs">Component</Table.Head>
						<Table.Head class="h-7 px-2 py-1 text-right text-xs">HP</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each COMPONENT_HP_REFERENCE as item}
						<Table.Row>
							<Table.Cell class="px-2 py-1 text-xs font-medium whitespace-nowrap">
								{item.name}
							</Table.Cell>
							<Table.Cell class="px-2 py-1 text-right font-mono text-xs whitespace-nowrap">
								{item.hp.toLocaleString()}
								{#if item.note}
									<span class="font-sans text-[11px] text-muted-foreground">
										({item.note})
									</span>
								{/if}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>
