import type { PageServerLoad } from './$types';
import {
	getEntityChangeTypesForVersion,
	getSkillConfigsRawForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '#lib/server/server-config.ts';

export const load = (async ({ url, setHeaders }) => {
	const title = 'Equipment';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	const [skills, changes] = serverConfig.selectedVersion
		? await Promise.all([
				getSkillConfigsRawForVersion(serverConfig.selectedVersion.id),
				serverConfig.isInitialVersion
					? Promise.resolve([])
					: getEntityChangeTypesForVersion('SkillConfig', serverConfig.selectedVersion.id),
			])
		: [[], []];

	const changesById = new Map<string, 'added' | 'modified'>();
	for (const change of changes) {
		if (change.changeType !== 'removed') {
			changesById.set(change.entityKey, change.changeType);
		}
	}

	const equipment = skills
		.filter((item) => !item.Name.startsWith('ai') && !item.Name.startsWith('coop'))
		.map((item) => {
			const effects = (item.Effects ?? [])
				.filter((eff) => Number(eff.UnlockLevel) === 0)
				.map((eff) => ({
					type: eff.Type,
					duration: Number(eff.Duration),
					strength: Number(eff.Strength),
				}))
				.sort((a, b) => a.type.localeCompare(b.type));

			const specialAbility =
				item.SpecialAbility != null
					? {
							duration: Number(item.SpecialAbility.Duration),
							cooldownTime: Number(item.SpecialAbility.CooldownTime),
							shipwideDisplay: Boolean(item.SpecialAbility.ShipwideDisplay),
							params: Object.entries(item.SpecialAbility.Params ?? {}).map(([key, value]) => ({
								key,
								value: value === null || value === undefined ? '' : String(value),
							})),
						}
					: null;

			return {
				nameTextEn: item.NameText?.En || '',
				descriptionTextEn: item.DescriptionText?.En || 'No description.',
				id: Number(item.ActivationId),
				type: item.Type,
				changeType: changesById.get(String(item.ActivationId)) ?? null,
				effects,
				specialAbility,
			};
		});

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		equipment,
		serverConfig,
	};
}) satisfies PageServerLoad;
