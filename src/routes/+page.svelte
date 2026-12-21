<script lang="ts">
	import { page } from '$app/state';
</script>

<h1>{page.data.title}</h1>

<h3>Game Data</h3>
<ul class="mt-2 ml-6 list-disc">
	<li><a href="clans">Clans</a></li>
	<li><a href="players">Players</a></li>
	<li><a href="faction-leaders">Faction Leaders</a></li>
	<ul class="ml-6 list-disc">
		<li><a href="faction-leaders/faction-effort">Faction Effort</a></li>
		<li><a href="faction-leaders/leader-history">Leader History</a></li>
	</ul>
	<li><a href="world-map-battles">World Map Battles</a></li>
	<li><a href="world-map-missions">World Map Missions</a></li>
	<li><a href="https://goi-world-map.drpitlazar.us">GOI World Map</a></li>
</ul>

<h3>Books</h3>
<ul class="mt-2 ml-6 list-disc">
	<li><a href="books/wilsons-notes-vol-1">Wilson's Notes Vol. 1</a></li>
	<li><a href="books/wilsons-notes-vol-2">Wilson's Notes Vol. 2</a></li>
	<li><a href="books/evadnes-ship-reports">Evadne's Ship Reports</a></li>
	<li><a href="books/lusses-travels">Lusse's Travels</a></li>
	<li><a href="books/bloodshed-among-the-factions">Bloodshed Among the Factions!</a></li>
</ul>

<h3>Reference</h3>
<ul class="mt-2 ml-6 list-disc">
	<li><a href="reference/badges">Badges</a></li>
	<li><a href="reference/decals">Decals</a></li>
	<li><a href="reference/equipment">Equipment</a></li>
	<li><a href="reference/figureheads">Figureheads</a></li>
	<li><a href="reference/profile-pictures">Profile Pictures</a></li>
	<li><a href="reference/themes">Themes</a></li>
	<li><a href="reference/titles">Titles</a></li>
</ul>

<h3>Server Config</h3>
<ul class="mt-2 ml-6 list-disc">
	<li><a href="server-config">Version History</a></li>
	<li><a href="server-config/compare">Compare Versions</a></li>
	<li><a href="server-config/explorer">Entity Explorer</a></li>
	<li><a href="game-data/difficulty-levels">Difficulty Levels</a></li>
	<li><a href="game-data/float-constants">Float Constants</a></li>
	<li><a href="game-data/ship-models">Ship Models</a></li>
	<li><a href="game-data/skills">Skills</a></li>
	<li><a href="game-data/system-configuration">System Configuration</a></li>
	<li><a href="game-data/text">Text</a></li>
</ul>

<h3>Tools</h3>
<ul class="mt-2 ml-6 list-disc">
	<li><a href="damage-calculator">Damage Calculator</a></li>
	<li><a href="ship-builder">Ship Builder</a></li>
</ul>
