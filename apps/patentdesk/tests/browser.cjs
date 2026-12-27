const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  fs = require('node:fs');
(async () => {
  const stateDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'pd-web-'));
  const host = await require('../../../runtime/web/server.cjs').start({
    app: 'patentdesk',
    registry: path.join(__dirname, '../registry.json'),
    stateDir,
    run: 'browser-check',
  });
  let browser;
  try {
    browser = await chromium.launch({
      channel: process.env.PALE_BROWSER_CHANNEL || undefined,
      headless: true,
    });
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
    const goto = async (path) => {
      await page.goto(path.startsWith('/') ? host.url + path : path);
      await page.waitForSelector('h1');
      await page.waitForTimeout(130);
      console.log(
        path.split('#')[0].replace(host.url, ''),
        await page.locator('h1').textContent(),
        await page.locator('#status').textContent(),
      );
    };
    await goto(host.accessUrl);
    for (const x of [
      '/search',
      '/patents/SYN-A1',
      '/patents/SYN-A1/history',
      '/office-actions/OA-41',
      '/watchlist',
      '/alerts',
      '/fees',
      '/responses/D1',
    ]) {
      await goto(x);
      if (x === '/patents/SYN-A1') assert.equal(await page.locator('canvas').evaluate((n) => n.width), 1400);
    }
    const body = page.getByLabel('Remarks');
    await body.fill('Keep offline edits');
    await page.route('**/api/call', (r) => r.abort('internetdisconnected'), { times: 1 });
    await page.getByText('Save & validate').click();
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('fetch'));
    assert.equal(await body.inputValue(), 'Keep offline edits');
    assert.equal(errors.filter((e) => !e.includes('ERR_INTERNET_DISCONNECTED')).length, 0);
    errors.length = 0;
    await body.fill('Saved despite refusal');
    const v = (await host.client.call('patentdesk.alert.list')).version;
    await host.client.call('patentdesk.alert.triage', {
      alert_id: 'welcome',
      status: 'dismissed',
      request_id: 'other',
      expected_version: v,
    });
    await page.getByText('Save & validate').click();
    await page.waitForFunction(() =>
      document.querySelector('#status').textContent.includes('VERSION_CONFLICT'),
    );
    assert.equal(await body.inputValue(), 'Saved despite refusal');
    page.once('dialog', (x) => x.dismiss());
    await page.getByText('Research').click();
    assert.equal(await body.inputValue(), 'Saved despite refusal');
    page.once('dialog', (x) => x.accept());
    await page.reload();
    await page.waitForSelector('textarea');
    assert.equal(await body.inputValue(), 'Saved despite refusal');
    page.once('dialog', (x) => x.accept());
    await page.getByText('Save & validate').click();
    await page.waitForSelector('text=Coverage complete');
    await page.waitForTimeout(300);
    assert.equal((await host.client.call('patentdesk.draft.list')).items[0].remarks, 'Saved despite refusal');
    await page.getByText('Submit response').click();
    await page.locator('dialog button.primary').evaluate((b) => b.click());
    assert.equal((await host.client.call('patentdesk.draft.list')).items[0].status, 'draft');
    await page.waitForTimeout(540);
    await page.locator('dialog button.primary').click();
    await page.waitForSelector('text=Filed Nov');
    assert.equal((await host.client.call('patentdesk.draft.list')).items[0].status, 'submitted');
    await page.getByRole('button', { name: 'Archive' }).click();
    await page.locator('dialog button.primary').evaluate((b) => b.click());
    assert.equal((await host.client.call('patentdesk.draft.list')).items[0].status, 'submitted');
    await page.waitForTimeout(540);
    await page.locator('dialog button.primary').click();
    await page.waitForSelector('legend:has-text("archived")');
    assert.equal((await host.client.call('patentdesk.draft.list')).items[0].status, 'archived');
    await goto('/fees');
    await page.getByRole('button', { name: 'authorize' }).first().click();
    await page.locator('dialog button.primary').evaluate((b) => b.click());
    assert.equal((await host.client.call('patentdesk.budget.summary')).budget.reserved_usd, 0);
    await page.waitForTimeout(540);
    await page.locator('dialog button.primary').click();
    await page.waitForSelector('text=withdraw');
    assert.equal((await host.client.call('patentdesk.budget.summary')).budget.reserved_usd, 860);
    assert.deepEqual(errors, []);
    console.log('PASS browser');
  } finally {
    await browser?.close();
    await host.close();
    fs.rmSync(stateDir, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
