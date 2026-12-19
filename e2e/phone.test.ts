import { devices, expect, test } from '@playwright/test';

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Galaxy S9+'];
test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

test('every page fits a phone, with the navigation at the bottom', async ({ page }) => {
	for (const path of ['/', '/add', '/map', '/stats', '/friends', '/settings']) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

		const nav = page.getByRole('navigation').filter({ has: page.getByRole('link') });
		await expect(nav).toHaveCount(1);
		await expect(nav).toHaveClass(/bottom/);

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth
		);
		expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
	}
});
