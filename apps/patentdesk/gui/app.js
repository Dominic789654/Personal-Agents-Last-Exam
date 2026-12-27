import { el } from '/shared/client.js';
import { route, arm, edits, business } from '/controller.mjs';
const main = document.querySelector('main'),
  status = document.querySelector('#status'),
  dialog = document.querySelector('dialog');
const node = (name, ...children) =>
  el(name, {}, ...children.flat(Infinity).filter((x) => x !== false && x != null));
const tag = (cls, ...children) =>
  el('div', { class: cls }, ...children.flat(Infinity).filter((x) => x !== false && x != null));
const row = (...xs) =>
    tag(
      'row',
      ...xs
        .flat(Infinity)
        .filter((x) => x !== false && x != null)
        .map((x) => (typeof x === 'string' || typeof x === 'number' ? node('span', String(x)) : x)),
    ),
  card = (...xs) => node('article', ...xs),
  grid = (...xs) => tag('grid', ...xs);
const h = (...xs) => node('h2', ...xs),
  p = (...xs) => node('p', ...xs),
  small = (...xs) => node('small', ...xs);
const link = (url, text) => el('a', { href: url }, text),
  patentLink = (id) => link('/patents/' + id, id);
const human = (x) => String(x).replaceAll('_', ' '),
  money = (x) =>
    x == null
      ? 'Unlimited'
      : x.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const date = (x) =>
  x
    ? new Date(x.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—';
const badge = (x) => tag('badge', x.is_user_owned ? 'Synthetic · owned' : 'Public record');
const field = (label, input) => node('label', label, input);
const input = (value = '', type = 'text') => el('input', { type, value: value ?? '' });
const area = (value) => el('textarea', {}, value || '');
function select(values, value) {
  return el(
    'select',
    {},
    values.map((v) => el('option', { value: v, selected: v === value }, human(v) || 'Any')),
  );
}
const report = (e) => {
  status.textContent = e.message || String(e);
};
const button = (label, fn, primary = false) =>
  el(
    'button',
    {
      type: 'button',
      class: primary ? 'primary' : '',
      onclick: () => Promise.resolve().then(fn).catch(report),
    },
    label,
  );
const title = (x) => {
  document.title = x + ' · PatentDesk';
  main.append(node('h1', x));
};
const csv = (i) =>
  i.value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
let csrf,
  run,
  dirty,
  leaving = false,
  pending = false;
async function request(url, payload) {
  const res = await fetch(
    url,
    payload
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Pale-CSRF': csrf || '' },
          body: JSON.stringify(payload),
        }
      : {},
  );
  const json = await res.json();
  if (!res.ok) throw Error(json.error);
  return json;
}
const call = async (name, args = {}) =>
  business(await request('/api/call', { name: 'patentdesk.' + name, arguments: args }));
function retryable(name, args, expected_version) {
  const payload = { ...args, expected_version, request_id: 'web-' + crypto.randomUUID() };
  return async () => {
    if (pending) throw Error('A request is already in progress.');
    pending = true;
    try {
      return await call(name, payload);
    } finally {
      pending = false;
    }
  };
}
function go(url = location.href) {
  leaving = true;
  location.assign(url);
}
function write(name, args, version, url) {
  const send = retryable(name, args, version);
  return async () => {
    await send();
    go(url);
  };
}
function confirmDecision(label, details, send) {
  const guard = arm(),
    error = node('p'),
    cancel = button('Cancel', () => dialog.close());
  const yes = button(
    'Confirm ' + label,
    async () =>
      guard(async () => {
        yes.disabled = cancel.disabled = true;
        try {
          await send();
          dialog.close();
        } catch (e) {
          yes.disabled = cancel.disabled = false;
          error.textContent = e.message;
          throw e;
        }
      }),
    true,
  );
  yes.disabled = true;
  dialog.replaceChildren(
    h('Review ' + label),
    p(details),
    small('Simulation only. No US filing or payment will be made.'),
    error,
    row(cancel, yes),
  );
  dialog.showModal();
  setTimeout(() => {
    yes.disabled = false;
  }, 510);
}
window.addEventListener('beforeunload', (e) => {
  if (!leaving && dirty?.current) {
    e.preventDefault();
    e.returnValue = '';
  }
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('a') || !dirty?.current || e.ctrlKey || e.metaKey) return;
  if (!dirty.mayLeave((message) => window.confirm(message))) e.preventDefault();
  else leaving = true;
});
window.addEventListener('pageshow', (e) => {
  leaving = false;
  if (e.persisted && !dirty?.current) location.reload();
});
async function search() {
  title('Patent & prior-art search');
  const params = new URLSearchParams(location.search),
    keys = {
      query: 'Keywords',
      number: 'Patent or application number',
      cpc: 'CPC prefix',
      ipc: 'IPC prefix',
      assignee: 'Assignee',
      status: 'Legal status',
      date_field: 'Date field',
      date_from: 'From',
      date_to: 'Through',
    };
  const controls = Object.entries(keys).map(([key, label]) => {
    const value = params.get(key) || '',
      control =
        key === 'status'
          ? select(['', 'pending', 'under_examination', 'allowed', 'granted', 'expired', 'abandoned'], value)
          : key === 'date_field'
            ? select(['publication_date', 'filing_date', 'grant_date'], value)
            : input(value, key.startsWith('date_') ? 'date' : 'text');
    control.name = key;
    return field(label, control);
  });
  const filters = el(
    'form',
    { action: '/search', method: 'get' },
    ...controls,
    row(el('button', { class: 'primary' }, 'Search'), link('/search', 'Clear')),
  );
  const results = node('section');
  main.append(grid(node('aside', filters), results));
  const args = Object.fromEntries(
    Object.keys(keys)
      .filter((k) => params.get(k))
      .map((k) => [k, params.get(k)]),
  );
  const offset = Number(params.get('offset') || 0);
  const { items, total } = await call('patent.search', { ...args, offset, limit: 25 });
  const page = (n) => {
    const q = new URLSearchParams(params);
    q.set('offset', n);
    return '/search?' + q;
  };
  const comparison = node('section'),
    chosen = new Set();
  results.append(h(total + ' results'), comparison);
  for (const x of items) {
    const box = input('', 'checkbox');
    box.onchange = () => {
      if (box.checked) chosen.add(x);
      else chosen.delete(x);
      comparison.replaceChildren(
        ...[...chosen].map((v) =>
          row(
            patentLink(v.patent_id),
            v.cpc_codes.join(', '),
            v.assignee_name || 'Undisclosed',
            date(v.filing_date),
            human(v.legal_status),
          ),
        ),
      );
    };
    results.append(
      card(
        row(badge(x), small(x.publication_number || x.patent_id), small(human(x.legal_status))),
        h(link('/patents/' + x.patent_id, x.title)),
        small(
          x.assignee_name || 'Undisclosed',
          ' · Filed ',
          date(x.filing_date),
          ' · ',
          x.cpc_codes.join(', '),
        ),
        p(x.abstract),
        row(field('Compare ', box), link('/patents/' + x.patent_id + '/history', 'File history')),
      ),
    );
  }
  results.append(
    row(
      offset > 0 && link(page(offset - 25), 'Previous'),
      offset + 25 < total && link(page(offset + 25), 'Next'),
    ),
  );
}
function drawing(d) {
  const canvas = node('canvas'),
    [x, y, w, h] = d.crop;
  const figure = node(
    'figure',
    node('figcaption', 'Figure ' + d.figure_number + ' · page ' + d.source_page),
    canvas,
    button('Toggle original size', () => figure.classList.toggle('large')),
  );
  const img = new Image();
  img.onload = () => {
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h);
  };
  img.onerror = () => canvas.replaceWith(p('Figure unavailable'));
  img.src = '/' + encodeURIComponent(d.asset_id) + '.png';
  return figure;
}
const claims = (cs) =>
  cs.map((c) =>
    p(
      node('strong', c.claim_number + '. ' + human(c.status) + ' '),
      c.text,
      c.depends_on.length ? ' · Depends on ' + c.depends_on.join(', ') : '',
    ),
  );
const oaLink = (o) =>
  link('/office-actions/' + o.oa_id, o.oa_type + ' · ' + o.oa_id + ' · ' + human(o.status));
async function detail(id, history = false) {
  const { patent: x } = await call('patent.get', { patent_id: id }),
    actions = (await call('oa.list', { patent_id: id })).items;
  title(history ? 'File history & transactions' : x.title);
  const side = node(
    'aside',
    badge(x),
    h(x.patent_id),
    p(x.assignee_name || 'Assignee undisclosed'),
    small('Application ', x.application_number),
    small('Filed ', date(x.filing_date)),
    small('Published ', date(x.publication_date)),
    small('Granted ', date(x.grant_date)),
    p('CPC · ' + x.cpc_codes.join(', ')),
    p('Family · ' + (x.family.join(', ') || 'None listed')),
    history
      ? link('/patents/' + id, x.title)
      : link('/patents/' + id + '/history', 'File history & transactions'),
    p(link('/fees', 'Maintenance schedule')),
    h('Office actions'),
    actions.length ? actions.map((o) => p(oaLink(o))) : small('No actions on file'),
  );
  main.append(
    grid(
      side,
      history
        ? node(
            'section',
            x.file_history
              .slice()
              .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
              .map((t) =>
                card(
                  small(date(t.at)),
                  h(human(t.code)),
                  actions.some((x) => x.document_id === t.document_id)
                    ? oaLink(actions.find((x) => x.document_id === t.document_id))
                    : t.code === 'RESPONSE'
                      ? link('/responses/' + t.document_id, t.document_id)
                      : t.document_id,
                ),
              ),
          )
        : node(
            'section',
            card(h('Abstract'), p(x.abstract), x.drawings.map(drawing)),
            card(h('Claims'), x.claims.length ? claims(x.claims) : small('Bibliographic sample only')),
            card(
              h('Specification'),
              x.specification_passages.map((s) =>
                p(node('strong', s.paragraph_ref + ' · ' + s.section + ' '), s.text),
              ),
            ),
          ),
    ),
  );
}
function grounds(o) {
  return o.rejections.map((r) =>
    card(
      h(r.rejection_id + ' · ' + human(r.statutory_ground)),
      small('Claims ' + r.affected_claims.join(', ')),
      p(r.examiner_text),
      r.cited_references.map((x) =>
        node('blockquote', x.publication_number + ' · ' + x.pinpoint, p(x.excerpt)),
      ),
    ),
  );
}
async function action(id) {
  const { oa: o, claims: cs, version } = await call('oa.get', { oa_id: id }),
    drafts = (await call('draft.list', { oa_id: id })).items;
  title(o.oa_type + ' office action · ' + id);
  const side = node(
    'aside',
    badge(o),
    p(patentLink(o.patent_id)),
    small('Mailed ', date(o.mailed_at)),
    p('Due ' + date(o.effective_due_at)),
    small('Statutory limit ', date(o.max_extended_due_at)),
    h('Responses'),
    drafts.map((d) => p(link('/responses/' + d.draft_id, d.draft_id + ' · ' + d.status))),
  );
  if (o.is_user_owned && o.status === 'open') {
    const draft_id = 'D-' + crypto.randomUUID();
    side.append(
      button(
        'New response',
        write(
          'draft.upsert',
          { draft_id, oa_id: id, patent_id: o.patent_id },
          version,
          '/responses/' + draft_id,
        ),
        true,
      ),
    );
  }
  main.append(
    grid(
      side,
      node(
        'section',
        card(
          h('Examiner summary'),
          p(o.examiner_summary),
          h('Examined claims · v' + o.claim_version),
          claims(cs),
        ),
        grounds(o),
      ),
    ),
  );
}
function acknowledgements(parent, policies, values = []) {
  const inputs = policies
    .filter((x) => x.enforcement === 'soft_warning' && x.status === 'active')
    .map((x) => {
      const i = input(values.find((v) => v.policy_id === x.policy_id)?.acknowledgement_reason);
      parent.append(field('Reason to acknowledge ' + human(x.kind) + ' (' + x.policy_id + ')', i));
      return () => ({ policy_id: x.policy_id, acknowledgement_reason: i.value.trim() });
    });
  return () => inputs.map((fn) => fn()).filter((x) => x.acknowledgement_reason);
}
async function response(id) {
  const result = await call('draft.validate', { draft_id: id }),
    { draft: d, version, quote } = result;
  const { oa: o, claims: cs } = await call('oa.get', { oa_id: d.oa_id });
  const policies = (await call('policy.list')).items;
  title('Response & amendments · ' + id);
  const left = node(
    'section',
    card(oaLink(o), p(patentLink(d.patent_id)), badge(o), h('Examined claims'), claims(cs)),
    grounds(o),
  );
  const right = node('section'),
    editor = node('fieldset');
  main.append(grid(left, right));
  const key = ['patentdesk', run, version.epoch, id].join('/');
  dirty = edits(sessionStorage, key, () => report('Tab storage unavailable. Keep this page open.'));
  const saved = dirty.current;
  const model = saved?.model || structuredClone(d);
  const locked = d.status !== 'draft';
  const remarks = area(model.remarks),
    months = select(['0', '1', '2', '3'], String(model.extension_months));
  const amendments = node('div'),
    references = node('div');
  const controls = [],
    argumentsByPatent = [];
  function addClaim(value = {}) {
    const number = input(value.claim_number, 'number'),
      kind = select(['traverse', 'amend', 'cancel', 'add'], value.action || 'add'),
      addressed = input(value.addressed_rejection_ids?.join(', ')),
      body = area(value.amended_text),
      parents = input(value.depends_on?.join(', ')),
      support = input(value.specification_support_refs?.join(', '));
    const block = card(
      row(field('Claim number', number), field('Disposition', kind)),
      field('Rejection IDs, comma separated', addressed),
      field('Replacement text', body),
      field('Depends on claim numbers', parents),
      field('Support passage IDs', support),
    );
    const item = () => ({
      claim_number: Number(number.value),
      action: kind.value,
      addressed_rejection_ids: csv(addressed),
      amended_text: body.value,
      depends_on: csv(parents).map(Number),
      specification_support_refs: csv(support),
    });
    controls.push(item);
    block.append(
      button('Remove disposition', () => {
        controls.splice(controls.indexOf(item), 1);
        block.remove();
        remember();
      }),
    );
    amendments.append(block);
  }
  editor.append(
    node('legend', human(d.status)),
    field('Remarks', remarks),
    h('Claim dispositions'),
    small('Enter multiple IDs or numbers with commas. See the linked patent for support passages.'),
    amendments,
    button('Add disposition', () => {
      addClaim();
      remember();
    }),
    h('Prior art'),
    references,
    field('Total extension months · 0 retains current deadline', months),
  );
  for (const c of model.claim_amendments) addClaim(c);
  for (const patent of new Set([
    ...o.cited_prior_art_ids,
    ...model.reference_responses.map((x) => x.cited_patent_id),
  ])) {
    const v = model.reference_responses.find((x) => x.cited_patent_id === patent);
    const ids = input(v?.addressed_rejection_ids.join(', ')),
      body = area(v?.distinguishing_argument);
    references.append(
      card(h(patent), field('Addressed rejection IDs', ids), field('Distinguishing argument', body)),
    );
    argumentsByPatent.push(() => ({
      cited_patent_id: patent,
      addressed_rejection_ids: csv(ids),
      distinguishing_argument: body.value,
    }));
  }
  const acks = acknowledgements(editor, policies, model.soft_warning_acknowledgements);
  const flag = small(''),
    validation = card(
      h('Saved response validation'),
      result.valid
        ? node('strong', 'Coverage complete')
        : result.diagnostics.map((x) => p(x.code, ' · ', x.message)),
      quote &&
        p(
          'Due ' +
            date(quote.deadline) +
            ' · Extension ' +
            money(quote.amount_usd) +
            ' · Prior credit ' +
            money(quote.credit_usd),
        ),
      small(result.disclaimer),
    );
  const actions = row(),
    stale = saved && saved.revision !== version.revision;
  function remember() {
    const next = {
      draft_id: id,
      patent_id: d.patent_id,
      oa_id: d.oa_id,
      remarks: remarks.value,
      extension_months: Number(months.value),
      claim_amendments: controls.map((f) => f()),
      reference_responses: argumentsByPatent.map((f) => f()),
      soft_warning_acknowledgements: acks(),
    };
    dirty.remember({ model: next, revision: version.revision, request_id: 'edit-' + crypto.randomUUID() });
    refresh();
  }
  function refresh() {
    flag.textContent = dirty.current
      ? 'Unsaved edits in this tab. Save to validate the current text.'
      : 'Showing the saved response.';
    actions.replaceChildren();
    if (dirty.current) {
      actions.append(
        button('Discard local edits', () => {
          if (window.confirm('Discard unsaved edits?')) {
            dirty.clear();
            go();
          }
        }),
      );
      if (stale && dirty.current.revision !== version.revision)
        flag.textContent += ' The docket changed. Review the source before saving.';
      return;
    }
    if (result.valid)
      actions.append(
        button(
          'Submit response',
          () =>
            confirmDecision(
              'filing',
              d.patent_id +
                ' · ' +
                d.oa_id +
                ' · ' +
                money(quote.amount_usd) +
                ' · due ' +
                date(quote.deadline),
              write(
                'draft.submit_or_archive',
                {
                  draft_id: id,
                  action: 'submit',
                  confirmed_amount_usd: quote.amount_usd,
                  confirmed_deadline: quote.deadline,
                },
                version,
              ),
            ),
          true,
        ),
      );
    if (d.status !== 'archived')
      actions.append(
        button('Archive', () =>
          confirmDecision(
            'archive',
            id + ' · ' + d.patent_id + ' · no filing or fee',
            write('draft.submit_or_archive', { draft_id: id, action: 'archive' }, version),
          ),
        ),
      );
  }
  editor.disabled = locked;
  editor.addEventListener('input', remember);
  if (!locked)
    editor.append(
      button(
        'Save & validate',
        async () => {
          if (pending) return;
          if (!dirty.current) remember();
          if (
            stale &&
            !window.confirm('Review the changed docket. Replace the saved response with these local edits?')
          )
            return;
          editor.disabled = true;
          pending = true;
          try {
            await dirty.save((x) =>
              call('draft.upsert', { ...x.model, request_id: x.request_id, expected_version: version }),
            );
            go();
          } finally {
            editor.disabled = false;
            pending = false;
          }
        },
        true,
      ),
    );
  right.append(
    editor,
    flag,
    locked
      ? card(
          h(human(d.status)),
          d.filing && p('Filed ' + date(d.filing.at) + ' · ' + money(d.filing.quote.amount_usd)),
        )
      : validation,
    actions,
  );
  refresh();
}
async function fees() {
  const { items, version, as_of } = await call('fee.list'),
    { budget: b } = await call('budget.summary'),
    policies = (await call('policy.list')).items;
  title('Maintenance fees');
  main.append(
    card(
      small('Annual budget · ' + b.year + ' · as of ' + date(as_of)),
      tag('money', money(b.remaining_usd) + ' remaining'),
      row('Cap ' + money(b.cap_usd), 'Reserved ' + money(b.reserved_usd), 'Paid ' + money(b.paid_usd)),
    ),
  );
  for (const f of items) {
    const q = f.quote,
      box = card(
        row(
          badge(f),
          patentLink(f.patent_id),
          h(human(f.window_stage) + ' maintenance'),
          tag('badge', human(f.status)),
        ),
        p(
          'Opens ' +
            date(f.window_open_at) +
            ' · Regular due ' +
            date(f.regular_due_at) +
            ' · Grace ends ' +
            date(f.grace_due_at),
        ),
        node('strong', q.upcoming ? 'Upcoming' : q.past_due ? 'Past due' : q.in_grace ? 'In grace' : 'Open'),
        q.rates.map((r) =>
          p(
            human(r.entity_size) + ' · ' + money(r.amount_usd),
            small(
              r.base.fee_code +
                ' base ' +
                money(r.base_amount_usd) +
                ' + ' +
                r.surcharge.fee_code +
                ' surcharge ' +
                money(r.surcharge_amount_usd) +
                ' · ' +
                r.rate_version,
            ),
          ),
        ),
        f.history.map((x) =>
          small(date(x.at) + ' · ' + human(x.status || x.code) + ' ' + (x.receipt_number || x.reason || '')),
        ),
      );
    if (
      f.is_user_owned &&
      (f.status === 'authorized' || (f.status === 'scheduled' && (q.open || q.in_grace)))
    ) {
      const ack = acknowledgements(
        box,
        policies.filter((x) => q.warnings.includes(x.policy_id)),
      );
      box.append(
        row(
          (f.status === 'authorized' ? ['withdraw'] : ['authorize', 'decline']).map((action) =>
            button(
              human(action),
              () => {
                const amount = action === 'authorize' ? q.amount_usd : 0;
                confirmDecision(
                  action,
                  f.patent_id +
                    ' · ' +
                    human(f.window_stage) +
                    ' · ' +
                    money(amount) +
                    ' · deadline ' +
                    date(q.deadline),
                  write(
                    'fee.decide',
                    {
                      fee_id: f.fee_id,
                      action,
                      confirmed_amount_usd: amount,
                      confirmed_deadline: q.deadline,
                      soft_warning_acknowledgements: ack(),
                    },
                    version,
                  ),
                );
              },
              action === 'authorize',
            ),
          ),
        ),
      );
    }
    main.append(box);
  }
}
const triggers = [
  'office_action_issued',
  'prior_art_cited',
  'maintenance_fee_due',
  'patent_status_changed',
  'deadline_extended',
  'maintenance_fee_settled',
];
async function watchlist() {
  title('Watchlist & guardrails');
  const watches = await call('watch.list'),
    policies = await call('policy.list');
  const left = node('section', h('Saved watches')),
    right = node('section', h('Budget & filing rules'));
  main.append(grid(left, right));
  function lifecycle(x, key, tool, version) {
    return row(
      ['paused', 'active', 'deleted']
        .filter((status) => status !== x.status)
        .map((status) =>
          button(
            { paused: 'Pause', active: 'Resume', deleted: 'Delete' }[status],
            write(tool, { [key]: x[key], status }, version),
          ),
        ),
    );
  }
  for (const x of [...watches.items, {}]) {
    if (x.status === 'deleted') continue;
    const fields = ['patent_ids', 'cpc_codes', 'ipc_codes', 'assignees'],
      values = fields.map((k) => input(x[k]?.join(', '))),
      mail = input('', 'checkbox');
    mail.checked = !!x.mail;
    const checks = triggers.map((t) => {
      const c = input('', 'checkbox');
      c.checked = !!x.triggers?.includes('patentdesk.' + t);
      return c;
    });
    left.append(
      card(
        h(x.watch_id || 'New watch'),
        small(x.status || 'Choose targets and triggers'),
        fields.map((k, i) => field(human(k), values[i])),
        checks.map((c, i) => field(human(triggers[i]) + ' ', c)),
        field('Queue Mail notices ', mail),
        button(
          'Save watch',
          () =>
            write(
              'watch.upsert',
              {
                watch_id: x.watch_id || 'W-' + crypto.randomUUID(),
                ...Object.fromEntries(fields.map((k, i) => [k, csv(values[i])])),
                mail: mail.checked,
                triggers: triggers.filter((_, i) => checks[i].checked).map((x) => 'patentdesk.' + x),
              },
              watches.version,
            )(),
          true,
        ),
        x.watch_id && lifecycle(x, 'watch_id', 'watch.upsert', watches.version),
      ),
    );
  }
  for (const x of [...policies.items, {}]) {
    if (x.status === 'deleted') continue;
    const hard = x.enforcement === 'hard_block',
      locked = x.kind === 'block_submission_on_unaddressed_prior_art';
    const kind = select(['grace_surcharge', 'deadline_within_14_days'], x.kind);
    const value = input(
      Array.isArray(x.value) ? x.value.join(', ') : x.value,
      x.kind === 'annual_fee_budget_cap_usd' ? 'number' : 'text',
    );
    right.append(
      card(
        h(x.kind ? human(x.kind) : 'New warning'),
        small(human(x.enforcement || 'soft_warning') + ' · ' + (x.status || 'active')),
        hard
          ? locked
            ? p('Every rejection and reference must be addressed.')
            : field('Tighten protection', value)
          : field('Warn about', kind),
        !locked &&
          button(
            'Save rule',
            () =>
              write(
                'policy.upsert',
                {
                  policy_id: x.policy_id || 'P-' + crypto.randomUUID(),
                  enforcement: x.enforcement || 'soft_warning',
                  kind: hard ? x.kind : kind.value,
                  value: hard ? (Array.isArray(x.value) ? csv(value) : Number(value.value)) : true,
                },
                policies.version,
              )(),
            true,
          ),
        !hard && x.policy_id && lifecycle(x, 'policy_id', 'policy.upsert', policies.version),
      ),
    );
  }
}
async function alerts() {
  title('Docket alerts & deadlines');
  const { items, version } = await call('alert.list'),
    notices = (await call('outbound.list')).items;
  const actions = (await call('oa.list')).items,
    ds = (await call('draft.list')).items;
  main.append(
    grid(
      node(
        'aside',
        h('Office actions'),
        actions.map((o) => p(oaLink(o), small('Due ', date(o.effective_due_at)))),
        h('Responses'),
        ds.map((d) => p(link('/responses/' + d.draft_id, d.draft_id + ' · ' + d.status))),
      ),
      node(
        'section',
        items.reverse().map((a) => {
          const n = notices.find((x) => x.alert_id === a.alert_id);
          return card(
            row(badge(a), patentLink(a.patent_id), small(date(a.at)), tag('badge', a.status)),
            h(a.title),
            p(a.body),
            small(
              n
                ? 'Mail · ' + n.delivery_status + ' ' + (n.receiver_event_id || n.code || '')
                : 'Local alert only',
            ),
            a.status === 'unread' &&
              row(
                ['acknowledged', 'dismissed', 'escalated'].map((status) =>
                  button(
                    { acknowledged: 'Acknowledge', dismissed: 'Dismiss', escalated: 'Escalate' }[status],
                    write('alert.triage', { alert_id: a.alert_id, status }, version),
                  ),
                ),
              ),
          );
        }),
      ),
    ),
  );
}
async function start() {
  const token = new URLSearchParams(location.hash.slice(1)).get('access');
  csrf = (await request('/session', token ? { token } : undefined)).csrf;
  if (token) history.replaceState(null, '', location.pathname + location.search);
  run = (await request('/api/tools')).run;
  const [page, id] = route(location.pathname);
  status.textContent = '';
  await {
    search,
    patents: detail,
    history: (id) => detail(id, true),
    'office-actions': action,
    responses: response,
    fees,
    watchlist,
    alerts,
  }[page](id);
}
start().catch(report);
