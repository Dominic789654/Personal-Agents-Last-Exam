#!/usr/bin/env node
'use strict';
// Offline preflight. Keep evidence and replay manifests outside the Core seed.
const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const { day } = require('../src/calendar.cjs'),
  { windowDates, stages } = require('../src/fees.cjs');
const plugin = require('../plugin.cjs'),
  { compile } = require('../tests/schema-validator.cjs');
const root = path.resolve(__dirname, '..'),
  dir = path.join(root, 'schemas');
const valid = compile(require('../schemas/seed.schema.json'), dir);
const validEvent = compile(require('../schemas/events.schema.json'), dir);
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
function audit(seed, manifest, catalog = require('../contribution/assets.catalog.json')) {
  const errors = [];
  const expect = (ok, why) => {
    if (!ok) errors.push(why);
  };
  expect(valid(seed), 'Seed schema');
  try {
    plugin.validateSeed({ binding: require('../fixtures/binding.json') }, seed);
  } catch (e) {
    errors.push(e.message);
  }
  const pub = seed.patents.filter((p) => p.provenance === 'real_public');
  const grants = pub.filter((p) => p.cohort === 'maintenance'),
    apps = pub.filter((p) => p.cohort === 'prosecution'),
    recent = pub.filter((p) => p.cohort === 'recent');
  const counts = {
    public: pub.length,
    maintenance: grants.length,
    prosecution: apps.length,
    recent: recent.length,
  };
  expect(
    pub.length === 270 && new Set(pub.map((p) => p.application_number.replace(/\D/g, ''))).size === 270,
    '270 distinct applications',
  );
  expect(
    grants.length === 150 && apps.length === 90 && recent.length === 30,
    'Cohorts must be 150 / 90 / 30',
  );
  expect(new Set(pub.flatMap((p) => p.cpc_codes.map((c) => c.slice(0, 3)))).size >= 6, 'Six CPC classes');
  const inScope = (d) => d >= '2025-01-01' && d <= '2026-12-31';
  for (const stage of stages) {
    const rows = grants.filter((p) => p.selected_stage === stage);
    expect(rows.length === 50, stage + ' needs 50 grants');
    for (const p of rows) {
      const dates = windowDates(p.grant_date, stage);
      const fees = seed.fees.filter((f) => f.patent_id === p.patent_id && f.window_stage === stage);
      expect(
        p.patent_type === 'utility' &&
          inScope(dates.regular_due_at) &&
          fees.some((f) => f.history.some((h) => h.code && h.at && day(h.at) >= dates.window_open_at)),
        p.patent_id + ' missing fee history or incorrect window',
      );
      expect(manifest.in_force_at_open?.includes(p.patent_id), p.patent_id + ' needs an in-force check');
    }
  }
  for (const p of apps)
    expect(
      p.publication_date >= '2022-01-01' &&
        p.publication_date <= '2026-12-31' &&
        seed.office_actions.some(
          (o) => o.patent_id === p.patent_id && o.rejections.some((r) => r.cited_references.length),
        ),
      p.patent_id + ' missing public action or citations',
    );
  for (const p of recent) expect(p.publication_date?.startsWith('2026-'), p.patent_id + ' publication year');
  for (const m of ['2026-11', '2026-12'])
    expect(
      recent.some((p) => p.publication_date?.startsWith(m)),
      m + ' anchor',
    );
  const docs = new Set(),
    crops = new Set(),
    sheets = new Set();
  for (const row of manifest.sources || []) {
    const clean =
      row.screening?.copyright_notice === false &&
      row.screening.mask_work_notice === false &&
      row.screening.figure_notice === false;
    expect(
      clean &&
        row.reuse === 'cleared' &&
        /^https:\/\//.test(row.source_url) &&
        row.version &&
        row.document_id &&
        row.retrieved_at &&
        row.represented_date &&
        /^[a-f0-9]{64}$/.test(row.sha256),
      '37 CFR 1.71(d)/(e) and 1.84(s) clearance or provenance missing for ' + row.document_id,
    );
    docs.add(row.document_id);
  }
  const assets = new Map();
  let bytes = 0;
  for (const a of catalog.assets) {
    const file = a.storage.path;
    if (!/^assets\/[A-Za-z0-9_-]+\.png$/.test(file)) {
      errors.push('Expected local PNG ' + a.asset_id);
      continue;
    }
    const b = fs.readFileSync(path.join(root, file));
    bytes += b.length;
    expect(
      b.length === a.integrity.bytes &&
        crypto.createHash('sha256').update(b).digest('hex') === a.integrity.sha256 &&
        b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' &&
        a.mime_type === 'image/png',
      a.asset_id + ' invalid image',
    );
    assets.set(a.asset_id, [b.readUInt32BE(16), b.readUInt32BE(20)]);
  }
  expect(bytes <= 1048576 && catalog.assets.length <= 64, 'Reference profile exceeded');
  const checkDoc = (id) => expect(docs.has(id), 'Unscreened document ' + id);
  for (const p of [...pub, ...seed.cited_documents]) checkDoc(p.publication_number);
  for (const p of pub) {
    const d = p.drawings[0];
    if (!d) {
      errors.push('Missing figure ' + p.patent_id);
      continue;
    }
    const [x, y, w, h] = d.crop,
      [width, height] = assets.get(d.asset_id) || [];
    expect(x + w <= width && y + h <= height && w > 0 && h > 0, 'Crop out of range ' + p.patent_id);
    sheets.add(d.asset_id);
    crops.add([d.asset_id, ...d.crop].join(':'));
  }
  expect(
    sheets.size === 30 &&
      crops.size === 270 &&
      [...sheets].every((s) => pub.filter((x) => x.drawings[0]?.asset_id === s).length === 9),
    '30 sheets of nine distinct crops',
  );
  for (const o of [...seed.office_actions, ...seed.documents]) {
    if (pub.some((x) => x.patent_id === o.patent_id)) checkDoc(o.document_id);
    for (const r of o.rejections)
      for (const ref of r.cited_references) {
        try {
          pluginReference(seed, ref);
        } catch {
          errors.push('Unresolved pinpoint ' + ref.reference_id);
        }
      }
  }
  const months = Object.fromEntries(
    Array.from({ length: 24 }, (_, i) => [
      String(2025 + Math.floor(i / 12)) + '-' + String(1 + (i % 12)).padStart(2, '0'),
      { facts: 0, replay: 0, by_source: {} },
    ]),
  );
  const dates = new Set(),
    seen = new Set(),
    replayIds = new Set();
  let excluded = 0;
  for (const fact of manifest.facts || []) {
    const d = day(fact.at),
      p = seed.patents.find((x) => x.patent_id === fact.patent_id);
    if (!inScope(d) || fact.projected) {
      excluded++;
      continue;
    }
    expect(
      p &&
        fact.source_id &&
        fact.source_event_id &&
        ['transaction', 'mailing', 'citation', 'fee'].includes(fact.kind) &&
        (p.provenance === fact.provenance ||
          (p.is_user_owned && fact.provenance === 'synthetic_period_completion')),
      'Bad dated source ' + fact.source_event_id,
    );
    const key = JSON.stringify([fact.patent_id, fact.source_event_id]);
    if (seen.has(key)) continue;
    seen.add(key);
    dates.add(d);
    const m = months[d.slice(0, 7)],
      source = fact.provenance + '/' + fact.source_id;
    m.facts++;
    m.by_source[source] = (m.by_source[source] || 0) + 1;
  }
  for (const e of manifest.replay || []) {
    const d = day(e.at);
    expect(
      validEvent(e) && !e.payload.delivery_receipt && inScope(d) && !replayIds.has(e.event_id),
      'Invalid replay ' + e.event_id,
    );
    if (inScope(d) && !replayIds.has(e.event_id)) months[d.slice(0, 7)].replay++;
    replayIds.add(e.event_id);
  }
  const gaps = Object.keys(months).filter((m) => !months[m].facts);
  expect(!gaps.length, 'Missing months ' + gaps.join(', '));
  expect(replayIds.size >= 450 && replayIds.size <= 600, '450–600 replay events');
  const sorted = [...dates].sort();
  return {
    passed: !errors.length,
    errors,
    counts,
    bytes,
    assets: catalog.assets.length,
    months,
    gaps,
    excluded,
    distinct_dates: dates.size,
    earliest: sorted[0],
    latest: sorted.at(-1),
    facts: seen.size,
    replay: replayIds.size,
  };
}
const { resolveReference: pluginReference } = require('../src/model.cjs').domain;
module.exports = { audit };
if (require.main === module) {
  try {
    const seed = read(process.argv[2] || path.join(root, 'fixtures/seed-full.json'));
    const manifest = read(process.argv[3] || path.join(root, 'fixtures/corpus-manifest.json'));
    const result = audit(seed, manifest);
    console.log(JSON.stringify(result, null, 2));
    if (!result.passed) process.exitCode = 1;
  } catch (e) {
    console.error('Corpus preflight failed', e.message);
    process.exitCode = 1;
  }
}
