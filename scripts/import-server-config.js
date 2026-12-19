import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

function parseArgs(argv) {
	const args = {
		file: null,
		url: 'http://localhost:5173/api/server-config',
		label: null,
		date: null,
		submitterId: null,
		apiKey: process.env.DATAKIT_API_KEY || null,
	};

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === '--url' && i + 1 < argv.length) {
			args.url = argv[++i];
		} else if (arg === '--label' && i + 1 < argv.length) {
			args.label = argv[++i];
		} else if (arg === '--date' && i + 1 < argv.length) {
			args.date = argv[++i];
		} else if (arg === '--submitter-id' && i + 1 < argv.length) {
			args.submitterId = argv[++i];
		} else if (arg === '--api-key' && i + 1 < argv.length) {
			args.apiKey = argv[++i];
		} else if (!arg.startsWith('--') && !args.file) {
			args.file = arg;
		} else {
			console.error(`Unknown or incomplete argument: ${arg}`);
			process.exit(1);
		}
	}

	if (!args.file) {
		console.error(
			'Usage: node scripts/import-server-config.js <path-to-json> [--url <endpoint>] [--label <text>] [--date <iso-date>] [--submitter-id <int>] [--api-key <key>]',
		);
		process.exit(1);
	}

	return args;
}

const args = parseArgs(process.argv.slice(2));
const filePath = resolve(process.cwd(), args.file);
const rawBytes = readFileSync(filePath);
const gzipped = gzipSync(rawBytes);

const headers = {
	'Content-Type': 'application/json',
	'Content-Encoding': 'gzip',
};
if (args.label) headers['X-Label'] = args.label;
if (args.date) headers['X-Seen-At'] = args.date;
if (args.submitterId) headers['X-Submitter-Id'] = args.submitterId;
if (args.apiKey) headers['X-Api-Key'] = args.apiKey;

console.log(
	`Uploading ${filePath} (${rawBytes.length} bytes -> ${gzipped.length} bytes gzipped) to ${args.url}...`,
);

const response = await fetch(args.url, {
	method: 'POST',
	headers,
	body: gzipped,
});

const text = await response.text();
console.log(`Status: ${response.status}`);
console.log(text);

if (!response.ok) {
	process.exit(1);
}
