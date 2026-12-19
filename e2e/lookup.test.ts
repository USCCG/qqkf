import { expect, test } from '@playwright/test';

// The route host is stubbed, so the test does not depend on the network or on live data.
test.use({ serviceWorkers: 'block' });

test('prefills the route from a flight number', async ({ page }) => {
	await page.route('https://raw.githubusercontent.com/**/BAW-all.csv', (route) =>
		route.fulfill({
			body: 'Callsign,Code,Number,AirlineCode,AirportCodes\nBAW7,BAW,7,BAW,EGLL-RJTT\n',
			headers: { 'access-control-allow-origin': '*' }
		})
	);
	await page.goto('/add');
	await page.getByLabel('Flight number').fill('BA7');
	await page.getByRole('button', { name: 'Look up route' }).click();

	await expect(page.getByLabel('From')).toHaveValue('LHR');
	await expect(page.getByLabel('To')).toHaveValue('HND');
	await expect(page.getByLabel('Airline')).toHaveValue('British Airways');
});
