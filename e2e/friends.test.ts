import { expect, test } from '@playwright/test';
import { person } from './person.ts';
import { startRelay } from './relay.ts';

const port = 4174;
let relay: ReturnType<typeof startRelay>;
test.beforeAll(() => {
	relay = startRelay(port);
});
test.afterAll(() => {
	relay.close();
});

test('opening an invite link offers to add the inviter', async ({ browser }) => {
	const alice = await person(browser, port, 'Alice', 'HND');
	const bob = await person(browser, port, 'Bob', 'SIN');
	await alice.getByRole('button', { name: 'Invite a friend' }).click();
	await bob.goto(await alice.getByLabel('Invite link').inputValue());
	await expect(bob.getByRole('heading', { name: 'Add Alice as a friend?' })).toBeVisible();
});

// Edited by LLM, model GPT-6
test('two people pair by invite link and receive each other’s flights', async ({ browser }) => {
	test.setTimeout(90_000);
	const alice = await person(browser, port, 'Alice', 'HND');
	const bob = await person(browser, port, 'Bob', 'SIN');

	await alice.getByRole('button', { name: 'Invite a friend' }).click();
	const link = await alice.getByLabel('Invite link').inputValue();
	// As if Alice ran the app on a machine Bob cannot reach: he pastes instead of opening it.
	const elsewhere = link.replace(/^http:\/\/[^/]+/, 'http://unreachable.invalid:5176');
	await bob.getByLabel('paste an invite').fill(elsewhere);
	await bob.getByRole('button', { name: 'Open invite' }).click();
	await expect(bob.getByLabel('Share my flights')).not.toBeChecked();
	await bob.getByText('Share my flights').click();
	await bob.getByRole('button', { name: 'Add', exact: true }).click();

	await alice.getByText('Share my flights').click({ timeout: 30_000 });
	await alice.getByRole('button', { name: 'Accept' }).click({ timeout: 30_000 });

	await expect(alice.getByRole('listitem')).toContainText('flights: 1', { timeout: 30_000 });
	await expect(bob.getByRole('listitem')).toContainText('flights: 1', { timeout: 30_000 });

	await bob.getByRole('link', { name: 'Alice' }).click();
	await expect(bob.getByRole('listitem').filter({ hasText: 'LHR → HND' })).toBeVisible();
	// Both flew from LHR on the same day.
	await expect(bob.getByText('both at LHR')).toBeVisible();
});
