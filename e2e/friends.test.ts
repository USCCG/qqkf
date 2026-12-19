import { type Browser, expect, type Page, test } from '@playwright/test';
import { startRelay } from './relay.ts';

const port = 4174;
let relay: ReturnType<typeof startRelay>;
test.beforeAll(() => {
	relay = startRelay(port);
});
test.afterAll(() => {
	relay.close();
});

/** A separate browser profile, pointed at the local relay, with a name and one flight. */
async function person(browser: Browser, name: string, to: string): Promise<Page> {
	const context = await browser.newContext();
	await context.addInitScript(
		(url) => {
			localStorage.setItem('network', JSON.stringify({ relayUrls: [url], turn: [] }));
		},
		`ws://localhost:${String(port)}`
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

test('opening an invite link offers to add the inviter', async ({ browser }) => {
	const alice = await person(browser, 'Alice', 'HND');
	const bob = await person(browser, 'Bob', 'SIN');
	await alice.getByRole('button', { name: 'Invite a friend' }).click();
	await bob.goto(await alice.getByLabel('Invite link').inputValue());
	await expect(bob.getByRole('heading', { name: 'Add Alice as a friend?' })).toBeVisible();
});

test('two people pair by invite link and receive each other’s flights', async ({ browser }) => {
	test.setTimeout(90_000);
	const alice = await person(browser, 'Alice', 'HND');
	const bob = await person(browser, 'Bob', 'SIN');

	await alice.getByRole('button', { name: 'Invite a friend' }).click();
	const link = await alice.getByLabel('Invite link').inputValue();
	// As if Alice ran the app on a machine Bob cannot reach: he pastes instead of opening it.
	const elsewhere = link.replace(/^http:\/\/[^/]+/, 'http://unreachable.invalid:5176');
	await bob.getByLabel('paste a friend’s invite').fill(elsewhere);
	await bob.getByRole('button', { name: 'Open invite' }).click();
	await bob.getByRole('button', { name: 'Add', exact: true }).click();

	await alice.getByRole('button', { name: 'Accept' }).click({ timeout: 30_000 });

	await expect(alice.getByRole('listitem')).toContainText('flights: 1', { timeout: 30_000 });
	await expect(bob.getByRole('listitem')).toContainText('flights: 1', { timeout: 30_000 });

	await bob.getByRole('link', { name: 'Alice' }).click();
	await expect(bob.getByRole('listitem').filter({ hasText: 'LHR → HND' })).toBeVisible();
	// Both flew from LHR on the same day.
	await expect(bob.getByText('both at LHR')).toBeVisible();
});
