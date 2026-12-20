<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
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
	<table>
		{#each items as item}
			<tbody>
				<tr>
					<td>
						<img
							src={getImage(item.id.toString())}
							alt="Equipment."
							height="256"
							width="256"
							loading="lazy"
						/>
					</td>
					<td>
						<h3 class="mt-0">
							{item.nameTextEn}
							{#if item.changeType === 'added'}
								<Badge class="ml-2">Added</Badge>
							{:else if item.changeType === 'modified'}
								<Badge variant="secondary" class="ml-2">Modified</Badge>
							{/if}
						</h3>
						<p>{item.descriptionTextEn}</p>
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
	table {
		& img {
			min-width: 128px;
			width: 128px;
		}
	}
</style>
