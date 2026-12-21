export const FACTION_LEADER_RESET_UTC_DAY = 2; // Tuesday
export const FACTION_LEADER_RESET_UTC_HOUR = 9;
export const FACTION_LEADER_RESET_UTC_MINUTE = 20;

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

/**
 * Returns the start of the current weekly faction leader reset window
 * (most recent Tuesday at 09:20:00.000 UTC at or before `now`).
 */
export function getFactionLeaderResetStart(now: Date = new Date()): Date {
	const daysSinceTuesday = (now.getUTCDay() - FACTION_LEADER_RESET_UTC_DAY + 7) % 7;
	let resetMs = Date.UTC(
		now.getUTCFullYear(),
		now.getUTCMonth(),
		now.getUTCDate() - daysSinceTuesday,
		FACTION_LEADER_RESET_UTC_HOUR,
		FACTION_LEADER_RESET_UTC_MINUTE,
		0,
		0,
	);
	if (now.getTime() < resetMs) {
		resetMs -= MS_PER_WEEK;
	}
	return new Date(resetMs);
}

/**
 * Returns true if the most recent faction leader submission timestamp falls
 * within the current weekly reset window.
 */
export function hasRecordedCurrentWeek(
	lastCreatedAt: Date | null | undefined,
	now: Date = new Date(),
): boolean {
	if (!lastCreatedAt) return false;
	return lastCreatedAt.getTime() >= getFactionLeaderResetStart(now).getTime();
}
