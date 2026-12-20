import type { PageServerLoad } from './$types';
import {
	getDamageCalculatorDataForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '#lib/server/server-config.ts';

function parsePositiveInt(raw: string | null): number | null {
	if (!raw || !/^[1-9]\d*$/.test(raw)) return null;
	return Number(raw);
}

export const load = (async ({ url, setHeaders }) => {
	const title = 'Damage Calculator';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	const selectedVersionId = serverConfig.selectedVersion?.id ?? null;
	const isLatestVersion =
		selectedVersionId !== null && selectedVersionId === serverConfig.latestVersion?.id;

	const { guns, ammoTypes } = selectedVersionId
		? await getDamageCalculatorDataForVersion(selectedVersionId, isLatestVersion)
		: { guns: [], ammoTypes: [] };

	const rawScope = url.searchParams.get('scope');
	const parsedGunId = parsePositiveInt(url.searchParams.get('gun'));
	const matchedGun = parsedGunId !== null ? guns.find((g) => g.id === parsedGunId) : undefined;

	const initialScope: 'player' | 'all' =
		rawScope === 'all' || (rawScope !== 'player' && matchedGun && !matchedGun.isPlayerGun)
			? 'all'
			: 'player';

	const defaultGun = guns.find((g) => g.isPlayerGun) ?? guns[0] ?? null;
	const initialGunId = matchedGun?.id ?? defaultGun?.id ?? null;

	const parsedAmmoId = parsePositiveInt(url.searchParams.get('ammo'));
	const matchedAmmo =
		parsedAmmoId !== null ? ammoTypes.find((a) => a.activationId === parsedAmmoId) : undefined;
	const initialAmmoId = matchedAmmo?.activationId ?? null;
	const initialBuff = url.searchParams.get('buff') === '1';

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		guns,
		ammoTypes,
		initialGunId,
		initialAmmoId,
		initialScope,
		initialBuff,
		serverConfig,
	};
}) satisfies PageServerLoad;
