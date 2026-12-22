import { type Browser, expect, type Page, test } from '@playwright/test';

/** A new device whose S3 requests are answered from `bucket`. */
// Edited by LLM, model GPT-6
async function device(browser: Browser, bucket: Map<string, string>): Promise<Page> {
	const context = await browser.newContext({ serviceWorkers: 'block' });
	const page = await context.newPage();
	// Edited by LLM, model GPT-6
	await context.route('https://s3.example/**', async (route) => {
		const request = route.request();
		const headers = {
			'access-control-allow-origin': '*',
			'access-control-allow-methods': 'GET, PUT',
			'access-control-allow-headers': '*'
		};
		if (request.method() === 'PUT') bucket.set(request.url(), request.postData() ?? '');
		const body = bucket.get(request.url());
		const status = request.method() === 'GET' && body === undefined ? 404 : 200;
		// Clearing the field mid-sync must never produce an unencrypted upload.
		if (status === 404) await page.getByLabel('Passphrase').clear();
		await route.fulfill({ status, headers, body: body ?? '' });
	});
	return page;
}

async function sync(page: Page): Promise<void> {
	await page.goto('/settings');
	await page.getByLabel('Passphrase').fill('correct horse');
	await page.getByLabel('Endpoint').fill('https://s3.example');
	await page.getByLabel('Bucket').fill('flights');
	await page.getByLabel('Access key ID').fill('id');
	await page.getByLabel('Secret access key').fill('secret');
	await page.getByRole('button', { name: 'Sync now' }).click();
}

test('carries a flight to another device through a bucket', async ({ browser }) => {
	const bucket = new Map<string, string>();
	const first = await device(browser, bucket);
	await first.goto('/add');
	await first.getByLabel('Date').fill('2026-03-01');
	await first.getByLabel('From').fill('LHR');
	await first.getByLabel('To').fill('HND');
	await first.getByRole('button', { name: 'Save' }).click();
	await expect(first.getByRole('status')).toHaveText('Flight saved.');
	await sync(first);
	await expect(first.getByText('Synced. Records received: 0')).toBeVisible();
	expect([...bucket.values()][0]).not.toContain('LHR');

	const second = await device(browser, bucket);
	await sync(second);
	await expect(second.getByText('Synced. Records received: 1')).toBeVisible();
});
