// Run with node tests/tour.cjs against npm run preview:qa. Only empty synthetic state is served.
const { chromium } = require('@playwright/test'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const issues = [];
  try {
    for (const role of ['owner', 'crew']) {
      const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/New_York' });
      p.setDefaultTimeout(4000);
      p.on('pageerror', (e) => issues.push(e.message));
      p.on('console', (m) => {
        if (['warning', 'error'].includes(m.type())) issues.push(m.text());
      });
      p.on('request', (req) => {
        if (req.method() !== 'GET' || !req.url().startsWith('http://localhost:8787/'))
          issues.push(req.method() + req.url());
      });
      await p.route('**/api/state?*', (r) =>
        r.fulfill({
          json: r.request().url().includes('bootstrap')
            ? { me: { id: 'qa', name: 'Test', role } }
            : { rows: [], next: null },
        }),
      );
      const btn = (name) => p.getByRole('button', { name, exact: true }),
        click = (name) => btn(name).click();
      const replay = async () => {
        if (await btn('Menu').isVisible()) await click('Menu');
        await click('Quick tour');
      };
      await p.goto('http://localhost:8787');
      await p.locator('.tour').waitFor();
      await p.evaluate(() => document.fonts.ready);
      for (const [width, height] of [
        [1440, 1000],
        [390, 844],
        [320, 568],
        [768, 850],
        [1024, 710],
        [844, 390],
        [375, 667],
      ]) {
        const motion = width === 1440 || width === 390;
        await p.emulateMedia({ reducedMotion: motion ? 'no-preference' : 'reduce' });
        await p.setViewportSize({ width, height });
        if (width !== 1440) await replay();
        const names =
          role === 'owner' ? ['job', 'expense', 'week', 'review'] : ['clock', 'expense', 'mileage', 'week', 'recent'];
        for (const [i, target] of names.entries()) {
          if (i === 1) {
            await click('Back');
            await p.keyboard.press('Enter');
          }
          await p.waitForTimeout(motion ? 375 : 60);
          const res = await p.evaluate((target) => {
            const rect = (s) => document.querySelector(s).getBoundingClientRect();
            const t = rect('[data-guide="' + target + '"]'),
              r = rect('.tour-ring'),
              c = rect('.tour-card');
            const ok =
              Math.abs(t.top - r.top - 4) < 2 &&
              Math.abs(t.left - r.left - 4) < 2 &&
              r.top >= 0 &&
              r.bottom <= innerHeight &&
              r.left >= 0 &&
              r.right <= innerWidth &&
              c.top >= 0 &&
              c.bottom <= innerHeight &&
              c.left >= 0 &&
              c.right <= innerWidth &&
              (r.bottom <= c.top || r.top >= c.bottom) &&
              document.documentElement.scrollWidth <= innerWidth;
            return ok
              ? null
              : [
                  target,
                  Math.round(t.top),
                  Math.round(r.top),
                  Math.round(r.bottom),
                  Math.round(c.top),
                  Math.round(c.bottom),
                  document.documentElement.scrollWidth,
                ];
          }, target);
          if (res) issues.push([role, width, ...res]);
          if (!motion) assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
          await click(i === names.length - 1 ? 'Done' : 'Next');
        }
        assert.equal(await p.locator('dialog').count(), 0);
        await p.reload();
        await p.locator('.schedule').waitFor();
        assert.equal(await p.locator('dialog').count(), 0);
      }
      await replay();
      await p.keyboard.press('Escape');
      assert.equal(await p.locator('.tour').count(), 0);
      await p.evaluate(() => localStorage.clear());
      await p.reload();
      await click('Skip tour');
      await p.reload();
      await p.locator('.schedule').waitFor();
      assert.equal(await p.locator('.tour').count(), 0);
      console.log(role, 'tour complete');
      if (role === 'owner') {
        await replay();
        await click('Open New job');
        await p.getByRole('dialog', { name: 'Add customer' }).waitFor();
        await click('Cancel');
      }
      await p.close();
    }
    assert.deepEqual(issues, []);
  } finally {
    await b.close();
  }
})();
