function truncateEmbedText(str, maxLen) {
	const cleaned = str.replace(/\s+/g, " ").trim();
	if (cleaned.length <= maxLen) return cleaned;
	return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}
function wrapEmbedLines(text, maxCharsPerLine, maxLines) {
	const cleaned = text.replace(/\s+/g, " ").trim();
	if (!cleaned) return {
		lines: [],
		truncated: false
	};
	const words = cleaned.split(" ");
	const lines = [];
	let current = "";
	let truncated = false;
	for (const word of words) {
		const candidate = current ? `${current} ${word}` : word;
		if (candidate.length <= maxCharsPerLine) current = candidate;
		else {
			if (current) {
				lines.push(current);
				if (lines.length === maxLines) {
					lines[maxLines - 1] = truncateEmbedText(`${lines[maxLines - 1]} ${word}`, maxCharsPerLine);
					return {
						lines,
						truncated: true
					};
				}
			}
			if (word.length > maxCharsPerLine) {
				current = truncateEmbedText(word, maxCharsPerLine);
				truncated = true;
			} else current = word;
		}
	}
	if (current && lines.length < maxLines) lines.push(current);
	return {
		lines,
		truncated
	};
}
function willTitleFitInEmbed(name) {
	return name.replace(/\s+/g, " ").trim().length <= 42;
}
function willDescriptionFitInEmbed(description) {
	return !wrapEmbedLines(description, 66, 2).truncated;
}
var DEFAULT_CREW_ROLES = [
	"Gunner",
	"Engineer",
	"Engineer"
];
var DEFAULT_CLASS_SKILL_SLOTS = {
	Pilot: [
		"Helm",
		"Helm",
		"Helm",
		"Gun",
		"Repair",
		"SpecialPilot"
	],
	Engineer: [
		"Helm",
		"Gun",
		"Repair",
		"Repair",
		"Repair",
		"SpecialEngineer"
	],
	Gunner: [
		"Helm",
		"Gun",
		"Gun",
		"Gun",
		"Repair",
		"Repair",
		"SpecialGunner"
	]
};
function formatGunSize(size) {
	if (size === "SMALL") return "Light";
	if (size === "MEDIUM") return "Heavy";
	return size;
}
function getSkillSlotRank(slotType) {
	if (slotType === "Helm") return 0;
	if (slotType === "Gun") return 1;
	if (slotType === "Repair") return 2;
	if (slotType.startsWith("Special")) return 3;
	return 4;
}
function sortSkillSlots(slots) {
	return slots.map((slot, idx) => ({
		slot,
		idx,
		rank: getSkillSlotRank(slot)
	})).sort((a, b) => a.rank - b.rank || a.idx - b.idx).map((entry) => entry.slot);
}
function bytesToBase64Url(bytes) {
	let binary = "";
	for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
	return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
function base64UrlToBytes(encoded) {
	if (!encoded || !/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
	const paddedLength = Math.ceil(encoded.length / 4) * 4;
	const base64 = encoded.replaceAll("-", "+").replaceAll("_", "/").padEnd(paddedLength, "=");
	try {
		const binary = atob(base64);
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
		return bytes;
	} catch {
		return null;
	}
}
function hasAnyValue(arr) {
	return arr.some((item) => item !== null);
}
function encodeShipBuild(state) {
	const compact = { s: state.shipId };
	if (state.mode === "pve") compact.m = "E";
	if (hasAnyValue(state.guns)) compact.g = state.guns;
	const name = state.name.trim().slice(0, 80);
	if (name) compact.n = name;
	const description = state.description.trim().slice(0, 280);
	if (description) compact.d = description;
	if (state.pilotRole !== "Pilot") compact.pr = state.pilotRole === "Gunner" ? "G" : "E";
	if (hasAnyValue(state.pilotSkills)) compact.p = state.pilotSkills;
	if (!state.crew.every((preset, idx) => preset.role === DEFAULT_CREW_ROLES[idx] && !hasAnyValue(preset.skills))) compact.c = state.crew.map((preset) => {
		const entry = { r: preset.role === "Gunner" ? "G" : "E" };
		if (hasAnyValue(preset.skills)) entry.k = preset.skills;
		return entry;
	});
	const json = JSON.stringify(compact);
	return bytesToBase64Url(new TextEncoder().encode(json));
}
function decodeShipBuild(encoded) {
	if (!encoded || encoded.length > 4096) return null;
	const bytes = base64UrlToBytes(encoded);
	if (!bytes) return null;
	let parsed;
	try {
		const json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
		parsed = JSON.parse(json);
	} catch {
		return null;
	}
	if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
	const obj = parsed;
	const result = {};
	if (typeof obj.s === "number" && Number.isInteger(obj.s) && obj.s > 0) result.shipId = obj.s;
	if (obj.m === "E" || obj.m === "pve") result.mode = "pve";
	else if (obj.m === "P" || obj.m === "pvp") result.mode = "pvp";
	if (Array.isArray(obj.g)) result.guns = obj.g.map((v) => typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null);
	if (typeof obj.n === "string") result.name = obj.n.slice(0, 80);
	if (typeof obj.d === "string") result.description = obj.d.slice(0, 280);
	if (obj.pr === "G" || obj.pr === "Gunner") result.pilotRole = "Gunner";
	else if (obj.pr === "E" || obj.pr === "Engineer") result.pilotRole = "Engineer";
	else if (obj.pr === "P" || obj.pr === "Pilot") result.pilotRole = "Pilot";
	if (Array.isArray(obj.p)) result.pilotSkills = obj.p.map((v) => typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null);
	if (Array.isArray(obj.c)) {
		const crew = [
			{
				role: DEFAULT_CREW_ROLES[0],
				skills: []
			},
			{
				role: DEFAULT_CREW_ROLES[1],
				skills: []
			},
			{
				role: DEFAULT_CREW_ROLES[2],
				skills: []
			}
		];
		for (let i = 0; i < 3; i++) {
			const raw = obj.c[i];
			if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
			const rec = raw;
			const role = rec.r === "G" ? "Gunner" : rec.r === "E" ? "Engineer" : DEFAULT_CREW_ROLES[i];
			const skills = Array.isArray(rec.k) ? rec.k.map((v) => typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null) : [];
			crew[i] = {
				role,
				skills
			};
		}
		result.crew = crew;
	}
	return result;
}
function sanitizeSkillArray(rawSkills, slotTypes, skillsByType) {
	return slotTypes.map((slotType, idx) => {
		const candidateId = rawSkills?.[idx] ?? null;
		if (candidateId === null) return null;
		return (skillsByType[slotType] ?? []).some((skill) => skill.id === candidateId) ? candidateId : null;
	});
}
function hasPveSelection(guns, pilotSkills, crew, gunsById, classSkillSlots, skillsByType, pilotRole = "Pilot") {
	for (const gunId of guns) if (gunId !== null && gunsById.get(gunId)?.coopOnly) return true;
	const checkSkills = (skills, slotTypes) => {
		for (let i = 0; i < skills.length; i++) {
			const skillId = skills[i];
			if (skillId === null) continue;
			const slotType = slotTypes[i] ?? "";
			if (slotType.startsWith("Special")) return true;
			if ((skillsByType[slotType] ?? []).some((skill) => skill.id === skillId && skill.coopOnly)) return true;
		}
		return false;
	};
	if (checkSkills(pilotSkills, classSkillSlots[pilotRole] ?? [])) return true;
	for (const preset of crew) if (checkSkills(preset.skills, classSkillSlots[preset.role] ?? [])) return true;
	return false;
}
function createEmptyCrewPreset(role, classSkillSlots) {
	return {
		role,
		skills: (classSkillSlots[role] ?? []).map(() => null)
	};
}
function createDefaultShipBuild(ship, classSkillSlots) {
	return {
		shipId: ship.id,
		mode: "pvp",
		guns: ship.gunSlots.map(() => null),
		name: "",
		description: "",
		pilotRole: "Pilot",
		pilotSkills: (classSkillSlots.Pilot ?? []).map(() => null),
		crew: [
			createEmptyCrewPreset(DEFAULT_CREW_ROLES[0], classSkillSlots),
			createEmptyCrewPreset(DEFAULT_CREW_ROLES[1], classSkillSlots),
			createEmptyCrewPreset(DEFAULT_CREW_ROLES[2], classSkillSlots)
		]
	};
}
function sanitizeShipBuild(decoded, ships, guns, classSkillSlots, skillsByType) {
	const fallbackShip = ships.find((s) => s.isStandardShip) ?? ships[0];
	const pilotRole = decoded?.pilotRole === "Gunner" || decoded?.pilotRole === "Engineer" ? decoded.pilotRole : "Pilot";
	if (!fallbackShip) return {
		shipId: 0,
		mode: decoded?.mode ?? "pvp",
		guns: [],
		name: decoded?.name?.slice(0, 80) ?? "",
		description: decoded?.description?.slice(0, 280) ?? "",
		pilotRole,
		pilotSkills: (classSkillSlots[pilotRole] ?? []).map(() => null),
		crew: [
			createEmptyCrewPreset(DEFAULT_CREW_ROLES[0], classSkillSlots),
			createEmptyCrewPreset(DEFAULT_CREW_ROLES[1], classSkillSlots),
			createEmptyCrewPreset(DEFAULT_CREW_ROLES[2], classSkillSlots)
		]
	};
	const ship = (decoded?.shipId !== void 0 ? ships.find((s) => s.id === decoded.shipId) : void 0) ?? fallbackShip;
	const gunsById = new Map(guns.map((g) => [g.id, g]));
	const sanitizedGuns = ship.gunSlots.map((slot, idx) => {
		const candidateId = decoded?.guns?.[idx] ?? null;
		if (candidateId === null) return null;
		const gun = gunsById.get(candidateId);
		return gun && gun.size === slot.size ? gun.id : null;
	});
	const pilotSkills = sanitizeSkillArray(decoded?.pilotSkills, classSkillSlots[pilotRole] ?? [], skillsByType);
	const crew = [
		0,
		1,
		2
	].map((i) => {
		const rawPreset = decoded?.crew?.[i];
		const role = rawPreset?.role === "Gunner" || rawPreset?.role === "Engineer" ? rawPreset.role : DEFAULT_CREW_ROLES[i];
		return {
			role,
			skills: sanitizeSkillArray(rawPreset?.skills, classSkillSlots[role] ?? [], skillsByType)
		};
	});
	const mode = decoded?.mode === "pve" ? "pve" : decoded?.mode === "pvp" ? "pvp" : hasPveSelection(sanitizedGuns, pilotSkills, crew, gunsById, classSkillSlots, skillsByType, pilotRole) ? "pve" : "pvp";
	return {
		shipId: ship.id,
		mode,
		guns: sanitizedGuns,
		name: (decoded?.name ?? "").slice(0, 80),
		description: (decoded?.description ?? "").slice(0, 280),
		pilotRole,
		pilotSkills,
		crew
	};
}
/**
* Projects a gun's 3D horizontal yaw sweep `[facingYaw + minYaw, facingYaw + maxYaw]`
* onto the bow-stern axis for Side View rendering.
*
* - `forwardReach`: max `cos(yaw)` in `[0, 1]` (bow direction, 0°).
* - `aftReach`: max `-cos(yaw)` in `[0, 1]` (stern direction, ±180°).
*/
function computeSideViewReaches(facingYaw, minYaw, maxYaw) {
	const rawStart = facingYaw + Math.min(minYaw, maxYaw);
	const rawEnd = facingYaw + Math.max(minYaw, maxYaw);
	const sweep = rawEnd - rawStart;
	if (!Number.isFinite(rawStart) || !Number.isFinite(rawEnd)) return {
		forwardReach: 0,
		aftReach: 0
	};
	if (sweep >= 360) return {
		forwardReach: 1,
		aftReach: 1
	};
	const toRad = Math.PI / 180;
	let forwardReach = 0;
	let aftReach = 0;
	const considerAngle = (deg) => {
		const c = Math.cos(deg * toRad);
		if (c > forwardReach) forwardReach = c;
		if (-c > aftReach) aftReach = -c;
	};
	considerAngle(rawStart);
	considerAngle(rawEnd);
	const firstMultiple = Math.ceil(rawStart / 180) * 180;
	for (let angle = firstMultiple; angle <= rawEnd; angle += 180) considerAngle(angle);
	const clean = (n) => n < 1e-9 ? 0 : Math.min(1, n);
	return {
		forwardReach: clean(forwardReach),
		aftReach: clean(aftReach)
	};
}
var SAVED_BUILDS_STORAGE_KEY = "goi-library:ship-builds:v1";
function createSavedBuildId() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
	return `build-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
function normalizeSavedBuild(raw) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
	const rec = raw;
	if (typeof rec.encoded !== "string" || !rec.encoded.trim()) return null;
	const decoded = decodeShipBuild(rec.encoded.trim());
	if (!decoded || typeof decoded.shipId !== "number" || decoded.shipId <= 0) return null;
	const id = typeof rec.id === "string" && rec.id.trim().length > 0 ? rec.id.trim() : createSavedBuildId();
	const name = ((typeof rec.name === "string" ? rec.name.trim() : decoded.name?.trim() ?? "") || `Ship #${decoded.shipId} Build`).slice(0, 80);
	const mode = rec.mode === "pve" || rec.mode === "pvp" ? rec.mode : decoded.mode === "pve" ? "pve" : "pvp";
	const versionId = typeof rec.versionId === "number" && Number.isInteger(rec.versionId) && rec.versionId > 0 ? rec.versionId : null;
	const parsedDate = typeof rec.savedAt === "string" && !Number.isNaN(Date.parse(rec.savedAt)) ? new Date(rec.savedAt).toISOString() : (/* @__PURE__ */ new Date()).toISOString();
	return {
		id,
		name,
		shipId: decoded.shipId,
		mode,
		encoded: rec.encoded.trim(),
		versionId,
		savedAt: parsedDate
	};
}
function sortSavedBuilds(builds) {
	return [...builds].sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
}
function createSavedBuildEntry(state, shipName, versionId, now = /* @__PURE__ */ new Date()) {
	const name = (state.name.trim() || `${shipName} Build`).slice(0, 80);
	return {
		id: createSavedBuildId(),
		name,
		shipId: state.shipId,
		mode: state.mode,
		encoded: encodeShipBuild(state),
		versionId,
		savedAt: now.toISOString()
	};
}
function parseSavedBuildsJson(raw) {
	if (!raw || !raw.trim()) return [];
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return [];
	}
	let candidates = [];
	if (Array.isArray(parsed)) candidates = parsed;
	else if (parsed && typeof parsed === "object") {
		const obj = parsed;
		if (Array.isArray(obj.builds)) candidates = obj.builds;
		else if (typeof obj.encoded === "string") candidates = [obj];
	}
	const byId = /* @__PURE__ */ new Map();
	for (const item of candidates) {
		const normalized = normalizeSavedBuild(item);
		if (!normalized) continue;
		const existing = byId.get(normalized.id);
		if (!existing || Date.parse(normalized.savedAt) >= Date.parse(existing.savedAt)) byId.set(normalized.id, normalized);
	}
	return sortSavedBuilds(Array.from(byId.values()));
}
function serializeSavedBuildsExport(builds, now = /* @__PURE__ */ new Date()) {
	const payload = {
		version: 1,
		exportedAt: now.toISOString(),
		builds: sortSavedBuilds(builds)
	};
	return JSON.stringify(payload, null, 2);
}
function parseBuildsImportText(raw, shipNameById, now = /* @__PURE__ */ new Date()) {
	const trimmed = raw.trim();
	if (!trimmed) return {
		builds: [],
		error: "Paste exported JSON, a share link, or a build code first."
	};
	if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
		const parsed = parseSavedBuildsJson(trimmed);
		if (parsed.length > 0) return {
			builds: parsed,
			error: null
		};
		return {
			builds: [],
			error: "No valid builds found in the JSON input."
		};
	}
	let encoded = trimmed;
	let versionId = null;
	if (trimmed.includes("b=")) try {
		const url = trimmed.startsWith("http://") || trimmed.startsWith("https://") ? new URL(trimmed) : new URL(trimmed.startsWith("?") ? `http://localhost/${trimmed}` : `http://localhost${trimmed.startsWith("/") ? "" : "/"}${trimmed}`);
		const bParam = url.searchParams.get("b");
		if (bParam) {
			encoded = bParam;
			const vParam = Number(url.searchParams.get("v"));
			if (Number.isInteger(vParam) && vParam > 0) versionId = vParam;
		}
	} catch {}
	const decoded = decodeShipBuild(encoded);
	if (!decoded || typeof decoded.shipId !== "number" || decoded.shipId <= 0) return {
		builds: [],
		error: "Could not parse input. Provide exported JSON, a Ship Builder link, or a valid build code."
	};
	const fallbackShipName = shipNameById.get(decoded.shipId) ?? `Ship #${decoded.shipId}`;
	const name = (decoded.name?.trim() || `${fallbackShipName} Build`).slice(0, 80);
	return {
		builds: [{
			id: createSavedBuildId(),
			name,
			shipId: decoded.shipId,
			mode: decoded.mode === "pve" ? "pve" : "pvp",
			encoded,
			versionId,
			savedAt: now.toISOString()
		}],
		error: null
	};
}
function mergeSavedBuilds(existing, incoming) {
	const byId = /* @__PURE__ */ new Map();
	for (const item of existing) byId.set(item.id, item);
	let added = 0;
	let updated = 0;
	for (const item of incoming) {
		if (byId.has(item.id)) updated++;
		else added++;
		byId.set(item.id, item);
	}
	return {
		merged: sortSavedBuilds(Array.from(byId.values())),
		added,
		updated
	};
}
export { truncateEmbedText as _, createEmptyCrewPreset as a, wrapEmbedLines as b, encodeShipBuild as c, mergeSavedBuilds as d, parseBuildsImportText as f, sortSkillSlots as g, serializeSavedBuildsExport as h, createDefaultShipBuild as i, formatGunSize as l, sanitizeShipBuild as m, SAVED_BUILDS_STORAGE_KEY as n, createSavedBuildEntry as o, parseSavedBuildsJson as p, computeSideViewReaches as r, decodeShipBuild as s, DEFAULT_CLASS_SKILL_SLOTS as t, hasPveSelection as u, willDescriptionFitInEmbed as v, willTitleFitInEmbed as y };

//# sourceMappingURL=ship-builder.js.map