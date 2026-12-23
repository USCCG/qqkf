import { execFileSync } from 'node:child_process';
import { createSign } from 'node:crypto';

// Authored by LLM, model GPT-6
function git(...args: string[]): string {
	return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

// Authored by LLM, model GPT-6
function encode(data: object): string {
	return Buffer.from(JSON.stringify(data)).toString('base64url');
}

// Authored by LLM, model GPT-6
async function github<T>(path: string, token: string, body?: object): Promise<T> {
	const response = await fetch(`https://api.github.com${path}`, {
		headers: {
			Authorization: `Bearer ${token}`,
			'User-Agent': 'qqkf-push',
			'Content-Type': 'application/json'
		},
		...(body && { method: 'POST', body: JSON.stringify(body) })
	});
	if (!response.ok) throw new Error(`GitHub ${path} returned ${String(response.status)}`);
	return (await response.json()) as T;
}

const [mode, extra] = process.argv.slice(2);
if (extra || (mode && mode !== '--setup-only' && mode !== '--dry-run')) {
	throw new Error('Expected --setup-only or --dry-run');
}

const { GITHUB_REPOSITORY: repo, GITHUB_APP_ID: id, GITHUB_APP_PRIVATE_KEY: key } = process.env;
delete process.env['GITHUB_APP_PRIVATE_KEY'];
if (!repo || !id || !key) throw new Error('Missing GitHub App settings in .env');
const url = `https://github.com/${repo}.git`;
if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || git('remote', 'get-url', '--push', 'origin') !== url) {
	throw new Error('GITHUB_REPOSITORY must match the HTTPS push URL of origin');
}
const branch = git('branch', '--show-current');
if (!branch) throw new Error('Switch to a branch before publishing');
const head = git('rev-parse', 'HEAD');
if (mode !== '--setup-only') {
	execFileSync(process.execPath, ['scripts/check-privacy.ts'], { stdio: 'inherit' });
}

const now = Math.floor(Date.now() / 1000);
const payload = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: id, iat: now - 60, exp: now + 480 })}`;
const signature = createSign('RSA-SHA256')
	.update(payload)
	.sign(key.replaceAll('\\n', '\n'), 'base64url');
const jwt = `${payload}.${signature}`;
const installation = await github<{ id: number; app_slug: string }>(
	`/repos/${repo}/installation`,
	jwt
);
const { token } = await github<{ token: string }>(
	`/app/installations/${String(installation.id)}/access_tokens`,
	jwt,
	{
		repositories: [repo.split('/')[1]],
		permissions: { contents: 'write', workflows: 'write' }
	}
);

if (mode === '--setup-only') {
	// The bot account and the App have distinct numeric IDs.
	const name = `${installation.app_slug}[bot]`;
	const user = await github<{ id: number }>(`/users/${encodeURIComponent(name)}`, token);
	git('config', '--local', 'user.name', name);
	git('config', '--local', 'user.email', `${String(user.id)}+${name}@users.noreply.github.com`);
	git('config', '--local', 'core.hooksPath', '.githooks');
	console.log(`Enabled bot pushes and local commits as ${name}`);
} else {
	const basic = Buffer.from(`x-access-token:${token}`).toString('base64');
	// Pin the inspected commit and keep credentials out of config, argv and origin.
	execFileSync('git', ['push', ...(mode ? [mode] : []), 'origin', `${head}:refs/heads/${branch}`], {
		stdio: 'inherit',
		env: {
			...process.env,
			GIT_CONFIG_COUNT: '2',
			GIT_CONFIG_KEY_0: 'credential.helper',
			GIT_CONFIG_VALUE_0: '',
			GIT_CONFIG_KEY_1: 'http.https://github.com/.extraheader',
			GIT_CONFIG_VALUE_1: `AUTHORIZATION: basic ${basic}`,
			GIT_TERMINAL_PROMPT: '0',
			GITHUB_APP_PUSH_AUTHORIZED: '1'
		}
	});
}
