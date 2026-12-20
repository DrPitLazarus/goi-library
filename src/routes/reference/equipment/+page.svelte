<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';

	let { data } = $props();

	const sortById = (a: { id: number }, b: { id: number }) => a.id - b.id;

	let equipment = $derived(data.equipment);
	let pilot = $derived(equipment.filter((item) => item.type === 'Helm').sort(sortById));
	let gunner = $derived(equipment.filter((item) => item.type === 'Gun').sort(sortById));
	let engineer = $derived(equipment.filter((item) => item.type === 'Repair').sort(sortById));
	let specialPilot = $derived(
		equipment.filter((item) => item.type === 'SpecialPilot').sort(sortById),
	);
	let specialGunner = $derived(
		equipment.filter((item) => item.type === 'SpecialGunner').sort(sortById),
	);
	let specialEngineer = $derived(
		equipment.filter((item) => item.type === 'SpecialEngineer').sort(sortById),
	);
	let equipmentCount = $derived(
		pilot.length +
			gunner.length +
			engineer.length +
			specialPilot.length +
			specialGunner.length +
			specialEngineer.length,
	);

	const assets = import.meta.glob('#lib/assets/items/equipment/*.png', { eager: true });

	function getImage(filename: string) {
		return (assets[`/src/lib/assets/items/equipment/skill${filename}.png`] as { default: string })
			?.default;
	}

	function buildExplorerUrl(activationId: number): string {
		const params = new URLSearchParams({
			type: 'SkillConfig',
			key: String(activationId),
		});
		const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
		const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
		if (selectedVersionId !== null && selectedVersionId !== latestVersionId) {
			params.set('v', String(selectedVersionId));
		}
		return `/server-config/explorer?${params.toString()}`;
	}

	function formatParamValue(raw: string): string {
		const trimmed = raw.trim();
		const num = Number(trimmed);
		return trimmed !== '' && Number.isFinite(num) ? num.toFixed(2) : raw;
	}
</script>

<h1>{page.data.title}</h1>

<p>
	Equipment sorted by ID. There are {equipmentCount} equipment.
	<br />
	<i>"Heroic Stamina Ability" is not in the game.</i>
</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

{#snippet equipmentSection(heading: string, items: typeof equipment)}
	<h2>{heading}</h2>
	<table class="w-full">
		{#each items as item}
			<tbody>
				<tr>
					<td class="w-36 align-top">
						<img
							class="equipment-icon"
							src={getImage(item.id.toString())}
							alt="Equipment."
							height="256"
							width="256"
							loading="lazy"
						/>
					</td>
					<td class="align-top">
						<div class="flex flex-wrap items-center gap-2">
							<h3 class="my-0!">{item.nameTextEn}</h3>
							{#if item.changeType === 'added'}
								<Badge>Added</Badge>
							{:else if item.changeType === 'modified'}
								<Badge variant="secondary">Modified</Badge>
							{/if}
							<Button variant="outline" size="sm" class="ml-auto" href={buildExplorerUrl(item.id)}>
								View Entity
							</Button>
						</div>
						<p>{item.descriptionTextEn}</p>
						{#if item.effects.length > 0}
							<table class="mt-2 inline-table text-sm">
								<thead>
									<tr>
										<th class="border-b border-goiyellow-header text-left">Effect</th>
										<th class="border-b border-goiyellow-header text-left">Duration</th>
										<th class="border-b border-goiyellow-header text-left">Strength</th>
									</tr>
								</thead>
								<tbody>
									{#each item.effects as effect}
										<tr>
											<td>{effect.type}</td>
											<td class="text-right">{effect.duration}</td>
											<td class="text-right">{effect.strength.toFixed(2)}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						{/if}
						{#if item.specialAbility}
							<div class="mt-2 flex flex-wrap items-start gap-4">
								<table class="inline-table text-sm">
									<thead>
										<tr>
											<th class="border-b border-goiyellow-header text-left">Special Ability</th>
											<th class="border-b border-goiyellow-header text-left">Value</th>
										</tr>
									</thead>
									<tbody>
										<tr>
											<td>Duration</td>
											<td class="text-right">{item.specialAbility.duration}</td>
										</tr>
										<tr>
											<td>Cooldown Time</td>
											<td class="text-right">{item.specialAbility.cooldownTime}</td>
										</tr>
										<tr>
											<td>Shipwide Display</td>
											<td>{item.specialAbility.shipwideDisplay}</td>
										</tr>
									</tbody>
								</table>
								{#if item.specialAbility.params.length > 0}
									<table class="inline-table text-sm">
										<thead>
											<tr>
												<th class="border-b border-goiyellow-header text-left">Param</th>
												<th class="border-b border-goiyellow-header text-left">Value</th>
											</tr>
										</thead>
										<tbody>
											{#each item.specialAbility.params as param}
												<tr>
													<td>{param.key}</td>
													<td class="text-right">{formatParamValue(param.value)}</td>
												</tr>
											{/each}
										</tbody>
									</table>
								{/if}
							</div>
						{/if}
					</td>
				</tr>
			</tbody>
		{/each}
	</table>
{/snippet}

{@render equipmentSection('Pilot', pilot)}
{@render equipmentSection('Pilot Specials (PvE)', specialPilot)}
{@render equipmentSection('Gunner', gunner)}
{@render equipmentSection('Gunner Specials (PvE)', specialGunner)}
{@render equipmentSection('Engineer', engineer)}
{@render equipmentSection('Engineer Specials (PvE)', specialEngineer)}

<style>
	img.equipment-icon {
		min-width: 128px;
		width: 128px;
	}
</style>
