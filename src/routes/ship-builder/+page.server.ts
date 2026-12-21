import type { PageServerLoad } from './$types';
import {
	getShipBuilderDataForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '#lib/server/server-config.ts';
import { decodeShipBuild, encodeShipBuild, sanitizeShipBuild } from '#lib/ship-builder.ts';

export const load = (async ({ url, setHeaders }) => {
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	const selectedVersionId = serverConfig.selectedVersion?.id ?? null;
	const isLatestVersion =
		selectedVersionId !== null && selectedVersionId === serverConfig.latestVersion?.id;

	const { ships, guns, classSkillSlots, skillsByType } = selectedVersionId
		? await getShipBuilderDataForVersion(selectedVersionId, isLatestVersion)
		: {
				ships: [],
				guns: [],
				classSkillSlots: { Pilot: [], Engineer: [], Gunner: [] },
				skillsByType: {},
			};

	const decoded = decodeShipBuild(url.searchParams.get('b'));
	const hasValidBuild =
		decoded !== null &&
		typeof decoded.shipId === 'number' &&
		ships.some((s) => s.id === decoded.shipId);
	const initialBuild = sanitizeShipBuild(decoded, ships, guns, classSkillSlots, skillsByType);
	const title =
		hasValidBuild && initialBuild.name ? `${initialBuild.name} - Ship Builder` : 'Ship Builder';

	let og: {
		title: string;
		description: string;
		themeColor: string;
		imagePath: string;
	} | null = null;

	if (hasValidBuild) {
		const matchedShip = ships.find((s) => s.id === initialBuild.shipId) ?? null;
		const gunsById = new Map(guns.map((g) => [g.id, g]));
		const equippedGunNames = matchedShip
			? matchedShip.gunSlots
					.map((_, idx) => {
						const gunId = initialBuild.guns[idx] ?? null;
						return gunId !== null ? (gunsById.get(gunId)?.nameEn ?? null) : null;
					})
					.filter((name): name is string => name !== null)
			: [];
		const gunnerCount = initialBuild.crew.filter((c) => c.role === 'Gunner').length;
		const engineerCount = initialBuild.crew.filter((c) => c.role === 'Engineer').length;
		const crewParts: string[] = [];
		if (gunnerCount > 0) crewParts.push(`${gunnerCount} Gunner`);
		if (engineerCount > 0) crewParts.push(`${engineerCount} Engineer`);

		const ogDescParts: string[] = [];
		if (initialBuild.description.trim()) {
			ogDescParts.push(initialBuild.description.trim());
		}
		ogDescParts.push(
			equippedGunNames.length > 0 ? `Guns: ${equippedGunNames.join(', ')}` : 'No guns equipped',
		);
		if (crewParts.length > 0) {
			ogDescParts.push(`Crew: ${crewParts.join(', ')}`);
		}

		const ogParams = new URLSearchParams();
		if (initialBuild.shipId > 0) {
			ogParams.set('b', encodeShipBuild(initialBuild));
		}
		if (serverConfig.isHistoric && selectedVersionId !== null) {
			ogParams.set('v', String(selectedVersionId));
		}

		og = {
			title: matchedShip
				? initialBuild.name.trim()
					? `${initialBuild.name.trim()} (${matchedShip.nameEn})`
					: `${matchedShip.nameEn} Build`
				: 'Ship Builder',
			description: ogDescParts.join(' • '),
			themeColor: initialBuild.mode === 'pve' ? '#2F617F' : '#743535',
			imagePath:
				ogParams.size > 0
					? `/api/ship-builder/og.png?${ogParams.toString()}`
					: '/api/ship-builder/og.png',
		};
	}

	return {
		title,
		breadcrumbs: [{ name: 'Ship Builder', href: url.pathname }],
		serverConfig,
		ships,
		guns,
		classSkillSlots,
		skillsByType,
		initialBuild,
		og,
	};
}) satisfies PageServerLoad;
