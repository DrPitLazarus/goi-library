<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Select as SelectPrimitive } from 'bits-ui';
	import { appName } from '#lib/shared.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';
	import ShipBuilderArcViews from '#lib/components/ShipBuilderArcViews.svelte';
	import ShipBuilderSavedBuilds from '#lib/components/ShipBuilderSavedBuilds.svelte';
	import { GUN_DIAGRAM_COLORS } from '#lib/components/ShipGunArcDiagram.svelte';
	import {
		createDefaultShipBuild,
		createEmptyCrewPreset,
		createSavedBuildEntry,
		decodeShipBuild,
		encodeShipBuild,
		formatGunSize,
		hasPveSelection,
		MAX_BUILD_DESCRIPTION_LENGTH,
		MAX_BUILD_NAME_LENGTH,
		mergeSavedBuilds,
		OG_DESCRIPTION_APPROX_MAX_CHARS,
		OG_TITLE_MAX_CHARS,
		parseSavedBuildsJson,
		sanitizeShipBuild,
		SAVED_BUILDS_STORAGE_KEY,
		willDescriptionFitInEmbed,
		willTitleFitInEmbed,
		type AvatarClass,
		type BuildMode,
		type CrewRole,
		type SavedShipBuild,
		type ShipBuildState,
	} from '#lib/ship-builder.ts';

	let { data } = $props();

	const skillAssets = import.meta.glob('#lib/assets/items/equipment/*.png', { eager: true });
	const gunLightAssets = import.meta.glob('#lib/assets/items/guns-light/*.webp', { eager: true });
	const gunHeavyAssets = import.meta.glob('#lib/assets/items/guns-heavy/*.webp', { eager: true });
	const shipAssets = import.meta.glob('#lib/assets/ships/*.webp', { eager: true });

	function getShipImage(nameEn: string): string | undefined {
		if (!nameEn) return undefined;
		return (
			shipAssets[`/src/lib/assets/ships/${nameEn.toLowerCase()}.webp`] as
				{ default: string } | undefined
		)?.default;
	}

	function getSkillIcon(id: number | null): string | undefined {
		if (id === null) return undefined;
		return (skillAssets[`/src/lib/assets/items/equipment/skill${id}.png`] as { default: string })
			?.default;
	}

	function getGunIcon(id: number | null, size: string): string | undefined {
		if (id === null) return undefined;
		const lightKey = `/src/lib/assets/items/guns-light/item${id}.webp`;
		const heavyKey = `/src/lib/assets/items/guns-heavy/item${id}.webp`;
		const primary = size === 'MEDIUM' ? gunHeavyAssets[heavyKey] : gunLightAssets[lightKey];
		const fallback = size === 'MEDIUM' ? gunLightAssets[lightKey] : gunHeavyAssets[heavyKey];
		return ((primary ?? fallback) as { default: string } | undefined)?.default;
	}

	function cloneBuild(src: ShipBuildState): ShipBuildState {
		return {
			shipId: src.shipId,
			mode: src.mode,
			guns: [...src.guns],
			name: src.name,
			description: src.description,
			pilotRole: src.pilotRole,
			pilotSkills: [...src.pilotSkills],
			crew: [
				{ role: src.crew[0].role, skills: [...src.crew[0].skills] },
				{ role: src.crew[1].role, skills: [...src.crew[1].skills] },
				{ role: src.crew[2].role, skills: [...src.crew[2].skills] },
			],
		};
	}

	let currentUrl = $derived(page.shallow?.url ?? page.url);

	function resolveBuildFromUrl(): ShipBuildState {
		const rawB = currentUrl.searchParams.get('b');
		if (!rawB) return cloneBuild(data.initialBuild);
		const decoded = decodeShipBuild(rawB);
		return sanitizeShipBuild(
			decoded,
			data.ships,
			data.guns,
			data.classSkillSlots,
			data.skillsByType,
		);
	}

	let build = $state<ShipBuildState>(untrack(() => resolveBuildFromUrl()));
	let highlightedSlot = $state<string | null>(null);
	let copied = $state(false);
	let sharingLink = $state(false);
	let savedBuildsOpen = $state(false);
	let pvpDisabledNotice = $state(false);
	let savedBuilds = $state<SavedShipBuild[]>([]);
	let savedStatus = $state<string | null>(null);
	let urlDebounceTimer: ReturnType<typeof setTimeout> | null = null;
	let lastSyncedVersionId = untrack(() => data.serverConfig.selectedVersion?.id ?? null);
	let lastSyncedShortCode = untrack(() => data.shortCode ?? null);
	let lastSyncedB = untrack(() => currentUrl.searchParams.get('b') ?? '');

	onMount(() => {
		try {
			savedBuilds = parseSavedBuildsJson(localStorage.getItem(SAVED_BUILDS_STORAGE_KEY));
		} catch {
			savedBuilds = [];
		}
	});

	function persistSavedBuilds(next: SavedShipBuild[]) {
		savedBuilds = next;
		try {
			localStorage.setItem(SAVED_BUILDS_STORAGE_KEY, JSON.stringify(next));
		} catch {
			savedStatus = 'Could not save to browser local storage.';
		}
	}

	let shipNameById = $derived(new Map(data.ships.map((s) => [s.id, s.nameEn])));

	function buildSavedShareUrl(entry: SavedShipBuild): string {
		const params = new URLSearchParams();
		const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
		if (entry.versionId !== null && entry.versionId !== latestVersionId) {
			params.set('v', String(entry.versionId));
		}
		params.set('b', entry.encoded);
		return `/ship-builder?${params.toString()}`;
	}

	function handleSaveCurrentBuild() {
		if (!selectedShip) return;
		const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
		const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
		const versionId =
			selectedVersionId !== null && selectedVersionId !== latestVersionId
				? selectedVersionId
				: null;
		const entry = createSavedBuildEntry(build, selectedShip.nameEn, versionId);
		persistSavedBuilds([entry, ...savedBuilds]);
		savedStatus = `Saved "${entry.name}".`;
	}

	function handleLoadSavedBuild(entry: SavedShipBuild) {
		const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
		const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
		const targetVersionId = entry.versionId ?? latestVersionId;

		savedBuildsOpen = false;
		if (targetVersionId !== null && targetVersionId !== selectedVersionId) {
			void goto(buildSavedShareUrl(entry));
			return;
		}

		const decoded = decodeShipBuild(entry.encoded);
		build = sanitizeShipBuild(
			decoded,
			data.ships,
			data.guns,
			data.classSkillSlots,
			data.skillsByType,
		);
		highlightedSlot = null;
		pvpDisabledNotice = false;
		syncUrl(true);
		savedStatus = `Loaded "${entry.name}".`;
	}

	function handleDeleteSavedBuild(id: string) {
		const target = savedBuilds.find((b) => b.id === id);
		persistSavedBuilds(savedBuilds.filter((b) => b.id !== id));
		if (target) {
			savedStatus = `Deleted "${target.name}".`;
		}
	}

	async function requestShortShareUrl(
		encoded: string,
		versionId: number | null,
	): Promise<string | null> {
		try {
			const res = await fetch('/api/ship-builder/share', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ encoded, versionId }),
			});
			if (!res.ok) return null;
			const json = (await res.json()) as { url?: unknown };
			return typeof json.url === 'string' && json.url ? json.url : null;
		} catch {
			return null;
		}
	}

	async function handleCopySavedShareLink(entry: SavedShipBuild): Promise<boolean> {
		const fallbackUrl = `${currentUrl.origin}${buildSavedShareUrl(entry)}`;
		const shortUrl = await requestShortShareUrl(entry.encoded, entry.versionId);
		const url = shortUrl ?? fallbackUrl;
		try {
			await navigator.clipboard.writeText(url);
			return true;
		} catch {
			savedStatus = 'Could not copy link to clipboard.';
			return false;
		}
	}

	function handleImportSavedBuilds(incoming: SavedShipBuild[]): {
		added: number;
		updated: number;
	} {
		const result = mergeSavedBuilds(savedBuilds, incoming);
		persistSavedBuilds(result.merged);
		return { added: result.added, updated: result.updated };
	}

	$effect(() => {
		const nextVersionId = data.serverConfig.selectedVersion?.id ?? null;
		const nextShortCode = data.shortCode ?? null;
		const nextB = currentUrl.searchParams.get('b') ?? '';
		if (
			nextVersionId !== lastSyncedVersionId ||
			nextShortCode !== lastSyncedShortCode ||
			nextB !== lastSyncedB
		) {
			if (urlDebounceTimer) {
				clearTimeout(urlDebounceTimer);
				urlDebounceTimer = null;
			}
			lastSyncedVersionId = nextVersionId;
			lastSyncedShortCode = nextShortCode;
			lastSyncedB = nextB;
			build = resolveBuildFromUrl();
		}
	});

	$effect(() => {
		return () => {
			if (urlDebounceTimer) clearTimeout(urlDebounceTimer);
		};
	});

	let selectedShip = $derived(
		data.ships.find((s) => s.id === build.shipId) ?? data.ships[0] ?? null,
	);

	let gunsById = $derived(new Map(data.guns.map((g) => [g.id, g])));
	let gunsBySize = $derived.by(() => {
		const map = new Map<string, typeof data.guns>();
		for (const gun of data.guns) {
			const list = map.get(gun.size) ?? [];
			list.push(gun);
			map.set(gun.size, list);
		}
		return map;
	});

	let equippedGuns = $derived(
		selectedShip
			? selectedShip.gunSlots.map((_, idx) => {
					const gunId = build.guns[idx] ?? null;
					return gunId !== null ? (gunsById.get(gunId) ?? null) : null;
				})
			: [],
	);

	let hasPveEquipped = $derived(
		hasPveSelection(
			build.guns,
			build.pilotSkills,
			build.crew,
			gunsById,
			data.classSkillSlots,
			data.skillsByType,
			build.pilotRole,
		),
	);

	$effect(() => {
		if (!hasPveEquipped) {
			pvpDisabledNotice = false;
		}
	});

	let titleFitsInEmbed = $derived(willTitleFitInEmbed(build.name));
	let descriptionFitsInEmbed = $derived(willDescriptionFitInEmbed(build.description));

	function handleDescriptionKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') {
			e.preventDefault();
		}
	}

	function handleDescriptionInput() {
		const normalized = build.description
			.replace(/[\r\n]+/g, ' ')
			.slice(0, MAX_BUILD_DESCRIPTION_LENGTH);
		if (normalized !== build.description) {
			build.description = normalized;
		}
		syncUrl(false);
	}

	let ogImageUrl = $derived.by(() => {
		const params = new URLSearchParams();
		if (build.shipId > 0) {
			params.set('b', encodeShipBuild(build));
		}
		const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
		const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
		if (selectedVersionId !== null && selectedVersionId !== latestVersionId) {
			params.set('v', String(selectedVersionId));
		}
		return params.size > 0
			? `/api/ship-builder/og.png?${params.toString()}`
			: '/api/ship-builder/og.png';
	});

	function buildShareUrl(): string {
		const params = new URLSearchParams();
		const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
		const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
		if (selectedVersionId !== null && selectedVersionId !== latestVersionId) {
			params.set('v', String(selectedVersionId));
		}
		if (build.shipId > 0) {
			params.set('b', encodeShipBuild(build));
		}
		return params.size > 0 ? `/ship-builder?${params.toString()}` : '/ship-builder';
	}

	function syncUrl(immediate = false) {
		if (urlDebounceTimer) {
			clearTimeout(urlDebounceTimer);
			urlDebounceTimer = null;
		}
		const run = () => {
			lastSyncedB = build.shipId > 0 ? encodeShipBuild(build) : '';
			const target = buildShareUrl();
			if (currentUrl.pathname === '/ship-builder') {
				void goto(target, { shallow: true, replace: true, state: page.state });
			} else {
				void goto(target, { replace: true });
			}
		};
		if (immediate) {
			run();
		} else {
			urlDebounceTimer = setTimeout(run, 250);
		}
	}

	function isPveSkill(slotType: string, skillId: number | null): boolean {
		if (skillId === null) return false;
		if (slotType.startsWith('Special')) return true;
		const list = data.skillsByType[slotType] ?? [];
		return list.some((skill) => skill.id === skillId && skill.coopOnly);
	}

	function handleModeChange(nextMode: BuildMode) {
		if (nextMode === 'pvp' && hasPveEquipped) {
			pvpDisabledNotice = true;
			return;
		}
		pvpDisabledNotice = false;
		build.mode = nextMode;
		syncUrl(true);
	}

	function handleShipChange(val: string) {
		const nextId = Number(val);
		const nextShip = data.ships.find((s) => s.id === nextId);
		if (!nextShip) return;
		build.shipId = nextShip.id;
		build.guns = nextShip.gunSlots.map(() => null);
		highlightedSlot = null;
		pvpDisabledNotice = false;
		syncUrl(true);
	}

	function handleGunChange(slotIdx: number, val: string) {
		const nextGuns = [...build.guns];
		const gunId = val === 'EMPTY' ? null : Number(val);
		nextGuns[slotIdx] = gunId;
		build.guns = nextGuns;
		if (gunId !== null && gunsById.get(gunId)?.coopOnly) {
			build.mode = 'pve';
		}
		syncUrl(true);
	}

	function handlePilotRoleChange(val: string) {
		if (val !== 'Pilot' && val !== 'Engineer' && val !== 'Gunner') return;
		const role: AvatarClass = val;
		build.pilotRole = role;
		build.pilotSkills = (data.classSkillSlots[role] ?? []).map(() => null);
		syncUrl(true);
	}

	function handlePilotSkillChange(slotIdx: number, val: string) {
		const next = [...build.pilotSkills];
		const skillId = val === 'EMPTY' ? null : Number(val);
		next[slotIdx] = skillId;
		build.pilotSkills = next;
		if (isPveSkill((data.classSkillSlots[build.pilotRole] ?? [])[slotIdx] ?? '', skillId)) {
			build.mode = 'pve';
		}
		syncUrl(true);
	}

	function handleCrewRoleChange(crewIdx: number, val: string) {
		if (val !== 'Engineer' && val !== 'Gunner') return;
		const role: CrewRole = val;
		const nextCrew: ShipBuildState['crew'] = [build.crew[0], build.crew[1], build.crew[2]];
		nextCrew[crewIdx] = createEmptyCrewPreset(role, data.classSkillSlots);
		build.crew = nextCrew;
		syncUrl(true);
	}

	function handleCrewSkillChange(crewIdx: number, slotIdx: number, val: string) {
		const current = build.crew[crewIdx];
		const nextSkills = [...current.skills];
		const skillId = val === 'EMPTY' ? null : Number(val);
		nextSkills[slotIdx] = skillId;
		const nextCrew: ShipBuildState['crew'] = [build.crew[0], build.crew[1], build.crew[2]];
		nextCrew[crewIdx] = { role: current.role, skills: nextSkills };
		build.crew = nextCrew;
		if (isPveSkill((data.classSkillSlots[current.role] ?? [])[slotIdx] ?? '', skillId)) {
			build.mode = 'pve';
		}
		syncUrl(true);
	}

	function handleReset() {
		if (!selectedShip) return;
		build = createDefaultShipBuild(selectedShip, data.classSkillSlots);
		highlightedSlot = null;
		pvpDisabledNotice = false;
		syncUrl(true);
	}

	async function copyShareLink() {
		const fallbackUrl = `${currentUrl.origin}${buildShareUrl()}`;
		let targetUrl = fallbackUrl;

		if (build.shipId > 0) {
			const encoded = encodeShipBuild(build);
			const initialEncoded = encodeShipBuild(data.initialBuild);
			const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			const versionId =
				selectedVersionId !== null && selectedVersionId !== latestVersionId
					? selectedVersionId
					: null;

			if (data.shortCode && encoded === initialEncoded && !currentUrl.searchParams.get('v')) {
				targetUrl = `${currentUrl.origin}/ship-builder/${data.shortCode}`;
			} else {
				sharingLink = true;
				try {
					const shortUrl = await requestShortShareUrl(encoded, versionId);
					if (shortUrl) targetUrl = shortUrl;
				} finally {
					sharingLink = false;
				}
			}
		}

		try {
			await navigator.clipboard.writeText(targetUrl);
			copied = true;
			setTimeout(() => {
				copied = false;
			}, 1500);
		} catch {
			// Ignore clipboard permission errors.
		}
	}

	function buildShipExplorerUrl(shipId: number): string {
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

	function formatNum(value: number, decimals = 2): string {
		if (!Number.isFinite(value)) return '0';
		return Number(value.toFixed(decimals)).toLocaleString(undefined, {
			maximumFractionDigits: decimals,
		});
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

	function formatSlotTypeLabel(slotType: string): string {
		if (slotType === 'Helm') return 'Pilot';
		if (slotType === 'Gun') return 'Gunner';
		if (slotType === 'Repair') return 'Engineer';
		if (slotType.startsWith('Special')) return 'PvE Special';
		return slotType;
	}

	function formatSlotTypeShort(slotType: string): string {
		if (slotType === 'Helm') return 'Pilot';
		if (slotType === 'Gun') return 'Gun';
		if (slotType === 'Repair') return 'Eng';
		if (slotType.startsWith('Special')) return 'PvE';
		return slotType.slice(0, 3);
	}

	function getCrewSummaryText(slotTypes: string[], skills: Array<number | null>): string {
		const names: string[] = [];
		for (let i = 0; i < slotTypes.length; i++) {
			const id = skills[i] ?? null;
			if (id === null) continue;
			const matched = (data.skillsByType[slotTypes[i]] ?? []).find((s) => s.id === id);
			if (matched) names.push(matched.nameEn);
		}
		return names.length > 0 ? names.join(', ') : 'None';
	}

	function getSkillLabel(slotType: string, skillId: number | null): string {
		if (skillId === null) return '— None —';
		const list = data.skillsByType[slotType] ?? [];
		const matched = list.find((s) => s.id === skillId);
		if (!matched) return '— None —';
		return matched.coopOnly ? `${matched.nameEn} (PvE)` : matched.nameEn;
	}

	function getSkillOptions(slotType: string) {
		return data.skillsByType[slotType] ?? [];
	}

	function formatDefaultLoadoutLabel(loadout: { gameType: string; loadoutIndex: number }): string {
		return `${loadout.gameType} #${loadout.loadoutIndex + 1}`;
	}

	let matchedDefaultLoadoutKey = $derived.by(() => {
		if (!selectedShip) return '';
		for (const loadout of selectedShip.defaultGunLoadouts) {
			const matches = selectedShip.gunSlots.every((slot, idx) => {
				const rawId = loadout.guns[slot.slot];
				const g = rawId !== undefined ? gunsById.get(rawId) : undefined;
				const expected = g && g.size === slot.size ? g.id : null;
				return (build.guns[idx] ?? null) === expected;
			});
			if (matches) return loadout.key;
		}
		return '';
	});

	let selectedDefaultLoadout = $derived(
		selectedShip?.defaultGunLoadouts.find((l) => l.key === matchedDefaultLoadoutKey) ?? null,
	);

	function handleDefaultLoadoutChange(key: string) {
		if (!selectedShip) return;
		const loadout = selectedShip.defaultGunLoadouts.find((l) => l.key === key);
		if (!loadout) return;
		const nextGuns = selectedShip.gunSlots.map((slot) => {
			const rawId = loadout.guns[slot.slot];
			const g = rawId !== undefined ? gunsById.get(rawId) : undefined;
			return g && g.size === slot.size ? g.id : null;
		});
		build.guns = nextGuns;
		if (
			loadout.gameType === 'Coop' ||
			nextGuns.some((gunId) => gunId !== null && gunsById.get(gunId)?.coopOnly)
		) {
			build.mode = 'pve';
		}
		syncUrl(true);
	}
</script>

<svelte:head>
	{#if data.og}
		<meta name="description" content={data.og.description} />
		<meta name="theme-color" content={data.og.themeColor} />
		<meta property="og:type" content="website" />
		<meta property="og:site_name" content={appName} />
		<meta property="og:title" content={data.og.title} />
		<meta property="og:description" content={data.og.description} />
		<meta property="og:url" content={page.url.href} />
		<meta property="og:image" content={`${page.url.origin}${data.og.imagePath}`} />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:image:type" content="image/png" />
		<meta name="twitter:card" content="summary_large_image" />
		<meta name="twitter:title" content={data.og.title} />
		<meta name="twitter:description" content={data.og.description} />
		<meta name="twitter:image" content={`${page.url.origin}${data.og.imagePath}`} />
	{/if}
</svelte:head>

<div class="flex flex-wrap items-center gap-3">
	<h1>Ship Builder</h1>
</div>

<p class="my-1! text-sm">
	Design a ship loadout, inspect top and side firing arcs and range, recommend crew loadouts, and
	share builds via URL.
</p>

<div class="flex flex-wrap items-center gap-3">
	<ServerConfigVersionSelect
		versions={data.serverConfig.versions}
		selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
		latestVersionId={data.serverConfig.latestVersion?.id ?? null}
	/>
	<div class="ml-auto flex flex-wrap items-center gap-2">
		<Button variant="default" size="sm" disabled={sharingLink} onclick={copyShareLink}>
			{sharingLink ? 'Copying...' : copied ? 'Copied!' : 'Copy Share Link'}
		</Button>
		<Button
			variant="outline"
			size="sm"
			onclick={() => {
				savedStatus = null;
				savedBuildsOpen = true;
			}}
		>
			Save / Load Build{savedBuilds.length > 0 ? ` (${savedBuilds.length})` : ''}
		</Button>
		<Button variant="outline" size="sm" onclick={handleReset}>Reset Build</Button>
		{#if selectedShip}
			<Button variant="outline" size="sm" href={ogImageUrl} rel="noopener noreferrer">
				Open Embed Image
			</Button>
			<Button variant="outline" size="sm" href={buildShipExplorerUrl(selectedShip.id)}>
				View Ship Entity
			</Button>
		{/if}
	</div>
</div>

<div class="mb-4">
	{#if !selectedShip}
		<p class="text-muted-foreground">No ship data available for this server config version.</p>
	{:else}
		<div class="space-y-6">
			<!-- Build Info & Ship / Gun Selection -->
			<Card.Root class="gap-0 p-4">
				<h2 class="mt-0! mb-3 text-xl font-semibold">Build & Loadout</h2>

				<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
					<div>
						<div class="flex items-baseline justify-between gap-2">
							<Label for="build-name">Ship / Build Name</Label>
							<span
								class="text-xs tabular-nums {titleFitsInEmbed
									? 'text-muted-foreground'
									: 'font-medium text-amber-400'}"
							>
								{build.name.length} / {MAX_BUILD_NAME_LENGTH}
							</span>
						</div>
						<Input
							id="build-name"
							type="text"
							maxlength={MAX_BUILD_NAME_LENGTH}
							bind:value={build.name}
							oninput={() => syncUrl(false)}
							placeholder="e.g. Brawling Goldfish"
							class="mt-1"
						/>
						{#if !titleFitsInEmbed}
							<p class="mt-1 mb-0 text-xs text-amber-400" role="status">
								Title exceeds {OG_TITLE_MAX_CHARS} characters and will be truncated in the embed image.
							</p>
						{/if}
					</div>
					<div>
						<div class="flex items-baseline justify-between gap-2">
							<Label for="build-desc">Short Description</Label>
							<span
								class="text-xs tabular-nums {descriptionFitsInEmbed
									? 'text-muted-foreground'
									: 'font-medium text-amber-400'}"
							>
								{build.description.length} / {MAX_BUILD_DESCRIPTION_LENGTH}
							</span>
						</div>
						<textarea
							id="build-desc"
							rows="3"
							maxlength={MAX_BUILD_DESCRIPTION_LENGTH}
							bind:value={build.description}
							onkeydown={handleDescriptionKeydown}
							oninput={handleDescriptionInput}
							placeholder="Optional notes, tactics, or target range..."
							class="mt-1 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs ring-offset-background transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
						></textarea>
						{#if !descriptionFitsInEmbed}
							<p class="mt-1 mb-0 text-xs text-amber-400" role="status">
								Description won't fit on 2 lines (~{OG_DESCRIPTION_APPROX_MAX_CHARS} chars) and will be
								truncated in the embed image.
							</p>
						{/if}
					</div>
				</div>

				<div class="mt-4 flex flex-wrap items-center gap-4">
					{#if getShipImage(selectedShip.nameEn)}
						<img
							src={getShipImage(selectedShip.nameEn)}
							alt={selectedShip.nameEn}
							class="h-24 w-24 shrink-0 rounded border bg-muted/20 object-contain sm:h-28 sm:w-28"
						/>
					{/if}
					<div class="min-w-60">
						<Label>Ship</Label>
						<div class="mt-1">
							<Select.Root
								type="single"
								value={String(selectedShip.id)}
								onValueChange={handleShipChange}
							>
								<Select.Trigger class="min-w-60">
									{selectedShip.nameEn}
								</Select.Trigger>
								<Select.Content>
									<Select.Group>
										{#each data.ships as s (s.id)}
											<Select.Item value={String(s.id)} label={s.nameEn}>
												{s.nameEn}
											</Select.Item>
										{/each}
									</Select.Group>
								</Select.Content>
							</Select.Root>
						</div>
					</div>
					<div>
						<Label>Mode</Label>
						<div
							class="mt-1 inline-flex rounded-md border border-border bg-muted/20 p-0.5"
							role="group"
							aria-label="Build mode"
						>
							<button
								type="button"
								class="rounded px-4 py-1.5 text-sm font-semibold transition-colors {hasPveEquipped
									? 'cursor-not-allowed border border-transparent text-muted-foreground opacity-45'
									: build.mode === 'pvp'
										? 'border border-[#9e4f4f] bg-[#743535] text-white'
										: 'border border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground'}"
								aria-pressed={build.mode === 'pvp'}
								aria-disabled={hasPveEquipped}
								title={hasPveEquipped
									? 'Remove PvE guns or abilities to switch to PvP.'
									: undefined}
								onclick={() => handleModeChange('pvp')}
							>
								PvP
							</button>
							<button
								type="button"
								class="rounded px-4 py-1.5 text-sm font-semibold transition-colors {build.mode ===
								'pve'
									? 'border border-[#4b8ab0] bg-[#2F617F] text-white'
									: 'border border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground'}"
								aria-pressed={build.mode === 'pve'}
								onclick={() => handleModeChange('pve')}
							>
								PvE
							</button>
						</div>
						{#if pvpDisabledNotice && hasPveEquipped}
							<p class="mt-1 mb-0 text-xs text-muted-foreground" role="status">
								PvP is unavailable while PvE guns or abilities are equipped.
							</p>
						{/if}
					</div>
				</div>

				<div class="mt-6 mb-2 flex flex-wrap items-center gap-3">
					<h3 class="my-0! text-base font-semibold">
						Gun Loadout ({selectedShip.gunSlots.length})
					</h3>
					{#if selectedShip.defaultGunLoadouts.length > 0}
						<div class="ml-auto flex items-center gap-2">
							<Label class="text-xs text-muted-foreground">Default Loadout:</Label>
							<Select.Root
								type="single"
								value={matchedDefaultLoadoutKey}
								onValueChange={handleDefaultLoadoutChange}
							>
								<Select.Trigger class="h-8 min-w-44 text-xs">
									{selectedDefaultLoadout
										? formatDefaultLoadoutLabel(selectedDefaultLoadout)
										: 'Select default loadout...'}
								</Select.Trigger>
								<Select.Content>
									<Select.Group>
										{#each selectedShip.defaultGunLoadouts as loadout (loadout.key)}
											<Select.Item value={loadout.key} label={formatDefaultLoadoutLabel(loadout)}>
												{formatDefaultLoadoutLabel(loadout)}
											</Select.Item>
										{/each}
									</Select.Group>
								</Select.Content>
							</Select.Root>
						</div>
					{/if}
				</div>
				<div class="flex flex-wrap items-center gap-3">
					{#each selectedShip.gunSlots as slot, idx (slot.slot)}
						{@const equipped = equippedGuns[idx] ?? null}
						{@const gunIconSrc = getGunIcon(equipped?.id ?? null, slot.size)}
						{@const options = gunsBySize.get(slot.size) ?? []}
						{@const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length]}
						{@const isHighlighted = highlightedSlot === slot.slot}
						{@const sizeLabel = formatGunSize(slot.size)}
						<Select.Root
							type="single"
							value={equipped ? String(equipped.id) : 'EMPTY'}
							onValueChange={(val) => handleGunChange(idx, val)}
						>
							<SelectPrimitive.Trigger
								class="relative flex h-22 w-22 shrink-0 cursor-pointer items-center justify-center rounded-lg p-1.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-24 sm:w-24 {equipped
									? 'border-2 bg-[#170c0b]'
									: 'border border-dashed border-muted-foreground/35 bg-muted/10 hover:bg-muted/25'} {isHighlighted
									? 'ring-2 ring-goiyellow-header'
									: ''}"
								style={equipped ? `border-color: ${color};` : undefined}
								title={`Slot ${idx + 1} (${sizeLabel}, ${formatFacing(slot.facingYaw)}): ${equipped ? equipped.nameEn : 'Click to select gun'}`}
								aria-label={`Gun slot ${idx + 1} (${sizeLabel}): ${equipped ? equipped.nameEn : 'Empty'}`}
								onmouseenter={() => (highlightedSlot = slot.slot)}
								onmouseleave={() => {
									if (highlightedSlot === slot.slot) highlightedSlot = null;
								}}
								onfocus={() => (highlightedSlot = slot.slot)}
								onblur={() => {
									if (highlightedSlot === slot.slot) highlightedSlot = null;
								}}
							>
								{#if gunIconSrc}
									<img
										src={gunIconSrc}
										alt=""
										class="pointer-events-none h-full w-full object-contain"
									/>
								{:else}
									<span class="text-xs font-medium text-muted-foreground">{sizeLabel}</span>
								{/if}
								<span
									class="pointer-events-none absolute top-1 left-1 flex h-6 w-6 items-center justify-center rounded-full border border-white/90 text-xs font-bold text-white"
									style:background-color={color}
								>
									{idx + 1}
								</span>
								{#if equipped}
									<span
										class="pointer-events-none absolute right-1 bottom-1 rounded bg-black/75 px-1 text-[10px] font-semibold text-muted-foreground"
									>
										{slot.size === 'MEDIUM' ? 'H' : 'L'}
									</span>
								{/if}
							</SelectPrimitive.Trigger>
							<Select.Content>
								<Select.Group>
									<Select.Item value="EMPTY" label="— Empty —">— Empty —</Select.Item>
									{#each options as gun (gun.id)}
										{@const optionIcon = getGunIcon(gun.id, gun.size)}
										<Select.Item
											value={String(gun.id)}
											label={gun.coopOnly ? `${gun.nameEn} (PvE)` : gun.nameEn}
										>
											<span class="flex items-center gap-2">
												{#if optionIcon}
													<img
														src={optionIcon}
														alt=""
														class="h-6 w-6 shrink-0 rounded bg-[#170c0b] object-contain"
													/>
												{/if}
												<span>{gun.nameEn}</span>
												{#if gun.coopOnly}
													<span class="text-xs text-muted-foreground">(PvE)</span>
												{/if}
												<span class="text-xs text-muted-foreground">
													({Math.round(gun.range)}m)
												</span>
											</span>
										</Select.Item>
									{/each}
								</Select.Group>
							</Select.Content>
						</Select.Root>
					{/each}
				</div>
				<div
					class="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-border/50 pt-3 text-xs sm:grid-cols-2 lg:grid-cols-3"
				>
					{#each selectedShip.gunSlots as slot, idx (slot.slot)}
						{@const equipped = equippedGuns[idx] ?? null}
						{@const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length]}
						<div
							class="flex items-center gap-1.5 rounded px-1 py-0.5 transition-colors {highlightedSlot ===
							slot.slot
								? 'bg-muted/40'
								: ''}"
							role="presentation"
							onmouseenter={() => (highlightedSlot = slot.slot)}
							onmouseleave={() => {
								if (highlightedSlot === slot.slot) highlightedSlot = null;
							}}
						>
							<span
								class="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
								style:background-color={color}
							>
								{idx + 1}
							</span>
							<span class="truncate font-medium {equipped ? '' : 'text-muted-foreground'}">
								{equipped ? equipped.nameEn : 'Empty'}
							</span>
							<span class="shrink-0 text-muted-foreground">
								({formatGunSize(slot.size)}, {formatFacing(slot.facingYaw)}{equipped
									? `, ${formatNum(equipped.range, 0)}m`
									: ''})
							</span>
						</div>
					{/each}
				</div>
			</Card.Root>

			<!-- Top & Side View Arc & Range Visualizers -->
			<Card.Root class="gap-0 p-4">
				<h2 class="mt-0! mb-3 text-xl font-semibold">Gun Arcs & Range</h2>
				<ShipBuilderArcViews ship={selectedShip} {equippedGuns} bind:highlightedSlot />
			</Card.Root>

			<!-- Crew Loadout Recommendations -->
			<Card.Root class="gap-0 p-4">
				<div class="mb-3 flex flex-wrap items-baseline gap-2">
					<h2 class="my-0! text-xl font-semibold">Crew Loadout Recommendations</h2>
				</div>

				<div class="space-y-1.5">
					<!-- Captain -->
					<div class="flex flex-wrap items-center gap-3 rounded-lg bg-muted/15 px-3 py-2">
						<div class="flex w-40 shrink-0 items-center gap-2 sm:w-48">
							<span class="text-sm font-semibold whitespace-nowrap">Captain</span>
							<Select.Root
								type="single"
								value={build.pilotRole}
								onValueChange={handlePilotRoleChange}
							>
								<Select.Trigger class="h-8 w-28 text-xs">
									{build.pilotRole}
								</Select.Trigger>
								<Select.Content>
									<Select.Group>
										<Select.Item value="Pilot" label="Pilot">Pilot</Select.Item>
										<Select.Item value="Gunner" label="Gunner">Gunner</Select.Item>
										<Select.Item value="Engineer" label="Engineer">Engineer</Select.Item>
									</Select.Group>
								</Select.Content>
							</Select.Root>
						</div>
						<div class="flex flex-wrap items-center gap-2">
							{#each data.classSkillSlots[build.pilotRole] ?? [] as slotType, sIdx}
								{@const selectedSkillId = build.pilotSkills[sIdx] ?? null}
								{@const iconSrc = getSkillIcon(selectedSkillId)}
								{@const options = getSkillOptions(slotType)}
								{@const skillLabel = getSkillLabel(slotType, selectedSkillId)}
								<Select.Root
									type="single"
									value={selectedSkillId !== null ? String(selectedSkillId) : 'EMPTY'}
									onValueChange={(val) => handlePilotSkillChange(sIdx, val)}
								>
									<SelectPrimitive.Trigger
										class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-12 sm:w-12 {selectedSkillId !==
										null
											? 'border border-goiyellow-header/45 bg-[#1c1b18] hover:border-goiyellow-header/80'
											: 'border border-dashed border-muted-foreground/35 bg-muted/10 hover:bg-muted/25'}"
										title={`Slot ${sIdx + 1} (${formatSlotTypeLabel(slotType)}): ${skillLabel}`}
										aria-label={`Captain slot ${sIdx + 1} (${formatSlotTypeLabel(slotType)}): ${skillLabel}`}
									>
										{#if iconSrc}
											<img
												src={iconSrc}
												alt=""
												class="pointer-events-none h-8 w-8 object-contain sm:h-9 sm:w-9"
											/>
										{:else}
											<span class="text-[10px] font-medium text-muted-foreground">
												{formatSlotTypeShort(slotType)}
											</span>
										{/if}
									</SelectPrimitive.Trigger>
									<Select.Content>
										<Select.Group>
											<Select.Item value="EMPTY" label="— None —">— None —</Select.Item>
											{#each options as skill (skill.id)}
												{@const optionIcon = getSkillIcon(skill.id)}
												<Select.Item
													value={String(skill.id)}
													label={skill.coopOnly ? `${skill.nameEn} (PvE)` : skill.nameEn}
												>
													<span class="flex items-center gap-2">
														{#if optionIcon}
															<img
																src={optionIcon}
																alt=""
																class="h-5 w-5 shrink-0 object-contain"
															/>
														{/if}
														<span>{skill.nameEn}</span>
														{#if skill.coopOnly}
															<span class="text-xs text-muted-foreground">(PvE)</span>
														{/if}
													</span>
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
							{/each}
						</div>
					</div>

					<!-- 3 Crew Recommendation Presets -->
					{#each build.crew as preset, cIdx}
						{@const slotTypes = data.classSkillSlots[preset.role] ?? []}
						<div
							class="flex flex-wrap items-center gap-3 rounded-lg px-3 py-2 {cIdx % 2 === 1
								? 'bg-muted/15'
								: ''}"
						>
							<div class="flex w-40 shrink-0 items-center gap-2 sm:w-48">
								<span class="text-sm font-semibold whitespace-nowrap">Crew {cIdx + 1}</span>
								<Select.Root
									type="single"
									value={preset.role}
									onValueChange={(val) => handleCrewRoleChange(cIdx, val)}
								>
									<Select.Trigger class="h-8 w-28 text-xs">
										{preset.role}
									</Select.Trigger>
									<Select.Content>
										<Select.Group>
											<Select.Item value="Engineer" label="Engineer">Engineer</Select.Item>
											<Select.Item value="Gunner" label="Gunner">Gunner</Select.Item>
										</Select.Group>
									</Select.Content>
								</Select.Root>
							</div>
							<div class="flex flex-wrap items-center gap-2">
								{#each slotTypes as slotType, sIdx}
									{@const selectedSkillId = preset.skills[sIdx] ?? null}
									{@const iconSrc = getSkillIcon(selectedSkillId)}
									{@const options = getSkillOptions(slotType)}
									{@const skillLabel = getSkillLabel(slotType, selectedSkillId)}
									<Select.Root
										type="single"
										value={selectedSkillId !== null ? String(selectedSkillId) : 'EMPTY'}
										onValueChange={(val) => handleCrewSkillChange(cIdx, sIdx, val)}
									>
										<SelectPrimitive.Trigger
											class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-12 sm:w-12 {selectedSkillId !==
											null
												? 'border border-goiyellow-header/45 bg-[#1c1b18] hover:border-goiyellow-header/80'
												: 'border border-dashed border-muted-foreground/35 bg-muted/10 hover:bg-muted/25'}"
											title={`Slot ${sIdx + 1} (${formatSlotTypeLabel(slotType)}): ${skillLabel}`}
											aria-label={`Crew ${cIdx + 1} slot ${sIdx + 1} (${formatSlotTypeLabel(slotType)}): ${skillLabel}`}
										>
											{#if iconSrc}
												<img
													src={iconSrc}
													alt=""
													class="pointer-events-none h-8 w-8 object-contain sm:h-9 sm:w-9"
												/>
											{:else}
												<span class="text-[10px] font-medium text-muted-foreground">
													{formatSlotTypeShort(slotType)}
												</span>
											{/if}
										</SelectPrimitive.Trigger>
										<Select.Content>
											<Select.Group>
												<Select.Item value="EMPTY" label="— None —">— None —</Select.Item>
												{#each options as skill (skill.id)}
													{@const optionIcon = getSkillIcon(skill.id)}
													<Select.Item
														value={String(skill.id)}
														label={skill.coopOnly ? `${skill.nameEn} (PvE)` : skill.nameEn}
													>
														<span class="flex items-center gap-2">
															{#if optionIcon}
																<img
																	src={optionIcon}
																	alt=""
																	class="h-5 w-5 shrink-0 object-contain"
																/>
															{/if}
															<span>{skill.nameEn}</span>
															{#if skill.coopOnly}
																<span class="text-xs text-muted-foreground">(PvE)</span>
															{/if}
														</span>
													</Select.Item>
												{/each}
											</Select.Group>
										</Select.Content>
									</Select.Root>
								{/each}
							</div>
						</div>
					{/each}
				</div>

				<div class="mt-3 space-y-1 border-t border-border/50 pt-3 text-xs">
					<div class="flex flex-wrap gap-x-2">
						<span class="w-40 shrink-0 font-semibold">Captain ({build.pilotRole})</span>
						<span class="text-muted-foreground">
							{getCrewSummaryText(data.classSkillSlots[build.pilotRole] ?? [], build.pilotSkills)}
						</span>
					</div>
					{#each build.crew as preset, cIdx}
						{@const slotTypes = data.classSkillSlots[preset.role] ?? []}
						<div class="flex flex-wrap gap-x-2">
							<span class="w-40 shrink-0 font-semibold">Crew {cIdx + 1} ({preset.role})</span>
							<span class="text-muted-foreground">
								{getCrewSummaryText(slotTypes, preset.skills)}
							</span>
						</div>
					{/each}
				</div>
			</Card.Root>

			<!-- Ship Stats & Equipped Guns -->
			<Card.Root class="gap-0 p-4">
				<h2 class="mt-0! mb-3 text-xl font-semibold">Ship Stats — {selectedShip.nameEn}</h2>
				{#if selectedShip.descriptionEn}
					<p class="mt-0 text-sm text-muted-foreground">{selectedShip.descriptionEn}</p>
				{/if}

				<div class="mt-4 flex flex-wrap items-start gap-6">
					<table class="inline-table text-sm">
						<thead>
							<tr>
								<th class="border-b border-goiyellow-header text-left">Flight / Physics</th>
								<th class="border-b border-goiyellow-header text-right">Value</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<td>Top Speed</td>
								<td class="text-right">{formatNum(selectedShip.topSpeed, 2)} m/s</td>
							</tr>
							<tr>
								<td>Acceleration</td>
								<td class="text-right">{formatNum(selectedShip.acceleration, 2)} m/s²</td>
							</tr>
							<tr>
								<td>Turn Speed</td>
								<td class="text-right">{formatNum(selectedShip.turnSpeed, 2)} deg/s</td>
							</tr>
							<tr>
								<td>Turn Acceleration</td>
								<td class="text-right">{formatNum(selectedShip.turnAcceleration, 2)} deg/s²</td>
							</tr>
							<tr>
								<td>Vertical Speed</td>
								<td class="text-right">{formatNum(selectedShip.verticalSpeed, 2)} m/s</td>
							</tr>
							<tr>
								<td>Vertical Acceleration</td>
								<td class="text-right">{formatNum(selectedShip.verticalAcceleration, 2)} m/s²</td>
							</tr>
							<tr>
								<td>Mass</td>
								<td class="text-right">{formatNum(selectedShip.massTonnes, 2)} t</td>
							</tr>
						</tbody>
					</table>

					<table class="inline-table text-sm">
						<thead>
							<tr>
								<th class="border-b border-goiyellow-header text-left">Health / Rebuild</th>
								<th class="border-b border-goiyellow-header text-right">Value</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<td>Hull Health</td>
								<td class="text-right">{formatNum(selectedShip.hullHealth, 0)}</td>
							</tr>
							<tr>
								<td>Armor Health</td>
								<td class="text-right">{formatNum(selectedShip.armorHealth, 0)}</td>
							</tr>
							<tr>
								<td>Rebuild Required</td>
								<td class="text-right">{selectedShip.rebuildRequired}</td>
							</tr>
							{#if selectedShip.balloonHealth > 0}
								{@const balloonEhp = getBalloonEhpInfo(selectedShip.parts)}
								<tr>
									<td>Balloon Health</td>
									<td class="text-right">{formatNum(selectedShip.balloonHealth, 0)}</td>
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

					{#if selectedShip.engines.length > 0}
						<div class="overflow-x-auto">
							<table class="inline-table text-sm">
								<thead>
									<tr>
										<th class="border-b border-goiyellow-header text-left">Slot</th>
										<th class="border-b border-goiyellow-header text-left">Engine</th>
										<th class="border-b border-goiyellow-header text-left">Size</th>
										<th class="border-b border-goiyellow-header text-right">Thrust</th>
										<th class="border-b border-goiyellow-header text-right">Health</th>
										<th class="border-b border-goiyellow-header text-right">Lever Arm |X|</th>
										<th class="border-b border-goiyellow-header text-right">Dmg Res</th>
									</tr>
								</thead>
								<tbody>
									{#each selectedShip.engines as engine}
										<tr>
											<td class="font-mono text-xs">{engine.slot}</td>
											<td>{engine.nameEn}</td>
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
				</div>

				<h3 class="mt-6 mb-2 text-base font-semibold">Equipped Guns Summary</h3>
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr>
								<th class="border-b border-goiyellow-header text-left">#</th>
								<th class="border-b border-goiyellow-header text-left">Slot</th>
								<th class="border-b border-goiyellow-header text-left">Gun</th>
								<th class="border-b border-goiyellow-header text-left">Size</th>
								<th class="border-b border-goiyellow-header text-left">Facing</th>
								<th class="border-b border-goiyellow-header text-left">Yaw Arc</th>
								<th class="border-b border-goiyellow-header text-left">Pitch Arc</th>
								<th class="border-b border-goiyellow-header text-right">Range</th>
								<th class="border-b border-goiyellow-header text-left">Direct</th>
								<th class="border-b border-goiyellow-header text-left">Burst / AoE</th>
								<th class="border-b border-goiyellow-header text-right">Clip</th>
								<th class="border-b border-goiyellow-header text-right">Reload</th>
							</tr>
						</thead>
						<tbody>
							{#each selectedShip.gunSlots as slot, idx (slot.slot)}
								{@const gun = equippedGuns[idx] ?? null}
								{@const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length]}
								<tr>
									<td class="font-mono text-xs whitespace-nowrap">
										<span
											class="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle"
											style:background-color={color}
										></span>{idx + 1}
									</td>
									<td class="font-mono text-xs">{slot.slot}</td>
									<td>{gun ? gun.nameEn : '— Empty —'}</td>
									<td class="text-xs">{formatGunSize(slot.size)}</td>
									<td class="whitespace-nowrap">{formatFacing(slot.facingYaw)}</td>
									<td class="whitespace-nowrap">
										{gun ? formatArcRange(gun.minYaw, gun.maxYaw) : '—'}
									</td>
									<td class="whitespace-nowrap">
										{gun ? formatArcRange(gun.minPitch, gun.maxPitch) : '—'}
									</td>
									<td class="text-right">{gun ? `${formatNum(gun.range, 0)}m` : '—'}</td>
									<td>
										{gun && gun.directAmount > 0
											? `${formatNum(gun.directAmount, 1)} ${gun.directType}`
											: '—'}
									</td>
									<td>
										{gun && gun.burstAmount > 0
											? `${formatNum(gun.burstAmount, 1)} ${gun.burstType}`
											: '—'}
									</td>
									<td class="text-right">{gun ? gun.clipSize : '—'}</td>
									<td class="text-right">{gun ? `${formatNum(gun.reloadTime, 2)}s` : '—'}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</Card.Root>
		</div>
	{/if}
</div>

<ShipBuilderSavedBuilds
	bind:open={savedBuildsOpen}
	{savedBuilds}
	{shipNameById}
	canSave={selectedShip !== null}
	onSave={handleSaveCurrentBuild}
	onLoad={handleLoadSavedBuild}
	onDelete={handleDeleteSavedBuild}
	onCopyLink={handleCopySavedShareLink}
	onImport={handleImportSavedBuilds}
	externalStatus={savedStatus}
/>
