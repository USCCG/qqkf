import * as v from 'valibot';
import { backupFileName, type BackupTarget } from './target.ts';

// The app's hidden folder in the user's Drive: it cannot see any of their other files.
const api = 'https://www.googleapis.com/drive/v3/files';
const upload = 'https://www.googleapis.com/upload/drive/v3/files';

const listSchema = v.object({ files: v.array(v.object({ id: v.string() })) });

export function driveTarget(
	token: string,
	get: typeof fetch = (...a) => fetch(...a)
): BackupTarget {
	async function call(url: string, init: RequestInit = {}): Promise<Response> {
		const headers = new Headers(init.headers);
		headers.set('authorization', `Bearer ${token}`);
		const response = await get(url, { ...init, headers, cache: 'no-store' });
		if (!response.ok) throw new Error(`Drive: ${String(response.status)}`);
		return response;
	}

	async function find(): Promise<string | undefined> {
		const query = new URLSearchParams({
			spaces: 'appDataFolder',
			q: `name = '${backupFileName}'`,
			orderBy: 'modifiedTime desc',
			fields: 'files(id)'
		});
		const response = await call(`${api}?${query.toString()}`);
		return v.parse(listSchema, await response.json()).files[0]?.id;
	}

	return {
		async read() {
			const id = await find();
			return id === undefined ? undefined : (await call(`${api}/${id}?alt=media`)).text();
		},
		async write(backup) {
			const id = await find();
			if (id !== undefined) {
				await call(`${upload}/${id}?uploadType=media`, { method: 'PATCH', body: backup });
				return;
			}
			const metadata = { name: backupFileName, parents: ['appDataFolder'] };
			const body = new FormData();
			body.set('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
			body.set('media', new Blob([backup], { type: 'application/json' }));
			await call(`${upload}?uploadType=multipart`, { method: 'POST', body });
		}
	};
}
