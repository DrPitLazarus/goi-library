import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SKIP_BUILD = process.argv.includes('--skip-build');
const DRY_RUN = process.argv.includes('--dry-run');
const DEPLOY_REMOTE = process.env.DEPLOY_REMOTE || 'origin';
const DEPLOY_BRANCH = process.env.DEPLOY_BRANCH || 'deploy';

function run(cmd, args, options = {}) {
	return execFileSync(cmd, args, {
		stdio: 'inherit',
		...options,
	});
}

function capture(cmd, args, options = {}) {
	return execFileSync(cmd, args, {
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'pipe'],
		...options,
	}).trim();
}

function tryCapture(cmd, args) {
	try {
		return capture(cmd, args);
	} catch {
		return '';
	}
}

const rootDir = process.cwd();

if (!SKIP_BUILD) {
	console.log('Building production bundle (pnpm run build)...');
	run('pnpm', ['run', 'build'], { cwd: rootDir, shell: process.platform === 'win32' });
}

const buildDir = path.join(rootDir, 'build');
const buildEntry = path.join(buildDir, 'index.js');
const packageJsonPath = path.join(rootDir, 'package.json');
const dockerfilePath = path.join(rootDir, 'Dockerfile');

for (const requiredPath of [buildEntry, packageJsonPath, dockerfilePath]) {
	if (!fs.existsSync(requiredPath)) {
		console.error(`Missing required file: ${requiredPath}`);
		process.exit(1);
	}
}

const remoteUrl = capture('git', ['remote', 'get-url', DEPLOY_REMOTE], { cwd: rootDir });
const shortSha = tryCapture('git', ['rev-parse', '--short', 'HEAD']) || 'unknown';
const sourceBranch = tryCapture('git', ['rev-parse', '--abbrev-ref', 'HEAD']) || 'unknown';
const gitUserName = tryCapture('git', ['config', 'user.name']);
const gitUserEmail = tryCapture('git', ['config', 'user.email']);

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'goi-deploy-'));

try {
	console.log(`Staging build artifacts in ${tempDir}...`);
	fs.cpSync(buildDir, path.join(tempDir, 'build'), { recursive: true });
	fs.copyFileSync(packageJsonPath, path.join(tempDir, 'package.json'));
	fs.copyFileSync(dockerfilePath, path.join(tempDir, 'Dockerfile'));

	run('git', ['init', '-b', DEPLOY_BRANCH], { cwd: tempDir });
	run('git', ['config', 'core.autocrlf', 'false'], { cwd: tempDir });
	if (gitUserName) run('git', ['config', 'user.name', gitUserName], { cwd: tempDir });
	if (gitUserEmail) run('git', ['config', 'user.email', gitUserEmail], { cwd: tempDir });

	run('git', ['add', '-A'], { cwd: tempDir });
	const timestamp = new Date().toISOString();
	const commitMsg = `Deploy ${sourceBranch}@${shortSha} (${timestamp})`;
	run('git', ['commit', '-m', commitMsg], { cwd: tempDir });

	if (DRY_RUN) {
		console.log(`[dry-run] Skipping push to ${remoteUrl} (${DEPLOY_BRANCH}).`);
	} else {
		console.log(`Force-pushing ${DEPLOY_BRANCH} to ${DEPLOY_REMOTE} (${remoteUrl})...`);
		run('git', ['push', '--force', remoteUrl, `${DEPLOY_BRANCH}:${DEPLOY_BRANCH}`], {
			cwd: tempDir,
		});
		console.log(`Done! Pushed ${DEPLOY_BRANCH} (${commitMsg}).`);
	}
} finally {
	fs.rmSync(tempDir, { recursive: true, force: true });
}
