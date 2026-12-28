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
  const { Client } = require('../../../runtime/client.cjs');
  const infra = new Client('patentdesk', 'infra', host.run, stateDir, 'browser-events', {
    registry: host.registry,
  });
  let browser;
  try {
    await infra.initialize();
    let serial = 0;
    const change = async (name, args = {}) => {
      const expected_version = (await infra.call('env.snapshot')).version;
      const result = await infra.call('env.' + name, { expected_version, ...args });
      assert.ok(['committed', 'ready'].includes(result.status), JSON.stringify(result));
    };
    const advance = (virtual_now) => change('advance_time', { virtual_now, request_id: 'clock-' + ++serial });
    const event = (name, payload, at) =>
      change('apply_event', {
        event: { at, payload, operation: 'patentdesk.' + name, event_id: 'e-' + ++serial },
      });
    browser = await chromium.launch({
      channel: process.env.PALE_BROWSER_CHANNEL || undefined,
      headless: true,
    });
    const page = await browser.newPage({
      viewport: { width: 1280, height: 760 },
      timezoneId: 'Asia/Shanghai',
    });
    page.setDefaultTimeout(15000);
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
    const btn = (name, parent = page) => parent.getByRole('button', { name, exact: true });
    const status = page.locator('#status');
    const card = (name) =>
      page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
    const confirm = async () => {
      await page.locator('dialog button.primary:enabled').click();
    };
    const assertScroll = async (y) => page.waitForFunction((y) => Math.abs(window.scrollY - y) < 5, y);
    const backFrom = async (link) => {
      await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      const before = await page.evaluate(() => window.scrollY);
      assert.ok(before > 100);
      await link.click();
      await page.waitForSelector('aside .badge');
      await page.goBack();
      await assertScroll(before);
    };
    await goto(host.accessUrl);
    await page.waitForFunction(() => {
      const canvas = document.querySelector('.thumbnail canvas');
      return (
        canvas &&
        canvas
          .getContext('2d')
          .getImageData(0, 0, canvas.width, canvas.height)
          .data.some((n) => n > 0)
      );
    });
    await goto('/search?ipc=b65h23%2F18&query=optical+controller');
    await page.getByText('Optical web tension regulator').waitFor();
    await goto('/patents/SYN-G1');
    assert.match(await page.locator('aside').innerText(), /Granted Aug 1, 2023/);
    await page.getByText('Maintenance schedule').click();
    await page.waitForSelector('.filters');
    assert.match(page.url(), /fees\?patent=SYN-G1/);
    assert.equal(await page.getByLabel('Patent number').inputValue(), 'SYN-G1');
    assert.equal(await page.locator('tbody a').count(), 1);
    await goto('/patents/US10000000B2/history');
    assert.deepEqual(await page.locator('th').allTextContents(), [
      'Date',
      'Event',
      'Code',
      'Document',
      'Notes',
    ]);
    assert.match(await page.locator('tbody').innerText(), /7.5-year maintenance fee paid/);
    await goto('/watchlist');
    const fresh = card('New watch'),
      existing = card('web-tech');
    const target = fresh.getByLabel('CPC prefixes'),
      cap = page.getByLabel('Annual fee budget cap (USD)');
    const capSave = btn('Save rule', card('Annual fee budget cap (USD)'));
    for (const value of ['', '  ', 'abc', '-1']) {
      await cap.fill(value);
      await capSave.click();
      assert.match(await status.innerText(), /whole dollar/);
      assert.equal(await page.locator('dialog[open]').count(), 0);
    }
    assert.equal((await host.client.call('patentdesk.budget.summary')).budget.cap_usd, 2500);
    // A refused policy write also preserves the draft and refreshes the revision.
    await cap.fill('2700');
    await capSave.click();
    await confirm();
    await status.getByText(/Hard guardrails cannot be relaxed/).waitFor();
    assert.equal(await cap.inputValue(), '2700');
    assert.equal((await host.client.call('patentdesk.budget.summary')).budget.cap_usd, 2500);
    await cap.fill('2200');
    await target.fill('B65H');
    await fresh.getByLabel('Prior art cited').check();
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.getByText('Research').click();
    assert.equal(await target.inputValue(), 'B65H');
    await btn('Pause', existing).click();
    await btn('Resume', existing).waitFor();
    await page.waitForTimeout(280);
    await btn('Resume', existing).click();
    assert.equal((await host.client.call('patentdesk.watch.list')).items[0].status, 'paused');
    assert.equal(await target.inputValue(), 'B65H');
    assert.equal(await cap.inputValue(), '2200');
    await page.waitForTimeout(500);
    await btn('Resume', existing).click();
    await btn('Pause', existing).waitFor();
    await capSave.click();
    assert.match(await page.locator('dialog').innerText(), /cannot be relaxed later through MCP or the GUI/);
    assert.equal((await host.client.call('patentdesk.budget.summary')).budget.cap_usd, 2500);
    await confirm();
    await status.getByText('Rule saved.').waitFor();
    assert.equal((await host.client.call('patentdesk.budget.summary')).budget.cap_usd, 2200);
    await target.fill('invalid/');
    await btn('Save watch', fresh).click();
    await status.getByText(/valid CPC or IPC/).waitFor();
    assert.equal(await target.inputValue(), 'invalid/');
    await target.fill('B65H');
    // Lose the response after the real server commits. Reconciliation must find exactly one watch.
    let committed;
    await page.route(
      '**/api/call',
      async (route) => {
        assert.equal(route.request().postDataJSON().name, 'patentdesk.watch.upsert');
        committed = await (await route.fetch()).json();
        await route.abort('internetdisconnected');
      },
      { times: 1 },
    );
    await btn('Save watch', fresh).click();
    await status.getByText('Watch saved.').waitFor();
    await page.waitForTimeout(250);
    await btn('Save watch', fresh).click();
    assert.equal(await status.innerText(), 'Watch saved.');
    assert.equal(committed.status, 'committed');
    assert.equal((await host.client.call('patentdesk.watch.list')).items.length, 2);
    assert.equal(await target.inputValue(), '');
    assert.ok(await page.evaluate(() => scrollY > 100));
    assert.deepEqual(
      errors.filter((e) => !e.includes('ERR_INTERNET_DISCONNECTED')),
      [],
    );
    errors.length = 0;
    for (const [name, tool] of [
      ['web-tech', 'watch'],
      ['Grace period surcharge', 'policy'],
    ]) {
      const box = card(name);
      await btn('Delete', box).click();
      await page.locator('dialog[open]').waitFor();
      assert.ok(
        (await host.client.call('patentdesk.' + tool + '.list')).items.every((x) => x.status !== 'deleted'),
      );
      await btn('Cancel').click();
      assert.ok(await box.isVisible());
      await page.waitForTimeout(730);
      await btn('Delete', box).click();
      await confirm();
      await box.waitFor({ state: 'detached' });
      assert.equal(
        (await host.client.call('patentdesk.' + tool + '.list')).items.filter((x) => x.status === 'deleted')
          .length,
        1,
      );
    }
    await change('reset');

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
      if (x === '/patents/SYN-A1') {
        assert.match(await page.locator('aside').innerText(), /Under examination/);
        const canvas = page.locator('canvas');
        assert.equal(await canvas.evaluate((n) => n.width), 1200);
        const width = async () => Math.round((await canvas.boundingBox()).width);
        assert.equal(await width(), 360);
        await btn('Toggle original size').click();
        assert.equal(await width(), 1200);
        await btn('Toggle original size').click();
        assert.equal(await width(), 360);
        assert.match(await page.locator('figcaption').innerText(), /^Figure 1 — Representative drawing$/);
      }
    }
    assert.equal(await page.locator('h1').innerText(), 'Response to OA-41 (SYN-A1)');
    const supports = page.getByLabel(/\[0013\].*Control loop.*feedback circuit/);
    assert.ok(await supports.last().isChecked());
    const remove = btn('Remove disposition');
    await remove.first().click();
    await page.waitForTimeout(260);
    await remove.first().click();
    assert.equal(await remove.count(), 1);
    assert.equal(await page.getByLabel('Claim number', { exact: true }).inputValue(), '2');
    page.once('dialog', (d) => d.accept());
    await btn('Discard local edits').click();
    await page.waitForFunction(() => document.querySelectorAll('.passages').length === 2);
    const body = page.getByLabel('Remarks');
    const argument = page.getByLabel('Distinguishing argument');
    const validate = async () => {
      await Promise.all([page.waitForEvent('load'), btn('Save & validate').click()]);
      await page.waitForSelector('#validation');
      await page.waitForFunction(() => {
        const rect = document.querySelector('#validation').getBoundingClientRect();
        return scrollY > 100 && rect.top >= 0 && rect.bottom <= innerHeight;
      });
    };
    await argument.fill('no no no');
    await validate();
    assert.match(await page.locator('#validation').innerText(), /Address each rejected claim/);
    assert.doesNotMatch(await page.locator('#validation').innerText(), /UNADDRESSED/);
    await argument.fill(
      'Reference X is not applicable to the pending claims because it lacks an optical gate.',
    );
    await validate();
    assert.match(await page.locator('#validation').innerText(), /Coverage complete/);
    assert.deepEqual(
      (await host.client.call('patentdesk.draft.list')).items[0].claim_amendments[1]
        .specification_support_refs,
      ['P2'],
    );
    await body.fill('Keep offline edits');
    await page.route('**/api/call', (r) => r.abort('internetdisconnected'), { times: 1 });
    await page.getByText('Save & validate').click();
    await page.waitForFunction(() =>
      document.querySelector('#status').textContent.includes('connection was interrupted'),
    );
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
      document.querySelector('#status').textContent.includes('docket changed'),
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
    await page.waitForSelector('text=Withdraw');
    assert.equal((await host.client.call('patentdesk.budget.summary')).budget.reserved_usd, 860);
    await event(
      'maintenance_fee_settled',
      { fee_id: 'F1', status: 'paid', receipt_number: 'R-1' },
      '2026-11-19T12:00:00-05:00',
    );
    await goto('/fees?patent=SYN-G1');
    const fee = page.locator('tbody tr').filter({ hasText: 'SYN-G1' });
    assert.match(await fee.innerText(), /Paid Nov 19, 2026 · \$860/);
    assert.doesNotMatch(await fee.innerText(), /\bOpen\b/);
    const issueAt = '2026-11-20T10:00:00-05:00';
    await advance(issueAt);
    await event(
      'office_action_issued',
      { patent_id: 'SYN-A1', oa_id: 'OA-42', document_id: 'SYN-OA-42' },
      issueAt,
    );
    await goto('/office-actions/OA-42');
    await page.getByText('Examined claims · v2').waitFor();
    await change('reset');
    await advance('2026-12-16T10:00:00-05:00');
    await goto('/office-actions/OA-41');
    const late = page.locator('.late');
    assert.match(await late.innerText(), /Past due.*1 month total required.*\$94/s);
    await goto('/responses/D1');
    await btn('Align extension to 1 month').click();
    await validate();
    await event('deadline_extended', { oa_id: 'OA-41', extension_months: 1 }, '2026-12-22T03:30:00Z');
    await goto('/responses/D1');
    assert.match(await page.locator('#validation').innerText(), /Extension \$0.*Already granted/s);
    await goto('/patents/SYN-A1/history');
    assert.match(await page.locator('tbody tr').first().innerText(), /Dec 21, 2026.*Deadline extended/s);
    await event('deadline_extended', { oa_id: 'OA-41', extension_months: 2 }, '2026-12-23T03:30:00Z');
    await goto('/responses/D1');
    assert.match(await page.locator('#validation').innerText(), /already granted/);
    await btn('Align extension to 2 months').click();
    await validate();
    assert.match(await page.locator('#validation').innerText(), /Extension \$0/);
    await advance('2027-03-16T10:00:00-04:00');
    await goto('/alerts');
    assert.match(await late.innerText(), /Past statutory maximum/);
    await change('load_seed', {
      data: require('../fixtures/seed-full.json'),
      virtual_now: '2026-12-31T12:00:00-05:00',
    });
    await goto('/search?query=battery+vehicle');
    await page.locator('article').first().waitFor();
    assert.ok((await page.locator('article').count()) >= 1);
    await goto('/search?number=11%2C212%2C000');
    await page.locator('h2 a[href="/patents/US11212000B2"]').waitFor();
    assert.equal(await page.locator('.thumbnail canvas').count(), 1);
    await page.locator('h2 a').click();
    assert.match(
      await page.locator('figcaption').first().innerText(),
      /^Figure \d+[a-z]? — Representative drawing$/i,
    );
    await goto('/search');
    await backFrom(page.locator('article h2 a').nth(12));
    await goto('/fees');
    assert.equal(await page.locator('tbody a').count(), 20);
    assert.equal(await page.locator('tbody a').first().innerText(), 'SYN-G1');
    await backFrom(page.locator('tbody a').nth(9));
    await page.getByRole('link', { name: 'Next' }).first().click();
    await page
      .getByText(/Page 2 of/)
      .first()
      .waitFor();
    await page.getByLabel('Status').selectOption('lapsed');
    await btn('Filter').click();
    await page.locator('tbody').getByText('Lapsed', { exact: true }).first().waitFor();
    assert.equal(await page.locator('tbody tr').filter({ hasText: 'SYN-G1' }).count(), 0);
    await goto('/alerts');
    await page.locator('.docket').first().waitFor();
    assert.equal(await page.locator('.docket').count(), 20);
    assert.match(await page.locator('.docket').first().innerText(), /OA-41/);
    await page.locator('aside').getByText('Next').first().click();
    await page
      .getByText(/Page 2 of/)
      .first()
      .waitFor();
    await page.getByLabel('Patent, action or alert').fill('OA-41');
    await btn('Filter').click();
    await page.locator('.docket').first().waitFor();
    assert.equal(await page.locator('.docket').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  } finally {
    await browser?.close();
    await infra.close();
    await host.close();
    fs.rmSync(stateDir, { recursive: true, force: true });
  }
  console.log('PASS browser');
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
