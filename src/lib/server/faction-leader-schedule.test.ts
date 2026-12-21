import { describe, expect, it } from 'vitest';
import { getFactionLeaderResetStart, hasRecordedCurrentWeek } from './faction-leader-schedule.ts';

describe('getFactionLeaderResetStart', () => {
	it('returns the same Tuesday reset right after reset time', () => {
		const afterReset = new Date('2026-12-15T09:21:56Z');
		expect(getFactionLeaderResetStart(afterReset).toISOString()).toBe('2026-12-15T09:20:00.000Z');
	});

	it('returns the previous Tuesday reset just before reset time', () => {
		const beforeReset = new Date('2026-12-15T09:19:59Z');
		expect(getFactionLeaderResetStart(beforeReset).toISOString()).toBe('2026-12-08T09:20:00.000Z');
	});

	it('returns Tuesday reset for mid-week Saturday and Monday night', () => {
		const saturday = new Date('2026-12-19T21:20:00Z');
		const mondayNight = new Date('2026-12-21T23:59:59Z');
		expect(getFactionLeaderResetStart(saturday).toISOString()).toBe('2026-12-15T09:20:00.000Z');
		expect(getFactionLeaderResetStart(mondayNight).toISOString()).toBe('2026-12-15T09:20:00.000Z');
	});

	it('advances to the next Tuesday after the next reset', () => {
		const nextTuesday = new Date('2026-12-22T09:22:00Z');
		expect(getFactionLeaderResetStart(nextTuesday).toISOString()).toBe('2026-12-22T09:20:00.000Z');
	});

	it('handles year boundaries correctly', () => {
		const newYearsDay = new Date('2027-01-01T00:00:00Z');
		expect(getFactionLeaderResetStart(newYearsDay).toISOString()).toBe('2026-12-29T09:20:00.000Z');
	});
});

describe('hasRecordedCurrentWeek', () => {
	it('returns false when there is no previous submission', () => {
		expect(hasRecordedCurrentWeek(null, new Date('2026-12-15T09:25:00Z'))).toBe(false);
		expect(hasRecordedCurrentWeek(undefined, new Date('2026-12-15T09:25:00Z'))).toBe(false);
	});

	it('blocks mid-week opt-out submissions when the week is already recorded', () => {
		const tuesdaySubmission = new Date('2026-12-15T09:22:10Z');
		const thursdayOptOut = new Date('2026-12-17T18:00:00Z');
		expect(hasRecordedCurrentWeek(tuesdaySubmission, thursdayOptOut)).toBe(true);
	});

	it('allows recording after the next weekly Tuesday reset', () => {
		const tuesdaySubmission = new Date('2026-12-15T09:22:10Z');
		const nextTuesdayAfterReset = new Date('2026-12-22T09:22:00Z');
		expect(hasRecordedCurrentWeek(tuesdaySubmission, nextTuesdayAfterReset)).toBe(false);
	});

	it('still blocks just before the next weekly reset', () => {
		const tuesdaySubmission = new Date('2026-12-15T09:22:10Z');
		const nextTuesdayBeforeReset = new Date('2026-12-22T09:19:59Z');
		expect(hasRecordedCurrentWeek(tuesdaySubmission, nextTuesdayBeforeReset)).toBe(true);
	});
});
