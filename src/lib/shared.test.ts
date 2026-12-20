import { describe, expect, it } from 'vitest';
import {
	diamondSymbol,
	formatDate,
	formatLevel,
	formatLevels,
	hidePcFromPlayerName,
	parsePlayerName,
} from './shared.ts';

describe('formatLevel', () => {
	it('returns raw level for 1-45', () => {
		expect(formatLevel(1)).toBe(1);
		expect(formatLevel(45)).toBe(45);
	});

	it('formats single prestige levels (46-90)', () => {
		expect(formatLevel(46)).toBe(`${diamondSymbol}1`);
		expect(formatLevel(90)).toBe(`${diamondSymbol}45`);
	});

	it('formats double prestige levels (91+)', () => {
		expect(formatLevel(91)).toBe(`${diamondSymbol}${diamondSymbol}1`);
		expect(formatLevel(100)).toBe(`${diamondSymbol}${diamondSymbol}10`);
	});
});

describe('formatLevels', () => {
	it('formats Pilot, Gunner, Engineer levels', () => {
		expect(formatLevels({ Pilot: 12, Gunner: 50, Engineer: 95 })).toBe(
			`P12 G${diamondSymbol}5 E${diamondSymbol}${diamondSymbol}5`,
		);
	});
});

describe('parsePlayerName and hidePcFromPlayerName', () => {
	it('splits platform suffix in brackets', () => {
		expect(parsePlayerName('SkyCaptain [PC]')).toEqual({
			displayName: 'SkyCaptain',
			platform: 'PC',
		});
		expect(parsePlayerName('AirPirate [PS4]')).toEqual({
			displayName: 'AirPirate',
			platform: 'PS4',
		});
	});

	it('returns null platform when no suffix exists', () => {
		expect(parsePlayerName('LonePilot')).toEqual({
			displayName: 'LonePilot',
			platform: null,
		});
	});

	it('strips trailing platform tag', () => {
		expect(hidePcFromPlayerName('SkyCaptain [PC]')).toBe('SkyCaptain');
		expect(hidePcFromPlayerName('LonePilot')).toBe('LonePilot');
	});
});

describe('formatDate', () => {
	it('formats date-only and date-time strings', () => {
		const sample = new Date(2026, 10, 5, 14, 30);
		expect(formatDate(sample, true)).toBe('2026-11-05');
		expect(formatDate(sample, false)).toBe('2026-11-05 14:30');
	});
});
