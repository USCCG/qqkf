// Only needed for cloud backup, so load this module with `await import()`.
import { AwsClient } from 'aws4fetch';
import type { S3Config } from './s3-config.ts';
import { backupFileName, type BackupTarget } from './target.ts';

/** An object in an S3-compatible bucket, addressed path-style. */
export function s3Target(config: S3Config): BackupTarget {
	const { endpoint, bucket, region, accessKeyId, secretAccessKey } = config;
	const client = new AwsClient({ accessKeyId, secretAccessKey, region, service: 's3' });
	const url = `${endpoint.replace(/\/$/, '')}/${encodeURIComponent(bucket)}/${backupFileName}`;

	return {
		async read() {
			const response = await client.fetch(url, { cache: 'no-store' });
			if (response.status === 404) return undefined;
			if (!response.ok) throw new Error(`S3 read: ${String(response.status)}`);
			return response.text();
		},
		async write(backup) {
			const response = await client.fetch(url, {
				method: 'PUT',
				body: backup,
				headers: { 'content-type': 'application/json' }
			});
			if (!response.ok) throw new Error(`S3 write: ${String(response.status)}`);
		}
	};
}
