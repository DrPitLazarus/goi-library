import { describe, expect, it } from 'vitest';
import {
	buildWorldEventProgressHistory,
	type WorldEventProgressHistoryEntry,
} from './world-event-progress.ts';

describe('buildWorldEventProgressHistory', () => {
	const existingHistory: WorldEventProgressHistoryEntry[] = [
		{
			date: '2026-12-01T10:00:00.000Z',
			submitterId: 1,
			progress: [{ FactionIds: [1], Current: 10, Goal: 100 }],
		},
		{
			date: '2026-12-01T12:00:00.000Z',
			submitterId: 2,
			progress: [{ FactionIds: [1], Current: 25, Goal: 100 }],
		},
	];

	it('returns an empty array for a new event', () => {
		const result = buildWorldEventProgressHistory({
			incomingProgress: [{ FactionIds: [1], Current: 10, Goal: 100 }],
			incomingCompleteTime: null,
			previousEvent: undefined,
			submitterId: 42,
		});

		expect(result).toEqual([]);
	});

	it('prepends previous progress and sorts existing history newest-first for an active event with changed progress', () => {
		const previousUpdatedAt = new Date('2026-12-01T14:00:00.000Z');
		const previousProgress = [{ FactionIds: [1], Current: 50, Goal: 100 }];

		const result = buildWorldEventProgressHistory({
			incomingProgress: [{ FactionIds: [1], Current: 75, Goal: 100 }],
			incomingCompleteTime: null,
			previousEvent: {
				progress: previousProgress,
				progressHistory: existingHistory,
				completeTime: null,
				updatedAt: previousUpdatedAt,
			},
			submitterId: 99,
		});

		expect(result).toEqual([
			{
				date: previousUpdatedAt.toISOString(),
				submitterId: 99,
				progress: previousProgress,
			},
			existingHistory[1],
			existingHistory[0],
		]);
	});

	it('does not add a new entry when an active event has unchanged progress', () => {
		const sameProgress = [{ FactionIds: [1], Current: 50, Goal: 100 }];

		const result = buildWorldEventProgressHistory({
			incomingProgress: [{ FactionIds: [1], Current: 50, Goal: 100 }],
			incomingCompleteTime: null,
			previousEvent: {
				progress: sameProgress,
				progressHistory: existingHistory,
				completeTime: null,
				updatedAt: new Date('2026-12-01T14:00:00.000Z'),
			},
			submitterId: 99,
		});

		expect(result).toEqual([existingHistory[1], existingHistory[0]]);
	});

	it('does not add a new entry when an event completes on this submission', () => {
		const result = buildWorldEventProgressHistory({
			incomingProgress: [{ FactionIds: [1], Current: 100, Goal: 100 }],
			incomingCompleteTime: new Date('2026-12-01T15:00:00.000Z'),
			previousEvent: {
				progress: [{ FactionIds: [1], Current: 80, Goal: 100 }],
				progressHistory: existingHistory,
				completeTime: null,
				updatedAt: new Date('2026-12-01T14:30:00.000Z'),
			},
			submitterId: 99,
		});

		expect(result).toEqual([existingHistory[1], existingHistory[0]]);
	});

	it('does not add a new entry when the event was already completed and incoming completeTime is set', () => {
		const result = buildWorldEventProgressHistory({
			incomingProgress: [{ FactionIds: [1], Current: 110, Goal: 100 }],
			incomingCompleteTime: new Date('2026-12-01T15:00:00.000Z'),
			previousEvent: {
				progress: [{ FactionIds: [1], Current: 100, Goal: 100 }],
				progressHistory: existingHistory,
				completeTime: new Date('2026-12-01T15:00:00.000Z'),
				updatedAt: new Date('2026-12-01T16:00:00.000Z'),
			},
			submitterId: 99,
		});

		expect(result).toEqual([existingHistory[1], existingHistory[0]]);
	});

	it('does not add a new entry when the event was already completed and incoming completeTime is null', () => {
		const result = buildWorldEventProgressHistory({
			incomingProgress: [{ FactionIds: [1], Current: 110, Goal: 100 }],
			incomingCompleteTime: null,
			previousEvent: {
				progress: [{ FactionIds: [1], Current: 100, Goal: 100 }],
				progressHistory: existingHistory,
				completeTime: new Date('2026-12-01T15:00:00.000Z'),
				updatedAt: new Date('2026-12-01T16:00:00.000Z'),
			},
			submitterId: 99,
		});

		expect(result).toEqual([existingHistory[1], existingHistory[0]]);
	});
});
