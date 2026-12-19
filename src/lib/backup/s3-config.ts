import * as v from 'valibot';

const required = v.pipe(v.string(), v.trim(), v.minLength(1));

export const s3ConfigSchema = v.object({
	/** For R2: https://<account id>.r2.cloudflarestorage.com */
	endpoint: v.pipe(v.string(), v.trim(), v.url(), v.regex(/^https?:\/\//)),
	bucket: required,
	/** R2 uses "auto". */
	region: required,
	accessKeyId: required,
	secretAccessKey: required
});
export type S3Config = v.InferOutput<typeof s3ConfigSchema>;

const key = 's3';

export function loadS3Config(): S3Config | undefined {
	try {
		return v.parse(s3ConfigSchema, JSON.parse(localStorage.getItem(key) ?? ''));
	} catch {
		return undefined;
	}
}

export function saveS3Config(config: S3Config): void {
	localStorage.setItem(key, JSON.stringify(config));
}
