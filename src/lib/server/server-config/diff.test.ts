import { describe, expect, it } from 'vitest';
import { computeFieldDiffs } from './diff.ts';

describe('computeFieldDiffs', () => {
	it('returns an empty array for identical objects', () => {
		const obj = { a: 1, b: { c: [1, 2, 3] } };
		expect(computeFieldDiffs(obj, { b: { c: [1, 2, 3] }, a: 1 })).toEqual([]);
	});

	it('reports added, modified, and removed fields', () => {
		const oldObj = { keep: true, change: 10, gone: 'old' };
		const newObj = { keep: true, change: 20, added: 'new' };

		expect(computeFieldDiffs(oldObj, newObj)).toEqual([
			{ path: 'added', oldValue: undefined, newValue: 'new' },
			{ path: 'change', oldValue: 10, newValue: 20 },
			{ path: 'gone', oldValue: 'old', newValue: undefined },
		]);
	});

	it('diffs nested objects recursively', () => {
		const oldObj = { Stats: { Damage: 10, Range: 500 } };
		const newObj = { Stats: { Damage: 15, Range: 500 } };

		expect(computeFieldDiffs(oldObj, newObj)).toEqual([
			{ path: 'Stats.Damage', oldValue: 10, newValue: 15 },
		]);
	});

	it('diffs keyed object arrays by Id', () => {
		const oldObj = {
			Effects: [
				{ Id: 1, Strength: 0.5 },
				{ Id: 2, Strength: 1.0 },
			],
		};
		const newObj = {
			Effects: [
				{ Id: 2, Strength: 1.0 },
				{ Id: 1, Strength: 0.75 },
				{ Id: 3, Strength: 2.0 },
			],
		};

		expect(computeFieldDiffs(oldObj, newObj)).toEqual([
			{ path: 'Effects[Id=1].Strength', oldValue: 0.5, newValue: 0.75 },
			{ path: 'Effects[Id=3]', oldValue: undefined, newValue: { Id: 3, Strength: 2.0 } },
		]);
	});

	it('diffs primitive arrays by index', () => {
		expect(computeFieldDiffs([1, 2], [1, 3, 4])).toEqual([
			{ path: '[1]', oldValue: 2, newValue: 3 },
			{ path: '[2]', oldValue: undefined, newValue: 4 },
		]);
	});

	it('ignores 15th-digit floating-point formatting noise while reporting real changes', () => {
		expect(
			computeFieldDiffs(
				{ Pos: { X: 2.43164992332458, Y: -0, Z: 1 } },
				{ Pos: { X: 2.43164992332459, Y: 0, Z: 1.0000000000000002 } },
			),
		).toEqual([]);

		expect(computeFieldDiffs({ X: 2.43164992332458 }, { X: 2.431650161743164 })).toEqual([
			{ path: 'X', oldValue: 2.43164992332458, newValue: 2.431650161743164 },
		]);
	});
});
