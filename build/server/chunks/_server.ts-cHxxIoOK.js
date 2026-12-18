import { d as getPlayersFromFactionLeaders } from './db-CXJa_obt.js';
import { j as json } from './index.js-kKVsl7iS.js';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';

//#region src/routes/api/faction-leaders/player-search/+server.ts
var GET = async ({ url }) => {
	return json(await getPlayersFromFactionLeaders(url.searchParams.get("search") || ""));
};

export { GET };
//# sourceMappingURL=_server.ts-cHxxIoOK.js.map
