import { expect, test } from '@playwright/test';
import { person } from './person.ts';
import { startRelay } from './relay.ts';

const port = 4175;
let relay: ReturnType<typeof startRelay>;
test.beforeAll(() => {
	relay = startRelay(port);
});
test.afterAll(() => {
	relay.close();
});

test('a host lets someone in, and both see who is ahead', async ({ browser }) => {
	test.setTimeout(90_000);
	const alice = await person(browser, port, 'Alice', 'HND');
	const bob = await person(browser, port, 'Bob', 'SIN');

	await alice.getByLabel('Group name').fill('Jet set');
	await alice.getByLabel('Season').selectOption('2026');
	await alice.getByRole('button', { name: 'Create group' }).click();
	await alice.getByRole('button', { name: 'Invite to group' }).click();
	const link = await alice.getByLabel('Invite link').inputValue();

	await bob.getByLabel('paste an invite').fill(link);
	await bob.getByRole('button', { name: 'Open invite' }).click();
	await bob.getByRole('button', { name: 'Join' }).click();
	await expect(bob.getByRole('status')).toContainText('Waiting for the host');

	await alice.getByRole('button', { name: 'Accept' }).click({ timeout: 30_000 });
	const members = bob.getByRole('listitem');
	await expect(members.filter({ hasText: 'Bob' })).toBeVisible({ timeout: 30_000 });
	await expect(members.filter({ hasText: 'Alice' })).toContainText('Host');

	// One flight each, but Bob's to Singapore is the longer one.
	const distance = bob.getByRole('table', { name: 'Distance' });
	await expect(distance.getByRole('row').first()).toContainText(/Bob\s*Winner/);

	await distance.locator('..').getByLabel('Your trash talk').fill('Long haul or go home');
	await distance.locator('..').getByRole('button', { name: 'Post' }).click();
	await expect(alice.getByText('“Long haul or go home” — Bob')).toBeVisible({ timeout: 30_000 });
});
