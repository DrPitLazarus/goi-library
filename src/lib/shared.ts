import { format, formatDistanceToNowStrict } from 'date-fns';
import humanizeDuration from 'humanize-duration';

export const appName = 'Guns of Icarus Library';

export const clanRoles = ['Leader', 'Officer', 'Member'];

export const diamondSymbol = '✦';

export const factionNames = [
	'Neutral',
	'Fjord Baronies',
	'Anglean Republic',
	'Order of Chaladon',
	'Mercantile Guild',
	'Arashi League',
	'Yesha Empire',
];

export const timeAgo = (pastDate: Date) => {
	return formatDistanceToNowStrict(pastDate, { addSuffix: true, roundingMethod: 'floor' });
};

export const formatDate = (date: Date, dateOnly: boolean = false) => {
	const formatString = dateOnly ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm';
	return format(date, formatString);
};

export const formatDuration = (rawSeconds: number) => {
	return humanizeDuration(rawSeconds * 1000, { units: ['d', 'h', 'm'], round: true });
};

export const formatLevel = (totalLevel: number) => {
	if (totalLevel > 90) {
		return `${diamondSymbol.repeat(2)}${totalLevel - 90}`;
	}
	if (totalLevel > 45) {
		return `${diamondSymbol}${totalLevel - 45}`;
	}
	return totalLevel;
};

export const formatLevels = (ranks: any) => {
	return `P${formatLevel(ranks.Pilot)} G${formatLevel(ranks.Gunner)} E${formatLevel(ranks.Engineer)}`;
};

export const parsePlayerName = (
	rawName: string,
): { displayName: string; platform: string | null } => {
	const match = /\s+\[([^\]]+)\]$/.exec(rawName);
	if (!match || match.index === undefined) {
		return { displayName: rawName, platform: null };
	}
	return {
		displayName: rawName.slice(0, match.index),
		platform: match[1],
	};
};

export const hidePcFromPlayerName = (playerName: string) => {
	return parsePlayerName(playerName).displayName;
};
