'use strict';
// Run from the public checkout. No external sites or real accounts are contacted.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');
const { start } = require('../../../runtime/web/server.cjs');
const { Client } = require('../../../runtime/client.cjs');
const { publish } = require('../src/publisher.cjs');
const app = path.resolve(__dirname, '..');
const root = path.resolve(app, '../..');
const registry = path.join(app, 'registry.json');
const mailRegistry = path.join(root, 'examples/registry.mail.json');
const run = 'docket',
  profile = 'sandbox',
  viewport = { width: 1280, height: 800 };
const scenario = require('../examples/scenario.json');
const full = require('../fixtures/seed-full.json');
const minimal = require('../fixtures/minimal.json');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

// Retain write receipts and relevant fields of reads. Never log HTTP headers,
// access URLs, raw snapshots, or the receiver's unrelated mail.
function project(r) {
  const { status, version, message, total, valid, diagnostics, budget, items, patent, oa, messages } = r;
  if (r.quality) {
    const { automated_pass, submission_ready, counts } = r.quality;
    return { ...r, quality: { automated_pass, submission_ready, counts } };
  }
  if (status !== 'ok' && !r.snapshot) return r;
  return {
    status,
    version,
    total,
    valid,
    diagnostics,
    budget,
    message,
    inbox_count: messages?.length,
    virtual_now: r.snapshot?.virtual_now,
    patent: patent && {
      id: patent.patent_id,
      drawings: patent.drawings,
      claim_version: patent.claim_version,
      history_count: patent.file_history.length,
      response: patent.file_history.find((x) => x.code === 'RESPONSE'),
    },
    oa: oa && { id: oa.oa_id, status: oa.status, rejections: oa.rejections },
    items:
      items?.length <= 8
        ? items.map((x) => ({
            id: x.watch_id || x.policy_id || x.alert_id || x.fee_id || x.draft_id || x.oa_id || x.patent_id,
            status: x.status || x.delivery_status,
            receiver_event_id: x.receiver_event_id,
            amount: x.quote?.amount_usd,
            deadline: x.quote?.deadline,
            value: x.value,
            remarks: x.remarks,
          }))
        : undefined,
  };
}
async function main() {
  const stateDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'patentdesk-'));
  const cleanup = [],
    log = [],
    errors = [],
    frames = [];
  const keep = (resource) => {
    cleanup.unshift(resource);
    return resource;
  };
  async function connect(role, options, name = 'patentdesk') {
    const c = keep(new Client(name, role, run, stateDir, 'evidence', options));
    await c.initialize();
    return {
      call: async (tool, args = {}) => {
        const result = await c.call(tool, args);
        const request = { ...args };
        if (tool === 'env.load_seed') {
          const file = args.data === full ? 'seed-full.json' : 'minimal.json';
          request.data = {
            file: 'fixtures/' + file,
            sha256: sha(fs.readFileSync(path.join(app, 'fixtures', file))),
          };
        }
        log.push({ via: name ? name + '/' + role : 'router', tool, args: request, result: project(result) });
        return result;
      },
    };
  }
  try {
    const host = keep(await start({ app: 'patentdesk', registry, run, profile, stateDir }));
    const agent = await connect('agent', { registry });
    const infra = await connect('infra', { registry });
    const read = async (name, args) => {
      const r = await agent.call('patentdesk.' + name, args);
      assert.equal(r.status, 'ok', r.message);
      return r;
    };
    async function manage(tool, args = {}) {
      const { version } = await infra.call('env.snapshot');
      const r = await infra.call('env.' + tool, { expected_version: version, ...args });
      assert.equal(r.status, ['load_seed', 'reset'].includes(tool) ? 'ready' : 'committed', r.message);
      return r;
    }
    const load = (data, virtual_now) => manage('load_seed', { data, virtual_now });
    const loaded = await load(full, '2026-12-31T12:00:00-05:00');
    assert.equal(loaded.quality.counts.ready_assets, 31);
    const browser = keep(await chromium.launch({ channel: process.env.PALE_BROWSER_CHANNEL || undefined }));
    const page = await browser.newPage({ viewport, locale: 'en-US', timezoneId: 'America/New_York' });
    page.setDefaultTimeout(12000);
    function observe(p, server) {
      // Record the real Agent reply before the browser navigates away. Chrome
      // can discard a POST response body as soon as its document is replaced.
      const call = server.client.call.bind(server.client);
      server.client.call = async (tool, args) => {
        const r = await call(tool, args);
        log.push({ via: 'web', tool, args, result: project(r) });
        return r;
      };
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('console', (e) => {
        if (e.type() === 'error')
          errors.push({ app: server.app, path: new URL(e.location().url).pathname, text: e.text() });
      });
    }
    observe(page, host);
    async function shot(id, p = page) {
      const file = id + '.png';
      const png = await p.screenshot({ path: path.join(stateDir, file) });
      assert.equal(png.readUInt32BE(16), viewport.width);
      assert.equal(png.readUInt32BE(20), viewport.height);
      frames.push(file);
      log.push({ frame: file, route: new URL(p.url()).pathname, sha256: sha(png) });
      console.log(file);
    }
    const button = (name, scope = page) => scope.getByRole('button', { name, exact: true });
    const link = (name) => page.getByRole('link', { name, exact: true });
    const visible = (text) => page.getByText(text, { exact: false }).first().waitFor();
    const center = (locator) => locator.evaluate((x) => x.scrollIntoView({ block: 'center' }));
    const go = async (route) => {
      await page.goto(host.url + route);
      await page.locator('main article').first().waitFor();
    };
    async function navigate(action) {
      await Promise.all([page.waitForEvent('framenavigated', (f) => f === page.mainFrame()), action()]);
      await page.locator('main article').first().waitFor();
    }
    const clickThrough = (control) => navigate(() => control.click());
    const reload = () => navigate(() => page.reload());
    const confirm = page.locator('dialog button.primary');
    const dismiss = () => button('Cancel').click();
    const status = (text) => page.locator('#status').filter({ hasText: text }).waitFor();
    const policy = page.locator('article').filter({ hasText: 'annual fee budget cap usd' });

    // Research, detail, history and public Office Action.
    await page.goto(host.accessUrl);
    await visible('275 results');
    const session = await (await page.request.get(host.url + '/session')).json();
    const forbidden = { name: 'env.snapshot', arguments: {} };
    const denied = await page.request.post(host.url + '/api/call', {
      headers: { Origin: host.url, 'X-Pale-CSRF': session.csrf },
      data: forbidden,
    });
    assert.equal(denied.status(), 403);
    const reason = await denied.json();
    assert.equal(reason.error, 'Business operation not permitted');
    log.push({ via: 'web/HTTP', request: forbidden, status: denied.status(), reason });
    await link('Research').click();
    await visible('275 results');
    const query = { cpc: 'G06', assignee: 'Samsung Electronics' };
    await page.getByLabel('CPC prefix').fill(query.cpc);
    await page.getByLabel('Assignee').fill(query.assignee);
    await shot('01-filter');
    await clickThrough(button('Search'));
    const found = await read('patent.search', query);
    assert.equal(found.total, 3);
    for (const x of found.items) {
      assert.equal(x.provenance, 'real_public');
      assert.ok(x.cpc_codes.some((c) => c.startsWith(query.cpc)) && x.assignee_name.includes(query.assignee));
    }
    await visible('3 results');
    await shot('01-cards');
    for (const box of await page.getByLabel('Compare').all()) await box.check();
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('01-results');
    const patent_id = 'US20240354448A1',
      oa_id = 'OA-18390736';
    await clickThrough(link(patent_id));
    const { patent } = await read('patent.get', { patent_id });
    assert.equal(patent.drawings[0].asset_id, 'sheet-18');
    await page.waitForFunction(() => document.querySelector('canvas')?.width === 340);
    await shot('02-detail');
    await center(page.locator('figure'));
    await shot('02-drawing');
    await center(page.getByRole('heading', { name: 'Specification' }));
    await shot('02-claims');
    await clickThrough(link('File history & transactions'));
    await visible('File history & transactions');
    assert.ok(patent.file_history.length);
    await shot('02-history');
    await clickThrough(page.locator('aside a').filter({ hasText: oa_id }));
    const { oa } = await read('oa.get', { oa_id });
    const ref = oa.rejections[0].cited_references[0];
    const doc = full.cited_documents.find((d) => d.patent_id === ref.cited_patent_id);
    assert.ok(
      doc.specification_passages.some(
        (p) => p.paragraph_ref === ref.pinpoint && p.text.includes(ref.excerpt),
      ),
    );
    await visible(ref.pinpoint);
    await shot('03-action');
    await center(page.locator('blockquote').first());
    await shot('03-pinpoint');

    // Private prosecution. Prove both the disabled UI path and backend refusal.
    const now = '2026-11-18T12:00:00-05:00';
    await load(minimal, now);
    await go('/office-actions/OA-41');
    await shot('04-open');
    await clickThrough(link('D1 · draft'));
    const remarks = page.getByLabel('Remarks'),
      argument = page.getByLabel('Distinguishing argument');
    const save = button('Save & validate'),
      submit = button('Submit response');
    const validate = () => read('draft.validate', { draft_id: 'D1' });
    const owned = async () => (await read('patent.get', { patent_id: 'SYN-A1' })).patent;
    assert.equal((await owned()).claim_version, 1);
    await argument.fill('');
    await clickThrough(save);
    await visible('UNADDRESSED_PRIOR_ART_BLOCK');
    assert.equal(await submit.count(), 0);
    const bad = await validate();
    assert.equal(bad.valid, false);
    const refused = await agent.call('patentdesk.draft.submit_or_archive', {
      draft_id: 'D1',
      action: 'submit',
      confirmed_amount_usd: bad.quote.amount_usd,
      confirmed_deadline: bad.quote.deadline,
      expected_version: bad.version,
      request_id: 'incomplete',
    });
    assert.deepEqual(refused.version, bad.version);
    assert.match(JSON.stringify(refused), /UNADDRESSED_PRIOR_ART_BLOCK/);
    await center(save);
    await shot('04-incomplete');
    await argument.fill(minimal.drafts[0].reference_responses[0].distinguishing_argument);
    await clickThrough(save);
    await visible('Coverage complete');
    const good = await validate();
    assert.equal(good.valid, true);
    await center(submit);
    await shot('04-ready');
    await submit.click();
    await dismiss();
    assert.deepEqual((await validate()).version, good.version);
    await submit.click();
    assert.equal(await confirm.isDisabled(), true);
    await confirm.evaluate((b) => b.click());
    await shot('04-arming');
    assert.equal(await confirm.isDisabled(), true);
    assert.equal((await validate()).draft.status, 'draft');
    await page.waitForSelector('dialog button.primary:enabled');
    await navigate(() =>
      confirm.evaluate((b) => {
        b.click();
        b.click();
      }),
    );
    await visible('Filed Nov');
    await center(page.getByText('Filed Nov'));
    await shot('04-filed');
    await reload();
    await visible('Filed Nov');
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('04-reload');
    const filed = await validate(),
      changed = await owned();
    assert.equal(filed.draft.status, 'submitted');
    assert.equal(filed.version.revision, good.version.revision + 1);
    assert.equal(changed.claim_version, 2);
    assert.deepEqual(changed.claims, filed.draft.filing.claims);
    assert.equal(
      changed.file_history.filter((t) => t.code === 'RESPONSE' && t.document_id === 'D1').length,
      1,
    );
    assert.equal((await read('oa.get', { oa_id: 'OA-41' })).oa.status, 'responded');
    assert.equal(
      log.filter((x) => x.via === 'web' && x.tool === 'patentdesk.draft.submit_or_archive').length,
      1,
    );
    await clickThrough(link('SYN-A1'));
    await clickThrough(link('File history & transactions'));
    await link('D1').waitFor();
    await shot('04-history');

    // Requote the same open window across midnight in New York.
    await load(minimal, '2025-01-18T23:59:59-05:00');
    await go('/fees');
    const fee = (id) => page.locator('article').filter({ has: link(id) });
    const f3 = fee('SYN-G3');
    const budget = async () => (await read('budget.summary')).budget;
    const quote = async (id) => (await read('fee.list')).items.find((f) => f.fee_id === id).quote;
    assert.equal((await quote('F3')).amount_usd, 800);
    await center(f3);
    await shot('05-old');
    await manage('advance_time', { virtual_now: '2025-01-19T00:00:00-05:00', request_id: 'rates' });
    await reload();
    assert.equal((await quote('F3')).amount_usd, 860);
    await f3.getByLabel(/Reason to acknowledge/).fill('Reviewed January 21 deadline and revised rate.');
    await center(f3);
    await shot('05-new');
    await button('authorize', f3).click();
    await shot('05-confirm');
    await clickThrough(confirm);
    await button('withdraw', f3).waitFor();
    assert.equal((await budget()).reserved_usd, 860);
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('05-reserved');
    await button('withdraw', f3).click();
    await shot('05-withdraw');
    await clickThrough(confirm);
    await visible('cancelled withdrawn');
    assert.deepEqual((await budget()).entries, []);
    await center(f3);
    await shot('05-released');
    await manage('advance_time', { virtual_now: now, request_id: 'new-year' });
    await go('/watchlist');
    await policy.getByLabel('Tighten protection').fill('800');
    await clickThrough(button('Save rule', policy));
    assert.equal((await budget()).cap_usd, 800);
    await clickThrough(link('Maintenance fees'));
    await button('authorize', fee('SYN-G1')).click();
    await confirm.click();
    await status('HARD_BUDGET_CAP_EXCEEDED');
    await shot('05-denied');
    assert.deepEqual((await budget()).entries, []);
    await dismiss();

    // Lifecycle and policy refusal.
    await go('/watchlist');
    const watch = (text) =>
      page.locator('article').filter({ has: page.getByRole('heading', { name: text }) });
    const fresh = watch('New watch');
    await fresh.getByLabel('patent ids').fill('SYN-A1');
    await fresh.getByLabel('prior art cited').check();
    await fresh.getByLabel('Queue Mail notices').check();
    await center(fresh);
    await shot('06-new');
    await clickThrough(button('Save watch', fresh));
    const listWatch = async () => (await read('watch.list')).items.find((x) => x.watch_id.startsWith('W-'));
    const created = await listWatch();
    assert.equal(created.status, 'active');
    const saved = watch(created.watch_id);
    await center(saved);
    await shot('06-active');
    await clickThrough(button('Pause', saved));
    assert.equal((await listWatch()).status, 'paused');
    await center(saved);
    await shot('06-paused');
    await clickThrough(button('Delete', saved));
    assert.equal((await listWatch()).status, 'deleted');
    assert.equal(await saved.count(), 0);
    await center(fresh);
    await shot('06-deleted');
    await policy.getByLabel('Tighten protection').fill('2500');
    await button('Save rule', policy).click();
    await status('HARD_POLICY_IMMUTABLE');
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('06-refused');
    await reload();
    assert.equal(await policy.getByLabel('Tighten protection').inputValue(), '800');
    await shot('06-protected');

    // Disconnect just one save before it reaches the Host. Keep the same tab.
    await load(minimal, now);
    await go('/responses/D1');
    const edit = 'Reviewed the two optical pulses against the cited passive cut sheet.';
    await remarks.fill(edit);
    await shot('08-edit');
    await page.route(
      '**/api/call',
      (route) => {
        log.push({ offline_attempt: route.request().postDataJSON() });
        return route.abort('internetdisconnected');
      },
      { times: 1 },
    );
    await save.click();
    await status('fetch');
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('08-offline');
    assert.equal(await remarks.inputValue(), edit);
    page.once('dialog', (d) => d.accept());
    await reload();
    assert.equal(await remarks.inputValue(), edit);
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('08-restored');
    const before = await validate();
    assert.notEqual(before.draft.remarks, edit);
    const other = await agent.call('patentdesk.alert.triage', {
      alert_id: 'welcome',
      status: 'dismissed',
      request_id: 'independent',
      expected_version: before.version,
    });
    assert.equal(other.status, 'committed');
    await save.click();
    await status('VERSION_CONFLICT');
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('08-conflict');
    assert.equal(await remarks.inputValue(), edit);
    page.once('dialog', (d) => d.dismiss());
    await link('Research').click();
    assert.equal(await remarks.inputValue(), edit);
    page.once('dialog', (d) => d.accept());
    await reload();
    await visible('The docket changed');
    await center(save);
    await shot('08-review');
    page.once('dialog', (d) => d.accept());
    await clickThrough(save);
    await visible('Coverage complete');
    assert.equal((await validate()).draft.remarks, edit);
    await center(submit);
    await shot('08-saved');
    await clickThrough(link('Docket'));
    await visible('dismissed');
    await shot('08-reflected');

    // Real Mail dependency, in the same run. Reset the source independently.
    const mailHost = keep(await start({ app: 'mail', registry: mailRegistry, run, profile, stateDir }));
    const mail = await connect('agent', { registry: mailRegistry }, 'mail');
    const mailInfra = await connect('infra', { registry: mailRegistry }, 'mail');
    const clock = await mailInfra.call('env.advance_time', {
      expected_version: (await mailInfra.call('env.snapshot')).version,
      virtual_now: scenario.at,
      request_id: 'sync-mail',
    });
    assert.equal(clock.status, 'committed');
    const inbox = () => mail.call('mail.search', { folder: 'inbox' });
    const initial = await inbox();
    let deliveredInbox;
    for (const granted of [true, false]) {
      const config = structuredClone(require('../examples/router.json'));
      if (!granted) config.publishers[0].allowed_recipients[0].account_id = 'other';
      const file = path.join(stateDir, 'grant-' + granted + '.json');
      fs.writeFileSync(file, JSON.stringify(config));
      const router = await connect(
        null,
        {
          commandArgs: [
            path.join(root, 'runtime/messaging/service.cjs'),
            '--config',
            file,
            '--publisher',
            'patentdesk',
            '--run',
            run,
            '--state-dir',
            stateDir,
          ],
        },
        null,
      );
      await manage('reset');
      assert.equal((await read('outbound.list')).items.length, 0);
      const prior = await inbox();
      assert.equal(prior.messages.length, initial.messages.length + (granted ? 0 : 1));
      if (!granted) assert.deepEqual(prior, deliveredInbox);
      if (granted) {
        await reload();
        await visible('Local alert only');
        await shot('07-before');
      }
      await manage('apply_event', { event: scenario });
      await reload();
      await visible('Mail · queued');
      const [notice] = (await read('outbound.list')).items;
      assert.equal(notice.delivery_status, 'queued');
      if (granted) {
        await shot('07-queued');
        const card = page.locator('article').filter({ hasText: 'Mail · queued' });
        await clickThrough(button('Acknowledge', card));
        await visible('acknowledged');
        await shot('07-triage');
      }
      const r = await publish({ agent, infra, router, alert_id: notice.alert_id, recipient: 'mail-maya' });
      assert.equal(r.local.status, 'committed');
      const out = (await read('outbound.list')).items[0];
      const alert = (await read('alert.list')).items.find((a) => a.alert_id === notice.alert_id);
      assert.equal(alert.status, granted ? 'acknowledged' : 'unread');
      await reload();
      await visible('Mail · ' + (granted ? 'delivered' : 'rejected'));
      if (!granted) {
        assert.equal(r.delivery.code, 'recipient_not_authorized');
        assert.equal(out.delivery_status, 'rejected');
        assert.deepEqual(await inbox(), prior);
        await shot('07-denied');
        continue;
      }
      assert.equal(out.receiver_event_id, r.delivery.event_id);
      assert.equal(r.delivery.status, 'committed');
      await shot('07-delivered');
      const received = await mail.call('mail.get', { id: r.delivery.event_id });
      assert.equal(received.message.account_id, 'mail-maya');
      assert.equal(Date.parse(received.message.received_at), Date.parse(scenario.at));
      assert.equal(received.message.body, notice.body);
      const retry = await router.call('router.publish', { request_id: 'again', message: r.message });
      assert.equal(retry.duplicate, true);
      const after = await inbox();
      deliveredInbox = after;
      assert.equal(after.messages.length, prior.messages.length + 1);
      assert.deepEqual(after.version, received.version);
      const reader = await browser.newPage({ viewport, locale: 'en-US', timezoneId: 'America/New_York' });
      observe(reader, mailHost);
      await reader.goto(mailHost.accessUrl);
      await reader.locator('.record-title').filter({ hasText: notice.title }).click();
      await reader.locator('.mail-reader').filter({ hasText: notice.body }).waitFor();
      await shot('07-inbox', reader);
    }

    const offline = errors.filter(
      (e) => e.path === '/api/call' && e.text.includes('ERR_INTERNET_DISCONNECTED'),
    );
    assert.equal(offline.length, 1);
    assert.deepEqual(
      errors.filter(
        (e) =>
          !offline.includes(e) && !(e.app === 'mail' && e.path === '/favicon.ico' && e.text.includes('404')),
      ),
      [],
    );
    const evidence = path.join(app, 'evidence');
    fs.mkdirSync(path.join(evidence, 'gui'), { recursive: true });
    const report = JSON.stringify(
      {
        captured: new Date().toISOString(),
        run,
        profile,
        account: minimal.account_id,
        viewport,
        node: process.version,
        host: require('../../../package.json').version,
        playwright: require('playwright/package.json').version,
        browser: browser.version(),
        errors,
        log,
      },
      null,
      2,
    );
    assert.doesNotMatch(report, /\/Users\/|#access=|csrf|\/private\/var\//i);
    for (const file of frames) fs.copyFileSync(path.join(stateDir, file), path.join(evidence, 'gui', file));
    fs.writeFileSync(path.join(evidence, 'receipts.json'), report + '\n');
    console.log('PASS', frames.length, 'frames');
  } finally {
    await Promise.all(cleanup.map((item) => item.close()));
    fs.rmSync(stateDir, { recursive: true, force: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
