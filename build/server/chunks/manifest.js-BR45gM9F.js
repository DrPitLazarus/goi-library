const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	appDir: "_app",
	appPath: "_app",
	assets: new Set(["robots.txt"]),
	mimeTypes: {".txt":"text/plain"},
	_: {
		client: {start:"_app/immutable/entry/start.B91KBJcY.js",app:"_app/immutable/entry/app.JZQEX44N.js",imports:["_app/immutable/entry/start.B91KBJcY.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/entry/app.JZQEX44N.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/DYl5dUZ5.js","_app/immutable/chunks/xihTtKlq.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
		nodes: [
			__memo(() => import('./0-8enRFGsw.js')),
			__memo(() => import('./1-DZHfTVhv.js')),
			__memo(() => import('./2-B2G-jp6E.js')),
			__memo(() => import('./3-BYxuCzsb.js')),
			__memo(() => import('./4-vOwF4IGq.js')),
			__memo(() => import('./5-CJoL4gAF.js')),
			__memo(() => import('./6-seNptwsf.js')),
			__memo(() => import('./7--8BavYhX.js')),
			__memo(() => import('./8-UpLH975C.js')),
			__memo(() => import('./9-CrtBhAaT.js')),
			__memo(() => import('./10-CD_yyV5o.js')),
			__memo(() => import('./11-Btga-Vpm.js')),
			__memo(() => import('./12-BtpLT5wy.js')),
			__memo(() => import('./13-BHQrX8qH.js')),
			__memo(() => import('./14-CvtzyP9X.js')),
			__memo(() => import('./15-CgfcsfHK.js')),
			__memo(() => import('./16-BA7SX8DS.js')),
			__memo(() => import('./17-Dv4gVCp2.js')),
			__memo(() => import('./18-e7fq7WSy.js')),
			__memo(() => import('./19-CQS0ZqxE.js')),
			__memo(() => import('./20-D3dLduKi.js')),
			__memo(() => import('./21-CW6qP6JT.js')),
			__memo(() => import('./22-DoRGrHTT.js')),
			__memo(() => import('./23-Cl6kP5we.js')),
			__memo(() => import('./24-BFpJqTyF.js')),
			__memo(() => import('./25-DygKVPnj.js')),
			__memo(() => import('./26-CcCRxR7S.js')),
			__memo(() => import('./27-DKwOvLmn.js')),
			__memo(() => import('./28-Cf_iErCF.js')),
			__memo(() => import('./29-CfNJEd61.js')),
			__memo(() => import('./30-Dg5olZBm.js')),
			__memo(() => import('./31-C-GCM6ot.js')),
			__memo(() => import('./32-DxWcX_Bg.js')),
			__memo(() => import('./33-Bsi1QBcn.js'))
		],
		remotes: {
			
		},
		routes: [
			{
				id: "/",
				pattern: /^\/$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 2 },
				endpoint: null
			},
			{
				id: "/api/clans",
				pattern: /^\/api\/clans\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-DnQiAt63.js'))
			},
			{
				id: "/api/clans/[id]",
				pattern: /^\/api\/clans\/([^/]+?)\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: null,
				endpoint: __memo(() => import('./_server.ts-CEgUWsyf.js'))
			},
			{
				id: "/api/faction-leaders",
				pattern: /^\/api\/faction-leaders\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-DznS19ys.js'))
			},
			{
				id: "/api/faction-leaders/player-search",
				pattern: /^\/api\/faction-leaders\/player-search\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-cHxxIoOK.js'))
			},
			{
				id: "/api/players",
				pattern: /^\/api\/players\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-Ci9q-dxu.js'))
			},
			{
				id: "/api/server-config",
				pattern: /^\/api\/server-config\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-xzn4Kmwc.js'))
			},
			{
				id: "/api/server-config/check",
				pattern: /^\/api\/server-config\/check\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-Bvb4rn6n.js'))
			},
			{
				id: "/api/server-config/compare",
				pattern: /^\/api\/server-config\/compare\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-CrrdyCrK.js'))
			},
			{
				id: "/api/territory-conflicts",
				pattern: /^\/api\/territory-conflicts\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-_m6sr9MQ.js'))
			},
			{
				id: "/api/territory-states",
				pattern: /^\/api\/territory-states\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-e9E1NN4z.js'))
			},
			{
				id: "/api/world-map-data",
				pattern: /^\/api\/world-map-data\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-BNGdNZew.js'))
			},
			{
				id: "/books/bloodshed-among-the-factions",
				pattern: /^\/books\/bloodshed-among-the-factions\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 12 },
				endpoint: null
			},
			{
				id: "/books/evadnes-ship-reports",
				pattern: /^\/books\/evadnes-ship-reports\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 13 },
				endpoint: null
			},
			{
				id: "/books/lusses-travels",
				pattern: /^\/books\/lusses-travels\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 14 },
				endpoint: null
			},
			{
				id: "/books/wilsons-notes-vol-1",
				pattern: /^\/books\/wilsons-notes-vol-1\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 15 },
				endpoint: null
			},
			{
				id: "/books/wilsons-notes-vol-2",
				pattern: /^\/books\/wilsons-notes-vol-2\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 16 },
				endpoint: null
			},
			{
				id: "/(game-data)/clans",
				pattern: /^\/clans\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 3 },
				endpoint: null
			},
			{
				id: "/(game-data)/clans/[id]",
				pattern: /^\/clans\/([^/]+?)\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 4 },
				endpoint: null
			},
			{
				id: "/damage-calculator",
				pattern: /^\/damage-calculator\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 17 },
				endpoint: null
			},
			{
				id: "/(game-data)/faction-leaders/faction-effort",
				pattern: /^\/faction-leaders\/faction-effort\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 5 },
				endpoint: null
			},
			{
				id: "/(game-data)/faction-leaders/leader-history/[[id]]",
				pattern: /^\/faction-leaders\/leader-history(?:\/([^/]+))?\/?$/,
				params: [{"name":"id","optional":true,"rest":false,"chained":true}],
				page: { layouts: [0,], errors: [1,], leaf: 6 },
				endpoint: null
			},
			{
				id: "/(game-data)/faction-leaders/[[id]]",
				pattern: /^\/faction-leaders(?:\/([^/]+))?\/?$/,
				params: [{"name":"id","optional":true,"rest":false,"chained":true}],
				page: { layouts: [0,], errors: [1,], leaf: 7 },
				endpoint: null
			},
			{
				id: "/game-data/difficulty-levels",
				pattern: /^\/game-data\/difficulty-levels\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 18 },
				endpoint: null
			},
			{
				id: "/game-data/float-constants",
				pattern: /^\/game-data\/float-constants\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 19 },
				endpoint: null
			},
			{
				id: "/game-data/ship-models",
				pattern: /^\/game-data\/ship-models\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 20 },
				endpoint: null
			},
			{
				id: "/game-data/skills",
				pattern: /^\/game-data\/skills\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 21 },
				endpoint: null
			},
			{
				id: "/game-data/system-configuration",
				pattern: /^\/game-data\/system-configuration\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 22 },
				endpoint: null
			},
			{
				id: "/game-data/text",
				pattern: /^\/game-data\/text\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 23 },
				endpoint: null
			},
			{
				id: "/(game-data)/players",
				pattern: /^\/players\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 8 },
				endpoint: null
			},
			{
				id: "/(game-data)/players/[id]",
				pattern: /^\/players\/([^/]+?)\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 9 },
				endpoint: null
			},
			{
				id: "/reference/badges",
				pattern: /^\/reference\/badges\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 24 },
				endpoint: null
			},
			{
				id: "/reference/decals",
				pattern: /^\/reference\/decals\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 25 },
				endpoint: null
			},
			{
				id: "/reference/equipment",
				pattern: /^\/reference\/equipment\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 26 },
				endpoint: null
			},
			{
				id: "/reference/figureheads",
				pattern: /^\/reference\/figureheads\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 27 },
				endpoint: null
			},
			{
				id: "/reference/profile-pictures",
				pattern: /^\/reference\/profile-pictures\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 28 },
				endpoint: null
			},
			{
				id: "/reference/themes",
				pattern: /^\/reference\/themes\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 29 },
				endpoint: null
			},
			{
				id: "/reference/titles",
				pattern: /^\/reference\/titles\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 30 },
				endpoint: null
			},
			{
				id: "/server-config",
				pattern: /^\/server-config\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 31 },
				endpoint: null
			},
			{
				id: "/server-config/compare",
				pattern: /^\/server-config\/compare\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 32 },
				endpoint: null
			},
			{
				id: "/server-config/explorer",
				pattern: /^\/server-config\/explorer\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 33 },
				endpoint: null
			},
			{
				id: "/(game-data)/world-map-battles/[[id]]",
				pattern: /^\/world-map-battles(?:\/([^/]+))?\/?$/,
				params: [{"name":"id","optional":true,"rest":false,"chained":true}],
				page: { layouts: [0,], errors: [1,], leaf: 10 },
				endpoint: null
			},
			{
				id: "/(game-data)/world-map-missions",
				pattern: /^\/world-map-missions\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 11 },
				endpoint: null
			}
		],
		prerendered_routes: new Set([]),
		matchers: async () => {
			
			return {  };
		},
		server_assets: {}
	}
}
})();

export { manifest as m };
//# sourceMappingURL=manifest.js-BR45gM9F.js.map
