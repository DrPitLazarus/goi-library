import { describe, expect, it } from 'vitest';
import {
	computeOriginalTimingBounds,
	computeWorldEventTiming,
	describeWorldEventItemLog,
	getTotalStartReductionMinutes,
	getWorldEventDurationMultiplier,
	getWorldEventRewardMultiplier,
	mergeWorldEventLogs,
	normalizeWorldItemType,
} from './world-event-timing.ts';

describe('world-event-timing multipliers', () => {
	it('matches the game sigmoid formula for duration multiplier', () => {
		expect(getWorldEventDurationMultiplier(0)).toBe(1);
		expect(getWorldEventDurationMultiplier(120)).toBeCloseTo(0.5 + 1 / (1 + Math.exp(-1)), 6);
		expect(getWorldEventDurationMultiplier(-120)).toBeCloseTo(0.5 + 1 / (1 + Math.exp(1)), 6);
		expect(getWorldEventDurationMultiplier(10_000)).toBeCloseTo(1.5, 4);
		expect(getWorldEventDurationMultiplier(-10_000)).toBeCloseTo(0.5, 4);
	});

	it('matches the game sigmoid formula for reward multiplier', () => {
		expect(getWorldEventRewardMultiplier(0)).toBe(1);
		expect(getWorldEventRewardMultiplier(120)).toBeCloseTo(
			1 + 0.31 * (1 / (1 + Math.exp(-1)) - 0.5),
			6,
		);
		expect(getWorldEventRewardMultiplier(-120)).toBeCloseTo(
			1 + 0.31 * (1 / (1 + Math.exp(1)) - 0.5),
			6,
		);
	});

	it('normalizes WorldItem.ItemType string and numeric values', () => {
		expect(normalizeWorldItemType('ReduceEventActivateTime')).toBe('ReduceEventActivateTime');
		expect(normalizeWorldItemType('addeventduration')).toBe('AddEventDuration');
		expect(normalizeWorldItemType(3)).toBe('ReduceEventActivateTime');
		expect(normalizeWorldItemType(4)).toBe('AddEventDuration');
		expect(normalizeWorldItemType(5)).toBe('AddEventReward');
		expect(normalizeWorldItemType(99)).toBeNull();
	});
});

describe('mergeWorldEventLogs and computeOriginalTimingBounds', () => {
	it('deduplicates logs across uploads, enriches metadata, and sorts newest first', () => {
		const merged = mergeWorldEventLogs(
			[
				{
					userName: 'Alice',
					itemId: 10,
					time: '2026-12-20T11:00:00.000Z',
					itemName: 'Rush Order',
					itemType: 'ReduceEventActivateTime',
					itemAmount: 60,
				},
				{
					userName: 'Bob',
					itemId: 11,
					time: '2026-12-20T12:00:00.000Z',
					itemName: 'Extend Time',
					itemType: 'AddEventDuration',
					itemAmount: 30,
				},
			],
			[
				{
					userName: 'Alice',
					itemId: 10,
					time: '2026-12-20T11:00:00.000Z',
				},
			],
		);

		expect(merged).toHaveLength(2);
		expect(merged[0].userName).toBe('Bob');
		expect(merged[1].itemType).toBe('ReduceEventActivateTime');
		expect(getTotalStartReductionMinutes(merged)).toBe(60);
	});

	it('infers originalStartTime and originalEndTime from ReduceEventActivateTime logs', () => {
		const startTime = new Date('2026-12-20T10:00:00.000Z');
		const originalDurationSeconds = 2 * 86_400; // 2 days
		const logs = [
			{
				userName: 'Alice',
				itemId: 10,
				time: '2026-12-20T09:00:00.000Z',
				itemType: 'ReduceEventActivateTime' as const,
				itemAmount: 120, // 2h earlier
			},
		];

		const bounds = computeOriginalTimingBounds({
			startTime,
			originalDurationSeconds,
			mergedLogs: logs,
		});

		expect(bounds.originalStartTime.toISOString()).toBe('2026-12-20T12:00:00.000Z');
		expect(bounds.originalEndTime?.toISOString()).toBe('2026-12-22T12:00:00.000Z');
	});

	it('preserves a larger previously observed start shift when logs are truncated', () => {
		const startTime = new Date('2026-12-20T10:00:00.000Z');
		const bounds = computeOriginalTimingBounds({
			startTime,
			originalDurationSeconds: 86_400,
			mergedLogs: [
				{
					userName: 'Bob',
					itemId: 10,
					time: '2026-12-20T09:30:00.000Z',
					itemType: 'ReduceEventActivateTime',
					itemAmount: 30,
				},
			],
			previousOriginalStartTime: new Date('2026-12-20T14:00:00.000Z'),
		});

		expect(bounds.originalStartTime.toISOString()).toBe('2026-12-20T14:00:00.000Z');
		expect(bounds.originalEndTime?.toISOString()).toBe('2026-12-21T14:00:00.000Z');
	});
});

describe('computeWorldEventTiming', () => {
	it('reports early start and extended duration accurately when endTime matches modifier', () => {
		const startTime = new Date('2026-12-20T10:00:00.000Z');
		const originalDurationSeconds = 2 * 86_400; // 172800s
		const adjustedDurationSeconds = Math.round(
			originalDurationSeconds * getWorldEventDurationMultiplier(120),
		);
		const endTime = new Date(startTime.getTime() + adjustedDurationSeconds * 1000);

		const timing = computeWorldEventTiming({
			startTime,
			endTime,
			originalStartTime: new Date('2026-12-20T12:00:00.000Z'),
			originalEndTime: new Date('2026-12-22T12:00:00.000Z'),
			originalDurationSeconds,
			durationModifier: 120,
			rewardModifier: 60,
			rewardMultiplier: 1.04,
		});

		expect(timing.hasStartAdjustment).toBe(true);
		expect(timing.startShiftSeconds).toBe(-7200);
		expect(timing.hasDurationAdjustment).toBe(true);
		expect(timing.durationDeltaSeconds).toBe(adjustedDurationSeconds - originalDurationSeconds);
		expect(timing.endShiftSeconds).toBe(adjustedDurationSeconds - originalDurationSeconds - 7200);
		expect(timing.hasRewardAdjustment).toBe(true);
		expect(timing.endTimeDerivedFromModifier).toBe(false);
		expect(timing.isEndTimeConfident).toBe(true);
	});

	it('marks endTime unconfident when stored end_time disagrees with durationModifier', () => {
		// Mirrors event 869 where stored end_time reflects an older modifier value.
		const timing = computeWorldEventTiming({
			startTime: new Date('2026-12-15T00:00:49.000Z'),
			endTime: new Date('2026-12-19T00:13:42.214Z'),
			originalDurationSeconds: 259_140,
			durationModifier: 128,
			rewardMultiplier: 1,
		});

		expect(timing.endTimeDerivedFromModifier).toBe(false);
		expect(timing.isEndTimeConfident).toBe(false);
		expect(timing.hasDurationAdjustment).toBe(true);
	});

	it('derives adjusted end time and marks unconfident when stored end_time is stale against durationModifier', () => {
		const startTime = new Date('2026-12-20T12:00:00.000Z');
		const originalDurationSeconds = 2 * 86_400; // 172800s
		const staleEndTime = new Date(startTime.getTime() + originalDurationSeconds * 1000);

		const timing = computeWorldEventTiming({
			startTime,
			endTime: staleEndTime,
			originalDurationSeconds,
			durationModifier: 120, // ~1.231x
			rewardMultiplier: 1,
		});

		expect(timing.endTimeDerivedFromModifier).toBe(true);
		expect(timing.isEndTimeConfident).toBe(false);
		expect(timing.hasDurationAdjustment).toBe(true);
		expect(timing.actualDurationSeconds).toBeGreaterThan(originalDurationSeconds);
		expect(timing.durationDeltaSeconds).toBeGreaterThan(0);
		expect(timing.endTime.getTime()).toBeGreaterThan(staleEndTime.getTime());
	});

	it('reports delayed start when startTime moved later than originalStartTime', () => {
		const timing = computeWorldEventTiming({
			startTime: new Date('2026-12-20T14:00:00.000Z'),
			endTime: new Date('2026-12-22T14:00:00.000Z'),
			originalStartTime: new Date('2026-12-20T12:00:00.000Z'),
			originalDurationSeconds: 2 * 86_400,
			durationModifier: 0,
			rewardMultiplier: 1,
		});

		expect(timing.hasStartAdjustment).toBe(true);
		expect(timing.startShiftSeconds).toBe(7200);
		expect(timing.hasDurationAdjustment).toBe(false);
		expect(timing.endShiftSeconds).toBe(7200);
	});

	it('formats coin item log entries cleanly', () => {
		expect(
			describeWorldEventItemLog({
				itemId: 1,
				itemName: 'Rush',
				itemType: 'ReduceEventActivateTime',
				itemAmount: 60,
			}),
		).toBe('Rush (start 60m earlier)');
		expect(
			describeWorldEventItemLog({
				itemId: 2,
				itemName: 'Delay',
				itemType: 'ReduceEventActivateTime',
				itemAmount: -30,
			}),
		).toBe('Delay (delay start 30m)');
		expect(
			describeWorldEventItemLog({
				itemId: 3,
				itemName: 'Extend',
				itemType: 'AddEventDuration',
				itemAmount: 25,
			}),
		).toBe('Extend (extend +25)');
	});
});
