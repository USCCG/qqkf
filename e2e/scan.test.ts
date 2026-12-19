import { expect, test } from '@playwright/test';
import { encode } from 'bcbp';
import bwipjs from 'bwip-js/node';

test('fills the form from a boarding pass picture, offline', async ({ page, context }) => {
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
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('status')).toHaveText('Flight saved.');
});
