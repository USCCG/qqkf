import { expect, test } from '@playwright/test';

const csv = `Date,"Flight number",From,To
2014-11-04,LH1472,"Frankfurt (FRA/EDDF)","Moscow (VKO/UUWW)"
`;
const file = { name: 'flights.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) };

test('imports a CSV once', async ({ page }) => {
	await page.goto('/add');
	await page.getByLabel('myFlightradar24 CSV file').setInputFiles(file);
	await expect(page.getByText('New flights: 1. Already logged: 0.')).toBeVisible();
	await page.getByRole('button', { name: 'Add the new flights' }).click();
	await expect(page.getByText('Records updated: 1')).toBeVisible();

	await page.getByLabel('myFlightradar24 CSV file').setInputFiles(file);
	await expect(page.getByText('New flights: 0. Already logged: 1.')).toBeVisible();
});
