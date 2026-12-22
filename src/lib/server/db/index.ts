export { db } from './client.ts';
export { getClan, getClanList, getClanMembers, getPlayer, getPlayerList } from './players-clans.ts';
export {
	getFactionEffortFromFactionLeaders,
	getFactionEffortFromFactionLeadersWeekly,
	getFactionLeaderHistoryForPlayer,
	getFactionLeaderLastSubmissionId,
	getFactionLeaders,
	getFactionLeaderSubmissions,
	getPlayersFromFactionLeaders,
} from './faction-leaders.ts';
export {
	createShipBuildLink,
	getShipBuildLinkByCode,
	getShipBuildLinkByHash,
} from './ship-build-links.ts';
export {
	getEntityWorldLocations,
	getTerritoryConflictLastSubmissionId,
	getTerritoryConflictLog,
	getTerritoryConflictModifiers,
	getTerritoryConflictModifiersByConflictId,
	getTerritoryConflicts,
	getTerritoryStateLastSubmissionId,
	getTerritoryStates,
	getWorldEvents,
} from './world-map.ts';

import { getClan, getClanList, getClanMembers, getPlayerList } from './players-clans.ts';
import {
	getFactionLeaderHistoryForPlayer,
	getFactionLeaderLastSubmissionId,
	getFactionLeaders,
	getFactionLeaderSubmissions,
} from './faction-leaders.ts';
import {
	getEntityWorldLocations,
	getTerritoryConflictLastSubmissionId,
	getTerritoryConflictLog,
	getTerritoryConflictModifiers,
	getTerritoryConflictModifiersByConflictId,
	getTerritoryConflicts,
	getTerritoryStateLastSubmissionId,
	getTerritoryStates,
	getWorldEvents,
} from './world-map.ts';

export const query = {
	getClanList,
	getClan,
	getPlayerList,
	getClanMembers,
	getFactionLeaderHistoryForPlayer,
	getFactionLeaderLastSubmissionId,
	getFactionLeaders,
	getFactionLeaderSubmissions,
	getTerritoryStateLastSubmissionId,
	getTerritoryStates,
	getTerritoryConflictLastSubmissionId,
	getTerritoryConflictLog,
	getTerritoryConflicts,
	getTerritoryConflictModifiers,
	getTerritoryConflictModifiersByConflictId,
	getEntityWorldLocations,
	getWorldEvents,
};
