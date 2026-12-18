import { g as getClan } from './db-CXJa_obt.js';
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

//#region src/routes/api/clans/[id]/+server.ts
var GET = async ({ params }) => {
	if (!/^\d+$/.test(params.id)) return json({
		success: false,
		message: "Invalid clan ID."
	}, { status: 400 });
	const clanId = Number(params.id);
	if (!Number.isSafeInteger(clanId)) return json({
		success: false,
		message: "Invalid clan ID."
	}, { status: 400 });
	return json(await getClan(clanId));
};

export { GET };
//# sourceMappingURL=_server.ts-CEgUWsyf.js.map
