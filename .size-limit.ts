import { readFileSync } from 'node:fs';
import type { SizeLimitConfig } from 'size-limit';

// Everything index.html preloads is what a visitor downloads before the app starts.
const html = readFileSync('build/index.html', 'utf8');
const initial = [...html.matchAll(/href="\.\/(_app\/[^"]+\.(?:js|css))"/g)].map(
	(match) => `build/${match[1] ?? ''}`
);
if (initial.length === 0) throw new Error('No preloaded assets found in build/index.html');

export default [{ name: 'initial load', path: initial, limit: '100 kB' }] satisfies SizeLimitConfig;
