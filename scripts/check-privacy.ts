import { execFileSync } from 'node:child_process';

// Scan committed patches, including files that have since been deleted.
// Authored by LLM, model GPT-6
function history(...args: string[]): string {
	return execFileSync('git', ['log', '-m', ...args, 'HEAD'], {
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024
	});
}

const paths = history('--name-only', '--format=');
if (/(?:^|\/)(?:\.env(?:\..*)?|\.secret|\.client-secret|[^/\n]+\.pem)$/im.test(paths)) {
	throw new Error('Sensitive filename in Git history');
}

const changes = history('--format=%an <%ae>%n%cn <%ce>%n%B', '--no-ext-diff', '-p', '-U0');
const rules = {
	'private key': /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
	'GitHub token': /\b(?:github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,})\b/,
	'URL credentials': /https?:\/\/[^\s/:@]+:[^\s/@]+@/i,
	'home directory': /\/(?:home|Users)\/[^\s/]+\/|[A-Za-z]:\\Users\\[^\s\\]+\\/,
	'personal email': /[\w.%+-]+@gmail\.com\b/i
};
for (const [name, pattern] of Object.entries(rules)) {
	if (pattern.test(changes)) throw new Error(`Potential ${name} in Git history`);
}

const identities = history('--format=%an <%ae>%n%cn <%ce>');
for (const line of identities.trim().split('\n')) {
	if (!line.endsWith('@users.noreply.github.com>')) continue;
	if (
		!/^(wlf-bot\[bot\]|github-actions(?:\[bot\])?) <(?:\d+\+)?\1@users\.noreply\.github\.com>$/.test(
			line
		)
	) {
		throw new Error('Personal GitHub identity in commit metadata');
	}
}
console.log('Git history passed the privacy checks');
