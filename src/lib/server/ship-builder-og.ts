import { deflateSync } from 'node:zlib';
import {
	DEFAULT_CLASS_SKILL_SLOTS,
	type AvatarClass,
	type ShipBuilderGun,
	type ShipBuildState,
} from '#lib/ship-builder.ts';
import type { ShipModelView } from './server-config/ship-models.ts';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

const GUN_COLORS = [
	'#e11d48',
	'#2563eb',
	'#16a34a',
	'#d97706',
	'#9333ea',
	'#0891b2',
	'#ea580c',
	'#db2777',
] as const;

const AUTO_CEILINGS = [500, 750, 1000, 1500, 2000, 2500, 3000];

const shipAssetUrls = import.meta.glob<string>('#lib/assets/ships/*.webp', {
	eager: true,
	query: '?url',
	import: 'default',
});
const gunLightAssetUrls = import.meta.glob<string>('#lib/assets/items/guns-light/*.webp', {
	eager: true,
	query: '?url',
	import: 'default',
});
const gunHeavyAssetUrls = import.meta.glob<string>('#lib/assets/items/guns-heavy/*.webp', {
	eager: true,
	query: '?url',
	import: 'default',
});
const skillAssetUrls = import.meta.glob<string>('#lib/assets/items/equipment/*.png', {
	eager: true,
	query: '?url',
	import: 'default',
});

const CRC32_TABLE = (() => {
	const table = new Uint32Array(256);
	for (let i = 0; i < 256; i++) {
		let c = i;
		for (let k = 0; k < 8; k++) {
			c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		}
		table[i] = c >>> 0;
	}
	return table;
})();

function crc32(buf: Uint8Array): number {
	let c = 0xffffffff;
	for (let i = 0; i < buf.length; i++) {
		c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
	}
	return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
	const typeBuf = Buffer.from(type, 'ascii');
	const lenBuf = Buffer.alloc(4);
	lenBuf.writeUInt32BE(data.length, 0);
	const crcInput = Buffer.concat([typeBuf, data]);
	const crcBuf = Buffer.alloc(4);
	crcBuf.writeUInt32BE(crc32(crcInput), 0);
	return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function rgbaToPng(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number): Buffer {
	const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(width, 0);
	ihdr.writeUInt32BE(height, 4);
	ihdr[8] = 8; // bit depth
	ihdr[9] = 6; // RGBA
	ihdr[10] = 0; // compression
	ihdr[11] = 0; // filter
	ihdr[12] = 0; // interlace

	const stride = width * 4;
	const raw = Buffer.alloc((stride + 1) * height);
	for (let y = 0; y < height; y++) {
		const rowStart = y * (stride + 1);
		raw[rowStart] = 0; // filter type None
		const srcStart = y * stride;
		raw.set(rgba.subarray(srcStart, srcStart + stride), rowStart + 1);
	}

	const idat = deflateSync(raw);
	return Buffer.concat([
		signature,
		pngChunk('IHDR', ihdr),
		pngChunk('IDAT', idat),
		pngChunk('IEND', Buffer.alloc(0)),
	]);
}

export function downsampleRgbaArea(
	src: Uint8Array | Uint8ClampedArray,
	srcW: number,
	srcH: number,
	dstW: number,
	dstH: number,
): Uint8Array {
	const dst = new Uint8Array(dstW * dstH * 4);
	const scaleX = srcW / dstW;
	const scaleY = srcH / dstH;

	for (let dy = 0; dy < dstH; dy++) {
		const sy0 = dy * scaleY;
		const sy1 = (dy + 1) * scaleY;
		const iy0 = Math.floor(sy0);
		const iy1 = Math.min(srcH, Math.ceil(sy1));

		for (let dx = 0; dx < dstW; dx++) {
			const sx0 = dx * scaleX;
			const sx1 = (dx + 1) * scaleX;
			const ix0 = Math.floor(sx0);
			const ix1 = Math.min(srcW, Math.ceil(sx1));

			let rSum = 0;
			let gSum = 0;
			let bSum = 0;
			let aSum = 0;
			let wSum = 0;

			for (let sy = iy0; sy < iy1; sy++) {
				const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
				if (wy <= 0) continue;
				const rowOffset = sy * srcW * 4;
				for (let sx = ix0; sx < ix1; sx++) {
					const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
					if (wx <= 0) continue;
					const w = wx * wy;
					const idx = rowOffset + sx * 4;
					const a = src[idx + 3] / 255;
					rSum += src[idx] * a * w;
					gSum += src[idx + 1] * a * w;
					bSum += src[idx + 2] * a * w;
					aSum += a * w;
					wSum += w;
				}
			}

			const outIdx = (dy * dstW + dx) * 4;
			if (wSum > 0 && aSum > 0) {
				dst[outIdx] = Math.round(rSum / aSum);
				dst[outIdx + 1] = Math.round(gSum / aSum);
				dst[outIdx + 2] = Math.round(bSum / aSum);
				dst[outIdx + 3] = Math.round((aSum / wSum) * 255);
			}
		}
	}

	return dst;
}

function escapeXml(str: string): string {
	return str
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

function truncateText(str: string, maxLen: number): string {
	const cleaned = str.replace(/\s+/g, ' ').trim();
	if (cleaned.length <= maxLen) return cleaned;
	return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

function wrapLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
	const cleaned = text.replace(/\s+/g, ' ').trim();
	if (!cleaned) return [];
	const words = cleaned.split(' ');
	const lines: string[] = [];
	let current = '';

	for (const word of words) {
		const candidate = current ? `${current} ${word}` : word;
		if (candidate.length <= maxCharsPerLine) {
			current = candidate;
		} else {
			if (current) {
				lines.push(current);
				if (lines.length === maxLines) {
					lines[maxLines - 1] = truncateText(`${lines[maxLines - 1]} ${word}`, maxCharsPerLine);
					return lines;
				}
			}
			current = word.length > maxCharsPerLine ? truncateText(word, maxCharsPerLine) : word;
		}
	}
	if (current && lines.length < maxLines) {
		lines.push(current);
	}
	return lines;
}

function topDirVector(deg: number): { dx: number; dy: number } {
	const rad = (deg * Math.PI) / 180;
	return { dx: Math.sin(rad), dy: -Math.cos(rad) };
}

function buildTopArcPath(
	cx: number,
	cy: number,
	facingYaw: number,
	minYaw: number,
	maxYaw: number,
	radius: number,
): string {
	const startVec = topDirVector(facingYaw + minYaw);
	const endVec = topDirVector(facingYaw + maxYaw);
	const x1 = cx + startVec.dx * radius;
	const y1 = cy + startVec.dy * radius;
	const x2 = cx + endVec.dx * radius;
	const y2 = cy + endVec.dy * radius;
	const largeArc = maxYaw - minYaw > 180 ? 1 : 0;
	return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

function buildArrow(
	gx: number,
	gy: number,
	dx: number,
	dy: number,
	length: number,
): { lineX: number; lineY: number; headPoints: string } {
	const tipX = gx + dx * length;
	const tipY = gy + dy * length;
	const baseLen = Math.max(0, length - 7);
	const baseX = gx + dx * baseLen;
	const baseY = gy + dy * baseLen;
	const perpX = -dy * 4;
	const perpY = dx * 4;
	const headPoints = `${tipX.toFixed(2)},${tipY.toFixed(2)} ${(baseX + perpX).toFixed(2)},${(baseY + perpY).toFixed(2)} ${(baseX - perpX).toFixed(2)},${(baseY - perpY).toFixed(2)}`;
	return { lineX: baseX, lineY: baseY, headPoints };
}

export interface OgIconDataUris {
	ship?: string;
	guns?: Record<number, string>;
	skills?: Record<number, string>;
}

export interface BuildShipBuilderOgSvgOptions {
	ship: ShipModelView;
	build: ShipBuildState;
	guns: ShipBuilderGun[];
	versionId?: number | null;
	classSkillSlots?: Record<AvatarClass, string[]>;
	icons?: OgIconDataUris;
}

export function buildShipBuilderOgSvg(opts: BuildShipBuilderOgSvgOptions): string {
	const {
		ship,
		build,
		guns,
		versionId = null,
		classSkillSlots = DEFAULT_CLASS_SKILL_SLOTS,
		icons,
	} = opts;
	const gunsById = new Map(guns.map((g) => [g.id, g]));
	const equippedGuns = ship.gunSlots.map((_, idx) => {
		const gunId = build.guns[idx] ?? null;
		return gunId !== null ? (gunsById.get(gunId) ?? null) : null;
	});

	const titleText = truncateText(build.name.trim() || `${ship.nameEn} Build`, 28);
	const descLines = wrapLines(build.description, 52, 2);

	// Header: ship icon + title + ship name + description
	const shipBoxX = 56;
	const shipBoxY = 50;
	const shipBoxSize = 96;
	const shipIconSvg = icons?.ship
		? `<image href="${icons.ship}" x="${shipBoxX + 6}" y="${shipBoxY + 6}" width="${shipBoxSize - 12}" height="${shipBoxSize - 12}" preserveAspectRatio="xMidYMid meet" />`
		: `<text x="${shipBoxX + shipBoxSize / 2}" y="${shipBoxY + shipBoxSize / 2 + 5}" text-anchor="middle" font-family="DejaVu Sans" font-size="13" font-weight="700" fill="#7d735c">SHIP</text>`;

	const descriptionSvg = descLines
		.map(
			(line, i) =>
				`<text x="168" y="${144 + i * 18}" font-family="DejaVu Sans" font-size="13" fill="#cfc3a0">${escapeXml(line)}</text>`,
		)
		.join('\n\t');

	// Gun Loadout: single horizontal row of gun icons + numbered colored markers
	const gunRowX = 56;
	const gunRowWidth = 580;
	const gunCount = Math.max(1, ship.gunSlots.length);
	const gunGap = ship.gunSlots.length > 6 ? 8 : 10;
	const gunTileSize = Math.min(80, Math.floor((gunRowWidth - (gunCount - 1) * gunGap) / gunCount));
	const gunRowY = 204;

	const gunTilesSvg = ship.gunSlots
		.map((slot, idx) => {
			const tileX = gunRowX + idx * (gunTileSize + gunGap);
			const color = GUN_COLORS[idx % GUN_COLORS.length];
			const gun = equippedGuns[idx] ?? null;
			const gunIconUri = gun ? icons?.guns?.[gun.id] : undefined;
			const isEquipped = gun !== null;
			const pad = 6;
			const imgSize = gunTileSize - pad * 2;
			const badgeR = 10;
			const badgeCx = tileX + 11;
			const badgeCy = gunRowY + 11;

			return `
		<g>
			<rect x="${tileX}" y="${gunRowY}" width="${gunTileSize}" height="${gunTileSize}" rx="8" fill="${isEquipped ? '#170c0b' : '#111111'}" stroke="${isEquipped ? color : '#b79d62'}" stroke-opacity="${isEquipped ? '0.65' : '0.25'}" stroke-width="${isEquipped ? '1.5' : '1'}" ${isEquipped ? '' : 'stroke-dasharray="4 3"'} />
			${
				gunIconUri
					? `<image href="${gunIconUri}" x="${tileX + pad}" y="${gunRowY + pad}" width="${imgSize}" height="${imgSize}" preserveAspectRatio="xMidYMid meet" />`
					: ''
			}
			<circle cx="${badgeCx}" cy="${badgeCy}" r="${badgeR}" fill="${color}" stroke="#ffffff" stroke-width="1.25" />
			<text x="${badgeCx}" y="${badgeCy + 4}" text-anchor="middle" font-family="DejaVu Sans" font-size="11" font-weight="700" fill="#ffffff">${idx + 1}</text>
		</g>`;
		})
		.join('');

	// Crew Loadouts: 4 rows (Pilot + Crew 1..3), icons only for equipment
	const crewRows: Array<{
		label: string;
		sublabel: string;
		slotTypes: string[];
		skills: Array<number | null>;
	}> = [
		{
			label: 'Pilot',
			sublabel: 'Recommended',
			slotTypes: classSkillSlots.Pilot ?? [],
			skills: build.pilotSkills,
		},
		...build.crew.map((preset, idx) => ({
			label: preset.role,
			sublabel: `Crew ${idx + 1}`,
			slotTypes: classSkillSlots[preset.role] ?? [],
			skills: preset.skills,
		})),
	];

	const crewStartY = 342;
	const crewRowStep = 62;
	const crewIconsX = 184;
	const crewIconsAvailW = 452;

	const crewRowsSvg = crewRows
		.map((row, rIdx) => {
			const rowY = crewStartY + rIdx * crewRowStep;
			const slotCount = Math.max(1, row.slotTypes.length);
			const sGap = 8;
			const sTile = Math.min(54, Math.floor((crewIconsAvailW - (slotCount - 1) * sGap) / slotCount));
			const sPad = 4;

			const tilesSvg = row.slotTypes
				.map((_, sIdx) => {
					const tx = crewIconsX + sIdx * (sTile + sGap);
					const skillId = row.skills[sIdx] ?? null;
					const skillIconUri = skillId !== null ? icons?.skills?.[skillId] : undefined;
					const hasSkill = skillId !== null;
					return `
			<rect x="${tx}" y="${rowY}" width="${sTile}" height="${sTile}" rx="7" fill="${hasSkill ? '#1c1b18' : '#111111'}" stroke="#b79d62" stroke-opacity="${hasSkill ? '0.45' : '0.2'}" stroke-width="1" ${hasSkill ? '' : 'stroke-dasharray="3 3"'} />
			${
				skillIconUri
					? `<image href="${skillIconUri}" x="${tx + sPad}" y="${rowY + sPad}" width="${sTile - sPad * 2}" height="${sTile - sPad * 2}" preserveAspectRatio="xMidYMid meet" />`
					: ''
			}`;
				})
				.join('');

			return `
		<g>
			<text x="56" y="${rowY + 24}" font-family="DejaVu Sans" font-size="16" font-weight="700" fill="#f3e6be">${escapeXml(row.label)}</text>
			<text x="56" y="${rowY + 41}" font-family="DejaVu Sans" font-size="11" fill="#9a8d6c">${escapeXml(row.sublabel)}</text>
			${tilesSvg}
		</g>`;
		})
		.join('');

	// Right panel: Top-View Gun Arc & Range Diagram
	const panelX = 664;
	const panelY = 70;
	const panelSize = 492;
	const diagCx = panelX + panelSize / 2;
	const diagCy = panelY + panelSize / 2;
	const maxRadius = 200;
	const hullHalfMax = 42;

	let maxEquippedRange = 0;
	for (const gun of equippedGuns) {
		if (gun && gun.range > maxEquippedRange) maxEquippedRange = gun.range;
	}
	const displayMaxRange =
		maxEquippedRange <= 0
			? 1000
			: (AUTO_CEILINGS.find((c) => c >= maxEquippedRange) ?? Math.ceil(maxEquippedRange / 500) * 500);
	const rangeToPx = maxRadius / displayMaxRange;

	const ringsSvg = [0.25, 0.5, 0.75, 1]
		.map((frac) => {
			const r = maxRadius * frac;
			const label = `${Math.round(displayMaxRange * frac)}m`;
			return `
		<circle cx="${diagCx}" cy="${diagCy}" r="${r.toFixed(1)}" fill="none" stroke="#e8d8a6" stroke-opacity="0.16" stroke-dasharray="4 4" />
		<text x="${diagCx + 5}" y="${(diagCy - r + 12).toFixed(1)}" font-family="DejaVu Sans" font-size="11" fill="#e8d8a6" fill-opacity="0.55">${label}</text>`;
		})
		.join('');

	let maxAbsX = ship.extentsX > 0 ? ship.extentsX : 0;
	let maxAbsZ = ship.extentsZ > 0 ? ship.extentsZ : 0;
	for (const slot of ship.gunSlots) {
		maxAbsX = Math.max(maxAbsX, Math.abs(slot.positionX));
		maxAbsZ = Math.max(maxAbsZ, Math.abs(slot.positionZ));
	}
	const maxCoord = Math.max(maxAbsX, maxAbsZ, 1);
	const hullScale = hullHalfMax / maxCoord;
	const rawHalfW = (ship.extentsX > 0 ? ship.extentsX : maxAbsX * 0.65) * hullScale;
	const rawHalfL = (ship.extentsZ > 0 ? ship.extentsZ : maxAbsZ * 0.85) * hullScale;
	const halfW = Math.max(12, Math.min(hullHalfMax, rawHalfW));
	const halfL = Math.max(20, Math.min(hullHalfMax, rawHalfL));

	const hullPoints = [
		`${diagCx},${(diagCy - halfL).toFixed(2)}`,
		`${(diagCx + halfW * 0.85).toFixed(2)},${(diagCy - halfL * 0.45).toFixed(2)}`,
		`${(diagCx + halfW).toFixed(2)},${(diagCy + halfL * 0.25).toFixed(2)}`,
		`${(diagCx + halfW * 0.65).toFixed(2)},${(diagCy + halfL).toFixed(2)}`,
		`${diagCx},${(diagCy + halfL * 0.92).toFixed(2)}`,
		`${(diagCx - halfW * 0.65).toFixed(2)},${(diagCy + halfL).toFixed(2)}`,
		`${(diagCx - halfW).toFixed(2)},${(diagCy + halfL * 0.25).toFixed(2)}`,
		`${(diagCx - halfW * 0.85).toFixed(2)},${(diagCy - halfL * 0.45).toFixed(2)}`,
	].join(' ');

	const arcsSvgParts: string[] = [];
	const markersSvgParts: string[] = [];

	ship.gunSlots.forEach((slot, idx) => {
		const gx = diagCx + slot.positionX * hullScale;
		const gy = diagCy - slot.positionZ * hullScale;
		const color = GUN_COLORS[idx % GUN_COLORS.length];
		const gun = equippedGuns[idx] ?? null;
		const facingDir = topDirVector(slot.facingYaw);

		if (gun) {
			const sweep = gun.maxYaw - gun.minYaw;
			const radius = Math.max(14, gun.range * rangeToPx);
			if (sweep >= 360) {
				arcsSvgParts.push(
					`<circle cx="${gx.toFixed(2)}" cy="${gy.toFixed(2)}" r="${radius.toFixed(2)}" fill="${color}" fill-opacity="0.2" stroke="${color}" stroke-opacity="0.85" stroke-width="1.5" />`,
				);
			} else if (sweep > 0) {
				const d = buildTopArcPath(gx, gy, slot.facingYaw, gun.minYaw, gun.maxYaw, radius);
				arcsSvgParts.push(
					`<path d="${d}" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-opacity="0.85" stroke-width="1.5" />`,
				);
			}
			const clX = gx + facingDir.dx * radius;
			const clY = gy + facingDir.dy * radius;
			arcsSvgParts.push(
				`<line x1="${gx.toFixed(2)}" y1="${gy.toFixed(2)}" x2="${clX.toFixed(2)}" y2="${clY.toFixed(2)}" stroke="${color}" stroke-opacity="0.7" stroke-width="1.2" stroke-dasharray="4 3" />`,
			);
		} else {
			const arrow = buildArrow(gx, gy, facingDir.dx, facingDir.dy, 26);
			arcsSvgParts.push(
				`<line x1="${gx.toFixed(2)}" y1="${gy.toFixed(2)}" x2="${arrow.lineX.toFixed(2)}" y2="${arrow.lineY.toFixed(2)}" stroke="${color}" stroke-opacity="0.85" stroke-width="2" />`,
			);
			arcsSvgParts.push(
				`<polygon points="${arrow.headPoints}" fill="${color}" fill-opacity="0.85" />`,
			);
		}

		markersSvgParts.push(
			`<circle cx="${gx.toFixed(2)}" cy="${gy.toFixed(2)}" r="10" fill="${color}" stroke="#ffffff" stroke-width="1.5" />`,
		);
		markersSvgParts.push(
			`<text x="${gx.toFixed(2)}" y="${(gy + 4).toFixed(2)}" text-anchor="middle" font-family="DejaVu Sans" font-size="11" font-weight="700" fill="#ffffff">${idx + 1}</text>`,
		);
	});

	const diagramCaption = `${versionId !== null ? `v${versionId} · ` : ''}Top View · Max Ring ${displayMaxRange.toLocaleString()}m`;

	return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}">
	<defs>
		<clipPath id="diag-clip">
			<rect x="${panelX}" y="${panelY}" width="${panelSize}" height="${panelSize}" rx="12" />
		</clipPath>
	</defs>

	<rect x="0" y="0" width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="#0a0a0a" />
	<rect x="20" y="20" width="${OG_WIDTH - 40}" height="${OG_HEIGHT - 40}" rx="16" fill="#141414" stroke="#b79d62" stroke-opacity="0.35" stroke-width="2" />
	<rect x="20" y="20" width="8" height="${OG_HEIGHT - 40}" rx="4" fill="#b79d62" />

	<!-- Header -->
	<rect x="${shipBoxX}" y="${shipBoxY}" width="${shipBoxSize}" height="${shipBoxSize}" rx="10" fill="#0f0f0f" stroke="#b79d62" stroke-opacity="0.35" stroke-width="1.5" />
	${shipIconSvg}
	<text x="168" y="66" font-family="DejaVu Sans" font-size="11" font-weight="700" fill="#b79d62" letter-spacing="1.6">GUNS OF ICARUS LIBRARY · SHIP BUILDER</text>
	<text x="168" y="98" font-family="DejaVu Sans" font-size="26" font-weight="700" fill="#f3e6be">${escapeXml(titleText)}</text>
	<text x="168" y="121" font-family="DejaVu Sans" font-size="15" font-weight="700" fill="#b79d62">${escapeXml(ship.nameEn)}</text>
	${descriptionSvg}

	<!-- Gun Loadout (Single Row, Icons + Numbered Markers) -->
	<line x1="56" y1="176" x2="636" y2="176" stroke="#b79d62" stroke-opacity="0.22" stroke-width="1" />
	<text x="56" y="194" font-family="DejaVu Sans" font-size="12" font-weight="700" fill="#b79d62" letter-spacing="1.2">GUN LOADOUT</text>
	${gunTilesSvg}

	<!-- Crew Loadouts (One Row per Crew, Equipment Icons Only) -->
	<line x1="56" y1="306" x2="636" y2="306" stroke="#b79d62" stroke-opacity="0.22" stroke-width="1" />
	<text x="56" y="328" font-family="DejaVu Sans" font-size="12" font-weight="700" fill="#b79d62" letter-spacing="1.2">CREW LOADOUTS</text>
	${crewRowsSvg}

	<!-- Right Panel: Top-View Gun Arc & Range Diagram -->
	<text x="${panelX + panelSize}" y="58" text-anchor="end" font-family="DejaVu Sans" font-size="12" fill="#9a8d6c">${escapeXml(diagramCaption)}</text>
	<rect x="${panelX}" y="${panelY}" width="${panelSize}" height="${panelSize}" rx="12" fill="#0f0f0f" stroke="#b79d62" stroke-opacity="0.28" stroke-width="1.5" />
	${ringsSvg}
	<line x1="${diagCx}" y1="${panelY + 26}" x2="${diagCx}" y2="${panelY + panelSize - 26}" stroke="#e8d8a6" stroke-opacity="0.14" />
	<line x1="${panelX + 26}" y1="${diagCy}" x2="${panelX + panelSize - 26}" y2="${diagCy}" stroke="#e8d8a6" stroke-opacity="0.14" />
	<text x="${diagCx}" y="${panelY + 20}" text-anchor="middle" font-family="DejaVu Sans" font-size="12" font-weight="700" fill="#e8d8a6" fill-opacity="0.7" letter-spacing="1.5">BOW</text>
	<text x="${diagCx}" y="${panelY + panelSize - 10}" text-anchor="middle" font-family="DejaVu Sans" font-size="11" font-weight="700" fill="#e8d8a6" fill-opacity="0.5" letter-spacing="1.5">STERN</text>
	<text x="${panelX + 12}" y="${diagCy + 4}" text-anchor="start" font-family="DejaVu Sans" font-size="11" font-weight="700" fill="#e8d8a6" fill-opacity="0.5">PORT</text>
	<text x="${panelX + panelSize - 12}" y="${diagCy + 4}" text-anchor="end" font-family="DejaVu Sans" font-size="11" font-weight="700" fill="#e8d8a6" fill-opacity="0.5">STBD</text>

	<g clip-path="url(#diag-clip)">
		${arcsSvgParts.join('\n\t\t')}
	</g>

	<polygon points="${hullPoints}" fill="#e8d8a6" fill-opacity="0.14" stroke="#e8d8a6" stroke-opacity="0.6" stroke-width="1.75" />
	${markersSvgParts.join('\n\t')}
</svg>`;
}

const iconDataUriCache = new Map<string, string>();
let webpInitPromise: Promise<(buf: ArrayBuffer) => Promise<{ data: Uint8ClampedArray; width: number; height: number }>> | null = null;

function ensureImageDataPolyfill() {
	if (typeof globalThis.ImageData !== 'undefined') return;
	class NodeImageData {
		data: Uint8ClampedArray;
		width: number;
		height: number;
		constructor(data: Uint8ClampedArray, width: number, height?: number) {
			this.data = data;
			this.width = width;
			this.height = height ?? Math.floor(data.length / (4 * width));
		}
	}
	(globalThis as Record<string, unknown>).ImageData = NodeImageData;
}

async function ensureWebpDecoder() {
	if (!webpInitPromise) {
		webpInitPromise = (async () => {
			ensureImageDataPolyfill();
			const [{ read }, webpDecodeMod, webpWasmUrlMod] = await Promise.all([
				import('$app/server'),
				import('@jsquash/webp/decode.js'),
				import('@jsquash/webp/codec/dec/webp_dec.wasm?url'),
			]);
			const wasmBytes = await read(webpWasmUrlMod.default).arrayBuffer();
			const wasmModule = await WebAssembly.compile(wasmBytes);
			await webpDecodeMod.init(wasmModule);
			return webpDecodeMod.default;
		})().catch((err) => {
			webpInitPromise = null;
			throw err;
		});
	}
	return webpInitPromise;
}

async function loadPngDataUri(assetUrl: string): Promise<string> {
	const cached = iconDataUriCache.get(assetUrl);
	if (cached) return cached;
	const { read } = await import('$app/server');
	const bytes = new Uint8Array(await read(assetUrl).arrayBuffer());
	const dataUri = `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`;
	iconDataUriCache.set(assetUrl, dataUri);
	return dataUri;
}

async function loadWebpAsPngDataUri(assetUrl: string, targetSize: number): Promise<string> {
	const cacheKey = `${assetUrl}@${targetSize}`;
	const cached = iconDataUriCache.get(cacheKey);
	if (cached) return cached;
	const [{ read }, decodeWebp] = await Promise.all([import('$app/server'), ensureWebpDecoder()]);
	const webpBuffer = await read(assetUrl).arrayBuffer();
	const imageData = await decodeWebp(webpBuffer);
	let pixels: Uint8Array | Uint8ClampedArray = imageData.data;
	let outW = imageData.width;
	let outH = imageData.height;
	if (outW > targetSize || outH > targetSize) {
		const ratio = Math.min(targetSize / outW, targetSize / outH);
		outW = Math.max(1, Math.round(outW * ratio));
		outH = Math.max(1, Math.round(outH * ratio));
		pixels = downsampleRgbaArea(imageData.data, imageData.width, imageData.height, outW, outH);
	}
	const pngBuffer = rgbaToPng(pixels, outW, outH);
	const dataUri = `data:image/png;base64,${pngBuffer.toString('base64')}`;
	iconDataUriCache.set(cacheKey, dataUri);
	return dataUri;
}

export async function resolveOgIconDataUris(
	ship: ShipModelView,
	build: ShipBuildState,
	guns: ShipBuilderGun[],
): Promise<OgIconDataUris> {
	const gunsById = new Map(guns.map((g) => [g.id, g]));
	const icons: OgIconDataUris = { guns: {}, skills: {} };
	const tasks: Array<Promise<void>> = [];

	const gunCount = Math.max(1, ship.gunSlots.length);
	const gunGap = ship.gunSlots.length > 6 ? 8 : 10;
	const gunTileSize = Math.min(80, Math.floor((580 - (gunCount - 1) * gunGap) / gunCount));
	const gunImgSize = Math.max(1, gunTileSize - 12);

	const shipUrl = shipAssetUrls[`/src/lib/assets/ships/${ship.nameEn.toLowerCase()}.webp`];
	if (shipUrl) {
		tasks.push(
			loadWebpAsPngDataUri(shipUrl, 84)
				.then((uri) => {
					icons.ship = uri;
				})
				.catch(() => {}),
		);
	}

	const seenGunIds = new Set<number>();
	for (const gunId of build.guns) {
		if (gunId === null || seenGunIds.has(gunId)) continue;
		seenGunIds.add(gunId);
		const gun = gunsById.get(gunId);
		if (!gun) continue;
		const lightKey = `/src/lib/assets/items/guns-light/item${gun.id}.webp`;
		const heavyKey = `/src/lib/assets/items/guns-heavy/item${gun.id}.webp`;
		const url =
			gun.size === 'MEDIUM'
				? (gunHeavyAssetUrls[heavyKey] ?? gunLightAssetUrls[lightKey])
				: (gunLightAssetUrls[lightKey] ?? gunHeavyAssetUrls[heavyKey]);
		if (!url) continue;
		tasks.push(
			loadWebpAsPngDataUri(url, gunImgSize)
				.then((uri) => {
					icons.guns![gun.id] = uri;
				})
				.catch(() => {}),
		);
	}

	const seenSkillIds = new Set<number>();
	const allSkillIds = [
		...build.pilotSkills,
		...build.crew.flatMap((preset) => preset.skills),
	];
	for (const skillId of allSkillIds) {
		if (skillId === null || seenSkillIds.has(skillId)) continue;
		seenSkillIds.add(skillId);
		const url = skillAssetUrls[`/src/lib/assets/items/equipment/skill${skillId}.png`];
		if (!url) continue;
		tasks.push(
			loadPngDataUri(url)
				.then((uri) => {
					icons.skills![skillId] = uri;
				})
				.catch(() => {}),
		);
	}

	await Promise.all(tasks);
	return icons;
}

let wasmInitPromise: Promise<{
	Resvg: typeof import('@resvg/resvg-wasm').Resvg;
	fontBuffers: Uint8Array[];
}> | null = null;

async function ensureResvgInitialized() {
	if (!wasmInitPromise) {
		wasmInitPromise = (async () => {
			const [{ read }, resvgModule, wasmUrlMod, regularFontUrlMod, boldFontUrlMod] =
				await Promise.all([
					import('$app/server'),
					import('@resvg/resvg-wasm'),
					import('@resvg/resvg-wasm/index_bg.wasm?url'),
					import('dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url'),
					import('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url'),
				]);

			const [wasmBytes, regularFontBytes, boldFontBytes] = await Promise.all([
				read(wasmUrlMod.default).arrayBuffer(),
				read(regularFontUrlMod.default).arrayBuffer(),
				read(boldFontUrlMod.default).arrayBuffer(),
			]);

			await resvgModule.initWasm(wasmBytes);
			return {
				Resvg: resvgModule.Resvg,
				fontBuffers: [new Uint8Array(regularFontBytes), new Uint8Array(boldFontBytes)],
			};
		})().catch((err) => {
			wasmInitPromise = null;
			throw err;
		});
	}
	return wasmInitPromise;
}

export async function renderShipBuilderOgPng(svg: string): Promise<Uint8Array> {
	const { Resvg, fontBuffers } = await ensureResvgInitialized();
	const resvg = new Resvg(svg, {
		fitTo: { mode: 'width', value: OG_WIDTH },
		font: {
			fontBuffers,
			loadSystemFonts: false,
			defaultFontFamily: 'DejaVu Sans',
		},
	});
	return resvg.render().asPng();
}
