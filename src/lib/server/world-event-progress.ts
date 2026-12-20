import isEqual from 'lodash/isEqual';

export interface WorldEventProgressHistoryEntry {
	date: string;
	submitterId: number;
	progress: any[];
}

export interface BuildWorldEventProgressHistoryParams {
	incomingProgress: any[];
	incomingCompleteTime: Date | null;
	previousEvent?: {
		progress: any[];
		progressHistory: WorldEventProgressHistoryEntry[];
		completeTime: Date | null;
		updatedAt?: Date | null;
	};
	submitterId: number;
}

export function buildWorldEventProgressHistory({
	incomingProgress,
	incomingCompleteTime,
	previousEvent,
	submitterId,
}: BuildWorldEventProgressHistoryParams): WorldEventProgressHistoryEntry[] {
	if (!previousEvent) {
		return [];
	}

	const progressHistory: WorldEventProgressHistoryEntry[] = [];
	const isCompleted = incomingCompleteTime !== null || previousEvent.completeTime !== null;

	if (!isCompleted && incomingProgress && !isEqual(incomingProgress, previousEvent.progress)) {
		progressHistory.push({
			date: previousEvent.updatedAt?.toISOString() ?? new Date().toISOString(),
			submitterId,
			progress: previousEvent.progress ?? [],
		});
	}

	progressHistory.push(
		...previousEvent.progressHistory.toSorted(
			(a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
		),
	);

	return progressHistory;
}
