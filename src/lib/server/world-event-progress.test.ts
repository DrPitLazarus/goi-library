import { describe, expect, it } from 'vitest';
import {
	computeResourceBreakdown,
	computeTerritoryResources,
	findMatchingResourceGroup,
	formatWorldMapResourceName,
	normalizeWorldLocations,
	normalizeWorldMapResource,
	sumTerritoryResourcesForFactions,
} from '../world-event-resources.ts';
import {
	buildWorldEventProgressHistory,
	computeWorldEventResourceProgress,
	extractResourceObjectives,
	parseAlliances,
	parseFactionResources,
	type WorldEventProgressHistoryEntry,
} from './world-event-progress.ts';

describe('world-event-resources helpers', () => {
	it('normalizes string and numeric WorldMapResources values', () => {
		expect(normalizeWorldMapResource('FARMS')).toBe('FARMS');
		expect(normalizeWorldMapResource('oil')).toBe('OIL');
		expect(normalizeWorldMapResource(0)).toBe('WATER');
		expect(normalizeWorldMapResource(1)).toBe('FARMS');
		expect(normalizeWorldMapResource(5)).toBe('MEDICINE');
		expect(normalizeWorldMapResource('UNKNOWN')).toBeNull();
		expect(normalizeWorldMapResource(99)).toBeNull();
	});

	it('formats resource labels consistently', () => {
		expect(formatWorldMapResourceName('FARMS')).toBe('Farms');
		expect(formatWorldMapResourceName('OIL')).toBe('Oil');
		expect(formatWorldMapResourceName('MEDICINE')).toBe('Medicine');
	});

	it('normalizes WorldLocation entities into sorted summaries with valid positive resources', () => {
		const normalized = normalizeWorldLocations([
			{
				Id: 12,
				Name: 'Beta',
				Resources: [
					{ Resource: 2, Count: 3 },
					{ Resource: 'OIL', Count: 0 },
				],
			},
			{ Id: 3, Name: 'Alpha', Resources: [{ Resource: 'farms', Count: 2 }] },
			{ Id: 7, Name: 'Empty', Resources: [] },
			{ Id: 'bad', Name: 'Ignored', Resources: [{ Resource: 'WATER', Count: 1 }] },
		]);

		expect(normalized).toEqual([
			{ id: 3, name: 'Alpha', resources: [{ resource: 'FARMS', count: 2 }] },
			{ id: 7, name: 'Empty', resources: [] },
			{ id: 12, name: 'Beta', resources: [{ resource: 'MINE', count: 3 }] },
		]);
	});

	it('matches resource groups regardless of faction ID order', () => {
		const groups = [
			{
				FactionIds: [3, 1, 2],
				Resources: [{ Resource: 'FARMS' as const, Current: 70, Goal: 120 }],
			},
		];
		expect(findMatchingResourceGroup(groups, [2, 3, 1])).toEqual(groups[0]);
		expect(findMatchingResourceGroup(groups, [4, 5, 6])).toBeNull();
	});

	it('computes per-faction and map-wide territory resources from territory states and WorldLocations', () => {
		const locations = [
			{ Id: 1, Resources: [{ Resource: 'FARMS', Count: 3 }] },
			{ Id: 2, Resources: [{ Resource: 'OIL', Count: 4 }] },
			{ Id: 3, Resources: [{ Resource: 0, Count: 2 }] }, // WATER
			{ Id: 4, Resources: [{ Resource: 'MEDICINE', Count: 0 }] },
			{ Id: 5, Resources: [{ Resource: 'MINE', Count: 2 }] },
		];
		const states = [
			{
				territoryId: 1,
				factionId: 1,
				allianceId: 10,
				createdAt: new Date('2026-12-30T10:00:00Z'),
			},
			{
				territoryId: 2,
				factionId: 1,
				allianceId: 10,
				createdAt: new Date('2026-12-30T10:05:00Z'),
			},
			{
				territoryId: 3,
				factionId: 2,
				allianceId: 10,
				createdAt: new Date('2026-12-30T10:00:00Z'),
			},
			{
				territoryId: 4,
				factionId: 2,
				allianceId: 10,
				createdAt: new Date('2026-12-30T10:00:00Z'),
			},
			{
				territoryId: 5,
				factionId: 0, // Neutral ignored
				allianceId: 0,
				createdAt: new Date('2026-12-30T10:00:00Z'),
			},
		];

		const snapshot = computeTerritoryResources(states, locations);
		expect(snapshot.updatedAt).toBe('2026-12-30T10:05:00.000Z');
		expect(snapshot.totalTerritories).toBe(4);
		expect(snapshot.totalResources).toBe(9);
		expect(snapshot.byFaction[1]).toEqual({
			factionId: 1,
			allianceId: 10,
			territoryCount: 2,
			resources: { WATER: 0, FARMS: 3, MINE: 0, OIL: 4, LUMBER: 0, MEDICINE: 0 },
			totalResources: 7,
		});
		expect(snapshot.byFaction[2]).toEqual({
			factionId: 2,
			allianceId: 10,
			territoryCount: 2,
			resources: { WATER: 2, FARMS: 0, MINE: 0, OIL: 0, LUMBER: 0, MEDICINE: 0 },
			totalResources: 2,
		});
		expect(snapshot.byFaction[0]).toBeUndefined();

		const allianceSum = sumTerritoryResourcesForFactions(snapshot.byFaction, [2, 1, 1]);
		expect(allianceSum).toEqual({
			territoryCount: 4,
			resources: { WATER: 2, FARMS: 3, MINE: 0, OIL: 4, LUMBER: 0, MEDICINE: 0 },
			totalResources: 9,
		});
	});

	it('splits resource totals into territory and mission portions with safe bar clamping', () => {
		const normal = computeResourceBreakdown(70, 120, 30);
		expect(normal.total).toBe(70);
		expect(normal.goal).toBe(120);
		expect(normal.fromTerritories).toBe(30);
		expect(normal.fromMissions).toBe(40);
		expect(normal.totalPercent).toBeCloseTo((70 * 100) / 120, 10);
		expect(normal.territoryPercent).toBe(25);
		expect(normal.missionPercent).toBeCloseTo((40 * 100) / 120, 10);

		// Over-goal total caps bar at 100% while preserving territory share
		expect(computeResourceBreakdown(130, 100, 30)).toEqual({
			total: 130,
			goal: 100,
			fromTerritories: 30,
			fromMissions: 100,
			totalPercent: 100,
			territoryPercent: 30,
			missionPercent: 70,
		});

		// Snapshot skew where territories momentarily exceed mission total
		expect(computeResourceBreakdown(28, 100, 31)).toEqual({
			total: 28,
			goal: 100,
			fromTerritories: 31,
			fromMissions: 0,
			totalPercent: 28,
			territoryPercent: 28,
			missionPercent: 0,
		});
	});
});

describe('extractResourceObjectives', () => {
	it('parses WorldEventPossessResourceObjective with RequiredResources array', () => {
		const result = extractResourceObjectives([
			{
				Type: 'WorldEventPossessResourceObjective',
				Combined: true,
				AppliedFactions: [{ Id: 3 }, { Id: 1 }],
				RequiredResources: [
					{ Resource: 'FARMS', Count: 120 },
					{ Resource: 'OIL', Count: 120 },
				],
			},
		]);

		expect(result).toEqual([
			{
				appliedFactionIds: [1, 3],
				combined: true,
				requiredResources: [
					{ resource: 'FARMS', goal: 120 },
					{ resource: 'OIL', goal: 120 },
				],
			},
		]);
	});

	it('falls back to ResourcesString and numeric enum values', () => {
		const result = extractResourceObjectives([
			{
				_type: 'Muse.Goi2.Entity.WorldEventPossessResourceObjective',
				AppliedFactionsString: '4,5,6',
				ResourcesString: 'FARMS:100,OIL:80',
			},
			{
				Type: 'WorldEventPossessResourceObjective',
				AppliedFactions: [1],
				RequiredResources: [{ Resource: 2, Count: 50 }],
			},
		]);

		expect(result).toEqual([
			{
				appliedFactionIds: [4, 5, 6],
				combined: false,
				requiredResources: [
					{ resource: 'FARMS', goal: 100 },
					{ resource: 'OIL', goal: 80 },
				],
			},
			{
				appliedFactionIds: [1],
				combined: false,
				requiredResources: [{ resource: 'MINE', goal: 50 }],
			},
		]);
	});

	it('ignores non-resource objectives', () => {
		expect(
			extractResourceObjectives([
				{ Type: 'WorldEventControlLocationsObjective', LocationsString: '1,2' },
			]),
		).toEqual([]);
	});
});

describe('computeWorldEventResourceProgress', () => {
	const sampleFactions = [
		{
			FactionId: 1,
			Resources: [
				{ Resource: 'FARMS', Current: 30, Goal: 40 },
				{ Resource: 'OIL', Current: 50, Goal: 40 },
			],
		},
		{
			FactionId: 2,
			Resources: [
				{ Resource: 'FARMS', Current: 40, Goal: 40 },
				{ Resource: 'OIL', Current: 40, Goal: 40 },
			],
		},
		{
			FactionId: 4,
			Resources: [
				{ Resource: 'WATER', Current: 25, Goal: 50 },
				{ Resource: 'MINE', Current: 15, Goal: 50 },
			],
		},
	];

	it('sums individual resources across alliance factions matching event.progress', () => {
		const result = computeWorldEventResourceProgress({
			rawObjectives: [
				{
					Type: 'WorldEventPossessResourceObjective',
					Combined: true,
					AppliedFactions: [1, 2],
					RequiredResources: [
						{ Resource: 'FARMS', Count: 120 },
						{ Resource: 'OIL', Count: 120 },
					],
				},
			],
			eventProgress: [{ FactionIds: [1, 2], Current: 160, Goal: 240 }],
			allianceId: 1,
			factionResources: parseFactionResources(sampleFactions),
			alliances: parseAlliances([{ Id: 1, FactionIds: [1, 2] }]),
		});

		expect(result).toEqual([
			{
				FactionIds: [1, 2],
				Resources: [
					{ Resource: 'FARMS', Current: 70, Goal: 120 },
					{ Resource: 'OIL', Current: 90, Goal: 120 },
				],
			},
		]);
	});

	it('falls back to alliance factions when event.progress is empty', () => {
		const result = computeWorldEventResourceProgress({
			rawObjectives: [
				{
					Type: 'WorldEventPossessResourceObjective',
					RequiredResources: [{ Resource: 'FARMS', Count: 120 }],
				},
			],
			eventProgress: [],
			allianceId: 1,
			factionResources: parseFactionResources(sampleFactions),
			alliances: parseAlliances([{ Id: 1, FactionIds: [1, 2] }]),
		});

		expect(result).toEqual([
			{
				FactionIds: [1, 2],
				Resources: [{ Resource: 'FARMS', Current: 70, Goal: 120 }],
			},
		]);
	});

	it('returns empty array when event has no resource objectives', () => {
		const result = computeWorldEventResourceProgress({
			rawObjectives: [{ Type: 'WorldEventControlLocationsObjective' }],
			eventProgress: [{ FactionIds: [1], Current: 2, Goal: 5 }],
			allianceId: 1,
			factionResources: parseFactionResources(sampleFactions),
			alliances: new Map(),
		});

		expect(result).toEqual([]);
	});

	it('returns null when payload has no faction resource data', () => {
		const result = computeWorldEventResourceProgress({
			rawObjectives: [
				{
					Type: 'WorldEventPossessResourceObjective',
					RequiredResources: [{ Resource: 'FARMS', Count: 120 }],
				},
			],
			eventProgress: [{ FactionIds: [1, 2], Current: 160, Goal: 240 }],
			allianceId: 1,
			factionResources: parseFactionResources([{ FactionId: 1 }, { FactionId: 2 }]),
			alliances: new Map(),
		});

		expect(result).toBeNull();
	});

	it('counts omitted resource entries as 0 when faction resource array is present', () => {
		const result = computeWorldEventResourceProgress({
			rawObjectives: [
				{
					Type: 'WorldEventPossessResourceObjective',
					AppliedFactions: [4],
					RequiredResources: [
						{ Resource: 'WATER', Count: 50 },
						{ Resource: 'OIL', Count: 20 },
					],
				},
			],
			eventProgress: [{ FactionIds: [4], Current: 25, Goal: 70 }],
			allianceId: 0,
			factionResources: parseFactionResources(sampleFactions),
			alliances: new Map(),
		});

		expect(result).toEqual([
			{
				FactionIds: [4],
				Resources: [
					{ Resource: 'WATER', Current: 25, Goal: 50 },
					{ Resource: 'OIL', Current: 0, Goal: 20 },
				],
			},
		]);
	});
});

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

	it('records a history entry when individual resource counts change even if total progress is unchanged', () => {
		const previousUpdatedAt = new Date('2026-12-01T14:00:00.000Z');
		const sameProgress = [{ FactionIds: [1, 2], Current: 160, Goal: 240 }];
		const previousResources = [
			{
				FactionIds: [1, 2],
				Resources: [
					{ Resource: 'FARMS' as const, Current: 70, Goal: 120 },
					{ Resource: 'OIL' as const, Current: 90, Goal: 120 },
				],
			},
		];
		const incomingResources = [
			{
				FactionIds: [1, 2],
				Resources: [
					{ Resource: 'FARMS' as const, Current: 71, Goal: 120 },
					{ Resource: 'OIL' as const, Current: 89, Goal: 120 },
				],
			},
		];

		const result = buildWorldEventProgressHistory({
			incomingProgress: sameProgress,
			incomingResourceProgress: incomingResources,
			incomingCompleteTime: null,
			previousEvent: {
				progress: sameProgress,
				resourceProgress: previousResources,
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
				progress: sameProgress,
				resourceProgress: previousResources,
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

	it('does not add a new entry when incomingResourceProgress is null and progress is unchanged', () => {
		const sameProgress = [{ FactionIds: [1, 2], Current: 160, Goal: 240 }];
		const previousResources = [
			{
				FactionIds: [1, 2],
				Resources: [{ Resource: 'FARMS' as const, Current: 70, Goal: 120 }],
			},
		];

		const result = buildWorldEventProgressHistory({
			incomingProgress: sameProgress,
			incomingResourceProgress: null,
			incomingCompleteTime: null,
			previousEvent: {
				progress: sameProgress,
				resourceProgress: previousResources,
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
