import { create_server } from './index.js';
const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	app_dir: "_app",
	app_path: "_app",
	assets: new Set(["robots.txt"]),
	mime_types: {".txt":"text/plain",".webp":"image/webp",".png":"image/png",".wasm":"application/wasm",".ttf":"font/ttf"},
	client: {start:"_app/immutable/entry/start.Jbibd7-D.js",app:"_app/immutable/entry/app.4gD8b7l1.js",imports:["_app/immutable/entry/start.Jbibd7-D.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/R788qrqa.js","_app/immutable/chunks/Cm8BoYGF.js","_app/immutable/chunks/CGeJvGtd.js","_app/immutable/chunks/DTNjHwhF.js","_app/immutable/chunks/CNZg-dng.js","_app/immutable/entry/app.4gD8b7l1.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
	
	nodes: [
		__memo(() => import('./nodes/0.js')),
		__memo(() => import('./nodes/1.js')),
		__memo(() => import('./nodes/2.js')),
		__memo(() => import('./nodes/3.js')),
		__memo(() => import('./nodes/4.js')),
		__memo(() => import('./nodes/5.js')),
		__memo(() => import('./nodes/6.js')),
		__memo(() => import('./nodes/7.js')),
		__memo(() => import('./nodes/8.js')),
		__memo(() => import('./nodes/9.js')),
		__memo(() => import('./nodes/10.js')),
		__memo(() => import('./nodes/11.js')),
		__memo(() => import('./nodes/12.js')),
		__memo(() => import('./nodes/13.js')),
		__memo(() => import('./nodes/14.js')),
		__memo(() => import('./nodes/15.js')),
		__memo(() => import('./nodes/16.js')),
		__memo(() => import('./nodes/17.js')),
		__memo(() => import('./nodes/18.js')),
		__memo(() => import('./nodes/19.js')),
		__memo(() => import('./nodes/20.js')),
		__memo(() => import('./nodes/21.js')),
		__memo(() => import('./nodes/22.js')),
		__memo(() => import('./nodes/23.js')),
		__memo(() => import('./nodes/24.js')),
		__memo(() => import('./nodes/25.js')),
		__memo(() => import('./nodes/26.js')),
		__memo(() => import('./nodes/27.js')),
		__memo(() => import('./nodes/28.js')),
		__memo(() => import('./nodes/29.js')),
		__memo(() => import('./nodes/30.js')),
		__memo(() => import('./nodes/31.js')),
		__memo(() => import('./nodes/32.js')),
		__memo(() => import('./nodes/33.js')),
		__memo(() => import('./nodes/34.js')),
		__memo(() => import('./nodes/35.js')),
		__memo(() => import('./nodes/36.js')),
		__memo(() => import('./nodes/37.js'))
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
			id: "/admin/customkit",
			pattern: /^\/admin\/customkit\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 12 },
			endpoint: null
		},
		{
			id: "/admin/server-config",
			pattern: /^\/admin\/server-config\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 13 },
			endpoint: null
		},
		{
			id: "/api/clans",
			pattern: /^\/api\/clans\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/clans/_server.ts.js'))
		},
		{
			id: "/api/clans/[id]",
			pattern: /^\/api\/clans\/([^/]+?)\/?$/,
			params: [{"name":"id","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/clans/_id_/_server.ts.js'))
		},
		{
			id: "/api/customkit/admin",
			pattern: /^\/api\/customkit\/admin\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/customkit/admin/_server.ts.js'))
		},
		{
			id: "/api/customkit/models",
			pattern: /^\/api\/customkit\/models\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/customkit/models/_server.ts.js'))
		},
		{
			id: "/api/customkit/models/upload",
			pattern: /^\/api\/customkit\/models\/upload\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/customkit/models/upload/_server.ts.js'))
		},
		{
			id: "/api/customkit/models/[modelId]/download",
			pattern: /^\/api\/customkit\/models\/([^/]+?)\/download\/?$/,
			params: [{"name":"modelId","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/customkit/models/_modelId_/download/_server.ts.js'))
		},
		{
			id: "/api/customkit/models/[sha256]/exists",
			pattern: /^\/api\/customkit\/models\/([^/]+?)\/exists\/?$/,
			params: [{"name":"sha256","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/customkit/models/_sha256_/exists/_server.ts.js'))
		},
		{
			id: "/api/customkit/players/models/batch",
			pattern: /^\/api\/customkit\/players\/models\/batch\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/customkit/players/models/batch/_server.ts.js'))
		},
		{
			id: "/api/customkit/players/[userId]/model",
			pattern: /^\/api\/customkit\/players\/([^/]+?)\/model\/?$/,
			params: [{"name":"userId","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/customkit/players/_userId_/model/_server.ts.js'))
		},
		{
			id: "/api/faction-leaders",
			pattern: /^\/api\/faction-leaders\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/faction-leaders/_server.ts.js'))
		},
		{
			id: "/api/faction-leaders/player-search",
			pattern: /^\/api\/faction-leaders\/player-search\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/faction-leaders/player-search/_server.ts.js'))
		},
		{
			id: "/api/health",
			pattern: /^\/api\/health\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/health/_server.ts.js'))
		},
		{
			id: "/api/players",
			pattern: /^\/api\/players\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/players/_server.ts.js'))
		},
		{
			id: "/api/server-config",
			pattern: /^\/api\/server-config\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/server-config/_server.ts.js'))
		},
		{
			id: "/api/server-config/check",
			pattern: /^\/api\/server-config\/check\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/server-config/check/_server.ts.js'))
		},
		{
			id: "/api/server-config/compare",
			pattern: /^\/api\/server-config\/compare\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/server-config/compare/_server.ts.js'))
		},
		{
			id: "/api/server-config/world-locations",
			pattern: /^\/api\/server-config\/world-locations\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/server-config/world-locations/_server.ts.js'))
		},
		{
			id: "/api/ship-builder/og.png",
			pattern: /^\/api\/ship-builder\/og\.png\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/ship-builder/og.png/_server.ts.js'))
		},
		{
			id: "/api/ship-builder/share",
			pattern: /^\/api\/ship-builder\/share\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/ship-builder/share/_server.ts.js'))
		},
		{
			id: "/api/territory-conflicts",
			pattern: /^\/api\/territory-conflicts\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/territory-conflicts/_server.ts.js'))
		},
		{
			id: "/api/territory-states",
			pattern: /^\/api\/territory-states\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/territory-states/_server.ts.js'))
		},
		{
			id: "/api/world-map-data",
			pattern: /^\/api\/world-map-data\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/world-map-data/_server.ts.js'))
		},
		{
			id: "/books/bloodshed-among-the-factions",
			pattern: /^\/books\/bloodshed-among-the-factions\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 14 },
			endpoint: null
		},
		{
			id: "/books/evadnes-ship-reports",
			pattern: /^\/books\/evadnes-ship-reports\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 15 },
			endpoint: null
		},
		{
			id: "/books/lusses-travels",
			pattern: /^\/books\/lusses-travels\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 16 },
			endpoint: null
		},
		{
			id: "/books/wilsons-notes-vol-1",
			pattern: /^\/books\/wilsons-notes-vol-1\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 17 },
			endpoint: null
		},
		{
			id: "/books/wilsons-notes-vol-2",
			pattern: /^\/books\/wilsons-notes-vol-2\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 18 },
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
			page: { layouts: [0,], errors: [1,], leaf: 19 },
			endpoint: null
		},
		{
			id: "/(game-data)/faction-leaders/faction-effort",
			pattern: /^\/faction-leaders\/faction-effort\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 6 },
			endpoint: null
		},
		{
			id: "/(game-data)/faction-leaders/leader-history/[[id]]",
			pattern: /^\/faction-leaders\/leader-history(?:\/([^/]+))?\/?$/,
			params: [{"name":"id","optional":true,"rest":false,"chained":true}],
			page: { layouts: [0,], errors: [1,], leaf: 7 },
			endpoint: null
		},
		{
			id: "/(game-data)/faction-leaders/[[id]]",
			pattern: /^\/faction-leaders(?:\/([^/]+))?\/?$/,
			params: [{"name":"id","optional":true,"rest":false,"chained":true}],
			page: { layouts: [0,], errors: [1,], leaf: 5 },
			endpoint: null
		},
		{
			id: "/game-data/difficulty-levels",
			pattern: /^\/game-data\/difficulty-levels\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 20 },
			endpoint: null
		},
		{
			id: "/game-data/float-constants",
			pattern: /^\/game-data\/float-constants\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 21 },
			endpoint: null
		},
		{
			id: "/game-data/ship-models",
			pattern: /^\/game-data\/ship-models\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 22 },
			endpoint: null
		},
		{
			id: "/game-data/skills",
			pattern: /^\/game-data\/skills\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 23 },
			endpoint: null
		},
		{
			id: "/game-data/system-configuration",
			pattern: /^\/game-data\/system-configuration\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 24 },
			endpoint: null
		},
		{
			id: "/game-data/text",
			pattern: /^\/game-data\/text\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 25 },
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
			page: { layouts: [0,], errors: [1,], leaf: 26 },
			endpoint: null
		},
		{
			id: "/reference/decals",
			pattern: /^\/reference\/decals\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 27 },
			endpoint: null
		},
		{
			id: "/reference/equipment",
			pattern: /^\/reference\/equipment\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 28 },
			endpoint: null
		},
		{
			id: "/reference/figureheads",
			pattern: /^\/reference\/figureheads\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 29 },
			endpoint: null
		},
		{
			id: "/reference/profile-pictures",
			pattern: /^\/reference\/profile-pictures\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 30 },
			endpoint: null
		},
		{
			id: "/reference/themes",
			pattern: /^\/reference\/themes\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 31 },
			endpoint: null
		},
		{
			id: "/reference/titles",
			pattern: /^\/reference\/titles\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 32 },
			endpoint: null
		},
		{
			id: "/server-config",
			pattern: /^\/server-config\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 33 },
			endpoint: null
		},
		{
			id: "/server-config/compare",
			pattern: /^\/server-config\/compare\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 34 },
			endpoint: null
		},
		{
			id: "/server-config/explorer",
			pattern: /^\/server-config\/explorer\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 35 },
			endpoint: null
		},
		{
			id: "/ship-builder",
			pattern: /^\/ship-builder\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 36 },
			endpoint: null
		},
		{
			id: "/ship-builder/[code]",
			pattern: /^\/ship-builder\/([^/]+?)\/?$/,
			params: [{"name":"code","optional":false,"rest":false,"chained":false}],
			page: { layouts: [0,], errors: [1,], leaf: 37 },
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
		return {};
	},
	server_assets: {"_app/immutable/assets/corsair.D1YCUXBl.webp":44738,"_app/immutable/assets/crusader.BqJ0Mf0d.webp":44216,"_app/immutable/assets/galleon.CuNJGINE.webp":43034,"_app/immutable/assets/goldfish.B73OrN6h.webp":42548,"_app/immutable/assets/judgement.rD1fbDjW.webp":44862,"_app/immutable/assets/junker.DynfOVzQ.webp":46442,"_app/immutable/assets/magnate.BKeVirHn.webp":42422,"_app/immutable/assets/mobula.B8WK6Y6Z.webp":46326,"_app/immutable/assets/pyramidion.CYJDA26g.webp":49810,"_app/immutable/assets/shrike.D6FXu56P.webp":48818,"_app/immutable/assets/spire.C-sVXKdh.webp":37454,"_app/immutable/assets/squid.BuQpu1yb.webp":52310,"_app/immutable/assets/stormbreaker.DqP-Usuy.webp":42624,"_app/immutable/assets/item1013.DdWJZdS8.webp":37914,"_app/immutable/assets/item114.BSs-J6ib.webp":29700,"_app/immutable/assets/item117.BDGX7Uok.webp":24266,"_app/immutable/assets/item1328.Bc2Uwyx7.webp":30884,"_app/immutable/assets/item1329.BWUUXzWf.webp":29802,"_app/immutable/assets/item1374.DUIdu3yI.webp":21514,"_app/immutable/assets/item1411.pLnufgeS.webp":37112,"_app/immutable/assets/item171.D4f0gxhf.webp":24160,"_app/immutable/assets/item172.7t4vU75w.webp":31212,"_app/immutable/assets/item1773.nagNSE0s.webp":36008,"_app/immutable/assets/item1775.FGAoXcKX.webp":26200,"_app/immutable/assets/item1776.D6u7QAdD.webp":24192,"_app/immutable/assets/item1777.C5gBwLHX.webp":20518,"_app/immutable/assets/item1884.Cxngytkd.webp":20134,"_app/immutable/assets/item194.Cx2NrQ_4.webp":34016,"_app/immutable/assets/item195.DwA-6Ab2.webp":18400,"_app/immutable/assets/item198.BOqzF4I7.webp":20502,"_app/immutable/assets/item199.2cQDaZXU.webp":30922,"_app/immutable/assets/item204.BtSSl7f2.webp":39112,"_app/immutable/assets/item206.B-JeDv75.webp":24900,"_app/immutable/assets/item951.DvuXMiwY.webp":31056,"_app/immutable/assets/item1086.CgL-AHue.webp":28154,"_app/immutable/assets/item1660.DptGgj48.webp":28806,"_app/immutable/assets/item1661.CvHuY8RS.webp":31652,"_app/immutable/assets/item173.adLcPljy.webp":29682,"_app/immutable/assets/item1774.CSEY3FVt.webp":26376,"_app/immutable/assets/item1778.CnsCzlhE.webp":28250,"_app/immutable/assets/item1779.BP3s63Ff.webp":29100,"_app/immutable/assets/item1885.tcZTzIBk.webp":40192,"_app/immutable/assets/item203.DZGJLUMv.webp":33278,"_app/immutable/assets/item838.Dp3dEg0X.webp":39540,"_app/immutable/assets/item920.BmkXKFPV.webp":34172,"_app/immutable/assets/skill0.Ls8QZKcE.png":5690,"_app/immutable/assets/skill1.ohwuXlrh.png":6331,"_app/immutable/assets/skill10.D0Jn8Wc_.png":9743,"_app/immutable/assets/skill11.tk_WyOwb.png":10334,"_app/immutable/assets/skill12.C4dE7PaN.png":10573,"_app/immutable/assets/skill13.BpAqNiRd.png":6159,"_app/immutable/assets/skill14.BNgPdbCj.png":6391,"_app/immutable/assets/skill15.BjAol9yo.png":9146,"_app/immutable/assets/skill16.V8SY-Ppt.png":5585,"_app/immutable/assets/skill17.B_juSZMT.png":9068,"_app/immutable/assets/skill18.DMtoykKz.png":7701,"_app/immutable/assets/skill19.CxTXAAtB.png":4867,"_app/immutable/assets/skill21.DqFIZCFA.png":8345,"_app/immutable/assets/skill22.t2jDPnJf.png":12023,"_app/immutable/assets/skill23.8YZDncv6.png":11768,"_app/immutable/assets/skill24.BSebEMLQ.png":10697,"_app/immutable/assets/skill25.C5eJDMGG.png":8593,"_app/immutable/assets/skill26.lMLzAoi-.png":6393,"_app/immutable/assets/skill27.CE6EEl8N.png":9584,"_app/immutable/assets/skill3.Dd9Tr7Ig.png":4598,"_app/immutable/assets/skill32.D0dpr4yA.png":5762,"_app/immutable/assets/skill33.BGsE-irU.png":9727,"_app/immutable/assets/skill35.BfbuLDG7.png":10437,"_app/immutable/assets/skill4.B1cZtdTv.png":4917,"_app/immutable/assets/skill5.DaN6FRjY.png":5792,"_app/immutable/assets/skill55.Q6qL2u_Y.png":7243,"_app/immutable/assets/skill56.A2Wn90Fs.png":4598,"_app/immutable/assets/skill59.B8nEuqIr.png":4415,"_app/immutable/assets/skill60.DTRnxl3X.png":4131,"_app/immutable/assets/skill7.lPAonBIE.png":11019,"_app/immutable/assets/skill71.BzvRqKkq.png":4257,"_app/immutable/assets/skill76.B0ii_zDN.png":5883,"_app/immutable/assets/skill9.DFgh4_0E.png":5340,"_app/immutable/assets/webp_dec.C990n7mh.wasm":137960,"_app/immutable/assets/index_bg.Blvrv-U2.wasm":2478606,"_app/immutable/assets/DejaVuSans.CHjR2eXl.ttf":757076,"_app/immutable/assets/DejaVuSans-Bold.D3XZ3B4H.ttf":705684}
}
})();
export const server = create_server(manifest);