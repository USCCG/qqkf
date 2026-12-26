import { expect, test } from '@playwright/test';

// Authored by LLM, model GPT-6
test('pastes two dated legs and saves them separately without a userscript', async ({ page }) => {
	await page.goto('/add');
	const number = page.getByLabel('Flight number');
	await number.fill('UA 1221');
	// Authored by LLM, model GPT-6
	await number.evaluate((input) => {
		const clipboardData = new DataTransfer();
		const history = 'https://www.flightaware.com/live/flight/UAL1221/history/';
		clipboardData.setData(
			'text/plain',
			history + '20261222/1755Z/PHNL/KLAX?x=1\n' + history + '20261223/0400Z/KLAX/KDEN'
		);
		input.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true })
		);
	});
	await expect(page.getByLabel('From')).toHaveValue('HNL');
	await expect(page.getByLabel('To')).toHaveValue('LAX');
	await expect(number).toHaveValue('UA 1221');
	await expect(page.getByLabel('Airline')).toHaveValue('United Airlines');
	await expect(page.getByLabel('Departure time')).toHaveValue('');
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(number).toHaveValue('UA1221');
	await expect(page.getByLabel('Date')).toHaveValue('2026-12-22');
	await page.getByRole('button', { name: 'Save' }).click();
	await page.getByRole('link', { name: 'Logbook' }).click();
	await expect(page.getByRole('listitem')).toHaveCount(2);
});
