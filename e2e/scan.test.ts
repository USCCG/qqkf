import { expect, test } from '@playwright/test';
import { encode } from 'bcbp';
import bwipjs from 'bwip-js/node';

// Edited by LLM, model GPT-6
test('keeps scanned fields when adding history to a boarding pass offline', async ({
	page,
	context
}) => {
	const text = encode({
		data: {
			passengerName: 'DOE/JANE',
			legs: [
				{
					departureAirport: 'YUL',
					arrivalAirport: 'FRA',
					operatingCarrierDesignator: 'AC',
					flightNumber: '0834',
					flightDate: new Date('2026-03-01T00:00:00Z'),
					seatNumber: '012A'
				}
			]
		}
	});
	const image = await bwipjs.toBuffer({
		bcid: 'pdf417',
		text,
		scale: 3,
		padding: 10,
		backgroundcolor: 'FFFFFF'
	});

	await page.goto('/add');
	await page.evaluate(() => navigator.serviceWorker.ready);
	await page.reload();
	await context.setOffline(true);

	await page
		.getByLabel('Scan a boarding pass picture')
		.setInputFiles({ name: 'pass.png', mimeType: 'image/png', buffer: image });

	await expect(page.getByLabel('From')).toHaveValue('YUL');
	await expect(page.getByLabel('Flight number')).toHaveValue('AC834');
	await expect(page.getByLabel('Seat')).toHaveValue('12A');
	await page.getByLabel('Departure time').fill('12:00');
	const record = {
		flightNumber: 'AC0834',
		date: await page.getByLabel('Date').inputValue(),
		from: 'YUL',
		to: 'FRA',
		seat: '9B',
		cabin: 'first',
		aircraftType: 'B789',
		departureTime: '12:52'
	};
	// Authored by LLM, model GPT-6
	const send = async (to: string): Promise<void> => {
		// Authored by LLM, model GPT-6
		await page
			.locator('form')
			.first()
			.evaluate(
				(form, detail) => {
					form.dispatchEvent(new CustomEvent('qqkf-save', { detail }));
				},
				JSON.stringify({ ...record, to })
			);
	};
	await send('LHR');
	await expect(page.getByRole('status')).toContainText('do not match');
	await expect(page.getByLabel('To')).toHaveValue('FRA');
	await expect(page.getByLabel('Aircraft type')).toHaveValue('');
	await send('FRA');
	await expect(page.getByRole('status')).toHaveText('Flight saved.');
	await page.getByRole('link', { name: /View YUL/ }).click();
	await page.getByRole('button', { name: 'Edit' }).click();
	await expect(page.getByLabel('Flight number')).toHaveValue('AC834');
	await expect(page.getByLabel('Seat')).toHaveValue('12A');
	await expect(page.getByLabel('Cabin')).toHaveValue('');
	await expect(page.getByLabel('Departure time')).toHaveValue('12:00');
	await expect(page.getByLabel('Aircraft type')).toHaveValue('B789');
});
