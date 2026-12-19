import { type Browser, expect, type Page } from '@playwright/test';

/** A separate browser profile, pointed at a local relay, with a name and one flight. */
export async function person(
	browser: Browser,
	relayPort: number,
	name: string,
	to: string
): Promise<Page> {
	const context = await browser.newContext();
	await context.addInitScript(
		(url) => {
			localStorage.setItem('network', JSON.stringify({ relayUrls: [url], turn: [] }));
		},
		`ws://localhost:${String(relayPort)}`
	);
	const page = await context.newPage();
	await page.goto('/add');
	await page.getByLabel('Date').fill('2026-03-01');
	await page.getByLabel('From').fill('LHR');
	await page.getByLabel('To').fill(to);
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('status')).toHaveText('Flight saved.');
	await page.goto('/friends');
	await page.getByLabel('Your name').fill(name);
	await page.getByRole('button', { name: 'Save' }).click();
	return page;
}
