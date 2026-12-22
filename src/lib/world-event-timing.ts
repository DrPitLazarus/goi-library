export type WorldItemType =
	| 'UserEffortBuff'
	| 'AddLocationEffort'
	| 'SoakLocationEffort'
	| 'ReduceEventActivateTime'
	| 'AddEventDuration'
	| 'AddEventReward';

const WORLD_ITEM_TYPES: readonly WorldItemType[] = [
	'UserEffortBuff',
	'AddLocationEffort',
	'SoakLocationEffort',
	'ReduceEventActivateTime',
	'AddEventDuration',
	'AddEventReward',
];

/** Matches `Muse.Goi2.Entity.WorldEvent.DurationSigmoidScale` in Goi2.Entity.dll. */
const DURATION_SIGMOID_SCALE = 120;
/** Matches `Muse.Goi2.Entity.WorldEvent.RewardSigmoidScale` in Goi2.Entity.dll. */
const REWARD_SIGMOID_SCALE = 120;
/** Matches `Muse.Goi2.Entity.WorldEvent.RewardAffectScale` in Goi2.Entity.dll. */
const REWARD_AFFECT_SCALE = 0.31;

export interface WorldEventItemLog {
	userName: string;
	itemId: number;
	time: string;
	itemName?: string;
	itemType?: WorldItemType | string;
	itemAmount?: number;
}

export function normalizeWorldItemType(raw: unknown): WorldItemType | null {
	if (typeof raw === 'number' && Number.isInteger(raw)) {
		return WORLD_ITEM_TYPES[raw] ?? null;
	}
	if (typeof raw === 'string') {
		const trimmed = raw.trim();
		const matched = WORLD_ITEM_TYPES.find((t) => t.toLowerCase() === trimmed.toLowerCase());
		return matched ?? null;
	}
	return null;
}

/**
 * Matches `Muse.Goi2.Entity.WorldEvent.GetDurationMultiplier(int durationModifier)`.
 * Returns 1.0 when modifier is 0, approaching 1.5 for positive values and 0.5 for negative values.
 */
export function getWorldEventDurationMultiplier(durationModifier: number): number {
	if (!Number.isFinite(durationModifier) || durationModifier === 0) return 1;
	return 0.5 + 1 / (1 + Math.exp(-durationModifier / DURATION_SIGMOID_SCALE));
}

/**
 * Matches `Muse.Goi2.Entity.WorldEvent.GetRewardMultiplier(int rewardModifier)`.
 * Returns 1.0 when modifier is 0, bounded within [0.845, 1.155].
 */
export function getWorldEventRewardMultiplier(rewardModifier: number): number {
	if (!Number.isFinite(rewardModifier) || rewardModifier === 0) return 1;
	return (
		1 + REWARD_AFFECT_SCALE * (1 / (1 + Math.exp(-rewardModifier / REWARD_SIGMOID_SCALE)) - 0.5)
	);
}

/**
 * Sums `ReduceEventActivateTime` log amounts in minutes.
 * Positive values mean the start was moved earlier; negative values mean it was delayed.
 */
export function getTotalStartReductionMinutes(
	logs: Array<Pick<WorldEventItemLog, 'itemType' | 'itemAmount'>> | undefined | null,
): number {
	if (!logs || logs.length === 0) return 0;
	let total = 0;
	for (const log of logs) {
		if (log.itemType === 'ReduceEventActivateTime' && typeof log.itemAmount === 'number') {
			if (Number.isFinite(log.itemAmount)) {
				total += log.itemAmount;
			}
		}
	}
	return total;
}

export function mergeWorldEventLogs(
	incomingLogs: WorldEventItemLog[],
	previousLogs: WorldEventItemLog[] | undefined | null,
): WorldEventItemLog[] {
	const byKey = new Map<string, WorldEventItemLog>();

	const addLog = (entry: WorldEventItemLog) => {
		const timeMs = new Date(entry.time).getTime();
		const timeKey = Number.isNaN(timeMs) ? entry.time : String(Math.floor(timeMs / 1000));
		const key = `${timeKey}|${entry.userName}|${entry.itemId}`;
		const existing = byKey.get(key);
		if (!existing) {
			byKey.set(key, entry);
		} else {
			byKey.set(key, {
				...existing,
				itemName: entry.itemName ?? existing.itemName,
				itemType: entry.itemType ?? existing.itemType,
				itemAmount: entry.itemAmount ?? existing.itemAmount,
			});
		}
	};

	for (const log of previousLogs ?? []) addLog(log);
	for (const log of incomingLogs) addLog(log);

	return Array.from(byKey.values()).sort(
		(a, b) => new Date(b.time).getTime() - new Date(a.time).getTime(),
	);
}

export function computeOriginalTimingBounds(params: {
	startTime: Date;
	originalDurationSeconds: number;
	mergedLogs: WorldEventItemLog[];
	previousOriginalStartTime?: Date | null;
	previousOriginalEndTime?: Date | null;
}): { originalStartTime: Date; originalEndTime: Date | null } {
	const {
		startTime,
		originalDurationSeconds,
		mergedLogs,
		previousOriginalStartTime,
		previousOriginalEndTime,
	} = params;

	const startReductionMinutes = getTotalStartReductionMinutes(mergedLogs);
	const inferredFromLogs =
		startReductionMinutes !== 0
			? new Date(startTime.getTime() + startReductionMinutes * 60_000)
			: null;

	// If we have logged ReduceEventActivateTime items, compute the original unshifted start from them.
	// If we also previously captured an originalStartTime (before logs might have been truncated or
	// missing), keep the one that preserves the larger observed shift from current startTime.
	let originalStartTime: Date;
	if (inferredFromLogs && previousOriginalStartTime) {
		const loggedDelta = Math.abs(inferredFromLogs.getTime() - startTime.getTime());
		const prevDelta = Math.abs(previousOriginalStartTime.getTime() - startTime.getTime());
		originalStartTime = loggedDelta >= prevDelta ? inferredFromLogs : previousOriginalStartTime;
	} else {
		originalStartTime = inferredFromLogs ?? previousOriginalStartTime ?? startTime;
	}

	let originalEndTime: Date | null = null;
	if (originalDurationSeconds > 0) {
		originalEndTime = new Date(originalStartTime.getTime() + originalDurationSeconds * 1000);
	} else if (previousOriginalEndTime) {
		originalEndTime = previousOriginalEndTime;
	}

	return { originalStartTime, originalEndTime };
}

export interface WorldEventTimingSummary {
	startTime: Date;
	endTime: Date;
	originalStartTime: Date | null;
	originalEndTime: Date | null;
	/** Negative = started earlier than original; positive = delayed later than original. */
	startShiftSeconds: number;
	/** Effective end time minus original end time (negative = ends earlier; positive = ends later). */
	endShiftSeconds: number | null;
	actualDurationSeconds: number;
	originalDurationSeconds: number;
	durationMultiplier: number;
	expectedDurationSeconds: number | null;
	durationDeltaSeconds: number | null;
	/** True if DB endTime looked stale (matched originalDuration while durationModifier != 0). */
	endTimeDerivedFromModifier: boolean;
	/** True when raw endTime agrees with originalDuration * durationMultiplier (within tolerance). */
	isEndTimeConfident: boolean;
	rewardMultiplier: number;
	hasStartAdjustment: boolean;
	hasDurationAdjustment: boolean;
	hasRewardAdjustment: boolean;
}

const SHIFT_THRESHOLD_SECONDS = 60;
const END_TIME_CONFIDENCE_TOLERANCE_SECONDS = 120;

export function computeWorldEventTiming(event: {
	startTime: Date;
	endTime: Date;
	originalStartTime?: Date | null;
	originalEndTime?: Date | null;
	originalDurationSeconds: number;
	durationModifier: number;
	rewardModifier?: number;
	rewardMultiplier: number;
	logs?: Array<Pick<WorldEventItemLog, 'itemType' | 'itemAmount'>>;
}): WorldEventTimingSummary {
	const startTime = event.startTime;
	const rawEndTime = event.endTime;
	const originalDurationSeconds =
		event.originalDurationSeconds > 0 ? event.originalDurationSeconds : 0;
	const durationMultiplier = getWorldEventDurationMultiplier(event.durationModifier);
	const expectedDurationSeconds =
		originalDurationSeconds > 0 ? Math.round(originalDurationSeconds * durationMultiplier) : null;

	const rawDurationSeconds = Math.max(
		0,
		Math.round((rawEndTime.getTime() - startTime.getTime()) / 1000),
	);

	// Guard against stale end_time values written before onConflictDoUpdate started updating end_time.
	const endTimeDerivedFromModifier =
		event.durationModifier !== 0 &&
		originalDurationSeconds > 0 &&
		expectedDurationSeconds !== null &&
		Math.abs(rawDurationSeconds - originalDurationSeconds) < SHIFT_THRESHOLD_SECONDS &&
		Math.abs(expectedDurationSeconds - originalDurationSeconds) >= SHIFT_THRESHOLD_SECONDS;

	const actualDurationSeconds =
		endTimeDerivedFromModifier && expectedDurationSeconds !== null
			? expectedDurationSeconds
			: rawDurationSeconds;

	const endTime = endTimeDerivedFromModifier
		? new Date(startTime.getTime() + actualDurationSeconds * 1000)
		: rawEndTime;

	// Resolve originalStartTime from stored column, falling back to ReduceEventActivateTime logs.
	const loggedReductionMinutes = getTotalStartReductionMinutes(event.logs);
	const originalStartTime =
		event.originalStartTime ??
		(loggedReductionMinutes !== 0
			? new Date(startTime.getTime() + loggedReductionMinutes * 60_000)
			: null);

	const originalEndTime =
		event.originalEndTime ??
		(originalStartTime && originalDurationSeconds > 0
			? new Date(originalStartTime.getTime() + originalDurationSeconds * 1000)
			: null);

	let startShiftSeconds = 0;
	if (originalStartTime) {
		startShiftSeconds = Math.round((startTime.getTime() - originalStartTime.getTime()) / 1000);
	} else if (loggedReductionMinutes !== 0) {
		startShiftSeconds = -Math.round(loggedReductionMinutes * 60);
	}

	const durationDeltaSeconds =
		originalDurationSeconds > 0 ? actualDurationSeconds - originalDurationSeconds : null;

	const endShiftSeconds = originalEndTime
		? Math.round((endTime.getTime() - originalEndTime.getTime()) / 1000)
		: null;

	const rewardMultiplier =
		event.rewardMultiplier && event.rewardMultiplier > 0
			? event.rewardMultiplier
			: getWorldEventRewardMultiplier(event.rewardModifier ?? 0);

	const isEndTimeConfident =
		!endTimeDerivedFromModifier &&
		(expectedDurationSeconds === null ||
			Math.abs(rawDurationSeconds - expectedDurationSeconds) <=
				END_TIME_CONFIDENCE_TOLERANCE_SECONDS);

	return {
		startTime,
		endTime,
		originalStartTime,
		originalEndTime,
		startShiftSeconds,
		endShiftSeconds,
		actualDurationSeconds,
		originalDurationSeconds,
		durationMultiplier,
		expectedDurationSeconds,
		durationDeltaSeconds,
		endTimeDerivedFromModifier,
		isEndTimeConfident,
		rewardMultiplier,
		hasStartAdjustment: Math.abs(startShiftSeconds) >= SHIFT_THRESHOLD_SECONDS,
		hasDurationAdjustment:
			event.durationModifier !== 0 ||
			(durationDeltaSeconds !== null && Math.abs(durationDeltaSeconds) >= SHIFT_THRESHOLD_SECONDS),
		hasRewardAdjustment:
			(event.rewardModifier ?? 0) !== 0 || Math.abs(rewardMultiplier - 1) >= 0.005,
	};
}

export function describeWorldEventItemLog(
	log: Pick<WorldEventItemLog, 'itemId' | 'itemName' | 'itemType' | 'itemAmount'>,
): string {
	const name = log.itemName || `Item #${log.itemId}`;
	if (log.itemType === 'ReduceEventActivateTime' && typeof log.itemAmount === 'number') {
		if (log.itemAmount > 0) return `${name} (start ${log.itemAmount}m earlier)`;
		if (log.itemAmount < 0) return `${name} (delay start ${Math.abs(log.itemAmount)}m)`;
	}
	if (log.itemType === 'AddEventDuration' && typeof log.itemAmount === 'number') {
		if (log.itemAmount > 0) return `${name} (extend +${log.itemAmount})`;
		if (log.itemAmount < 0) return `${name} (shorten ${log.itemAmount})`;
	}
	if (log.itemType === 'AddEventReward' && typeof log.itemAmount === 'number') {
		if (log.itemAmount > 0) return `${name} (reward +${log.itemAmount})`;
		if (log.itemAmount < 0) return `${name} (reward ${log.itemAmount})`;
	}
	return name;
}
