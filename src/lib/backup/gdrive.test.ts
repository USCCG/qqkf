import { describe, expect, it } from 'vitest';
import { driveTarget } from './gdrive.ts';
import type { BackupTarget } from './target.ts';

/** Just enough of the Drive API: one file, and a log of what was asked. */
function fakeDrive(initial?: string): { target: BackupTarget; requests: string[] } {
	let content = initial;
	const requests: string[] = [];
	const serve: typeof fetch = async (input, init) => {
		const url = new URL(input instanceof Request ? input.url : input);
		const method = init?.method ?? 'GET';
		requests.push(`${method} ${url.pathname}`);
		if (method === 'PATCH') content = init?.body as string;
		if (method === 'POST') {
			const media = (init?.body as FormData).get('media') as Blob;
			content = await media.text();
		}
		if (url.searchParams.get('alt') === 'media') return new Response(content);
		return Response.json({ files: content === undefined ? [] : [{ id: 'f1' }] });
	};
	return { target: driveTarget('token', serve), requests };
}

describe('driveTarget', () => {
	it('creates the file the first time and then updates it', async () => {
		const { target, requests } = fakeDrive();
		expect(await target.read()).toBeUndefined();
		await target.write('one');
		await target.write('two');
		expect(await target.read()).toBe('two');
		expect(requests).toContain('POST /upload/drive/v3/files');
		expect(requests).toContain('PATCH /upload/drive/v3/files/f1');
	});

	it('reports a refused request', async () => {
		const refused: typeof fetch = () => Promise.resolve(new Response('', { status: 401 }));
		await expect(driveTarget('expired', refused).read()).rejects.toThrow('401');
	});
});
