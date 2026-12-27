'use strict';
const { day, roll, months } = require('./calendar.cjs');
const { check, nonblank, warnings, allow } = require('./rules.cjs');
const stages = ['3.5_year', '7.5_year', '11.5_year'];
const entities = ['large', 'small', 'micro'];
// USPTO Patent fees, maintenance and non-provisional extension rows.
// Columns are explicit, including discounted rates. Never round a percentage.
const rows = [
  ['1551/2551/3551', '1.20(e)', [2000, 800, 400], [2150, 860, 430]],
  ['1552/2552/3552', '1.20(f)', [3760, 1504, 752], [4040, 1616, 808]],
  ['1553/2553/3553', '1.20(g)', [7700, 3080, 1540], [8280, 3312, 1656]],
  ['1554/2554/3554', '1.20(h)', [500, 200, 100], [540, 216, 108]],
  ['1555/2555/3555', '1.20(h)', [500, 200, 100], [540, 216, 108]],
  ['1556/2556/3556', '1.20(h)', [500, 200, 100], [540, 216, 108]],
  ['1251/2251/3251', '1.17(a)(1)', [220, 88, 44], [235, 94, 47]],
  ['1252/2252/3252', '1.17(a)(2)', [640, 256, 128], [690, 276, 138]],
  ['1253/2253/3253', '1.17(a)(3)', [1480, 592, 296], [1590, 636, 318]],
];
function rate(index, entity_size, at) {
  const i = entities.indexOf(entity_size),
    payment_date = day(at),
    modern = payment_date >= '2025-01-19';
  check(i >= 0 && rows[index], 'INVALID_FEE');
  const [source_row, cfr, old, current] = rows[index];
  return {
    entity_size,
    payment_date,
    rate_version: modern ? 'USPTO-2025-01-19' : 'USPTO-through-2025-01-18',
    source_row,
    cfr,
    fee_code: source_row.split('/')[i],
    amount_usd: (modern ? current : old)[i],
  };
}
function windowDates(grant, stage) {
  const i = stages.indexOf(stage);
  check(grant && i >= 0, 'INVALID_WINDOW');
  const start = 36 + 48 * i;
  return {
    window_open_at: months(grant, start),
    regular_due_at: roll(months(grant, start + 6)),
    grace_due_at: roll(months(grant, start + 12)),
  };
}
function quote(data, p, f, now) {
  const i = stages.indexOf(f.window_stage),
    today = day(now);
  const upcoming = today < f.window_open_at,
    past_due = today > f.grace_due_at;
  const in_grace = !past_due && today > f.regular_due_at,
    open = !upcoming && !past_due && !in_grace;
  const size = p.is_user_owned ? data.account.entity_size : p.entity_size;
  const rates = (entities.includes(size) ? [size] : entities).map((entity_size) => {
    const base = rate(i, entity_size, now),
      surcharge = rate(i + 3, entity_size, now);
    const surcharge_amount_usd = in_grace ? surcharge.amount_usd : 0;
    return {
      entity_size,
      base,
      surcharge,
      base_amount_usd: base.amount_usd,
      surcharge_amount_usd,
      amount_usd: base.amount_usd + surcharge_amount_usd,
      rate_version: base.rate_version,
    };
  });
  const deadline = in_grace ? f.grace_due_at : f.regular_due_at;
  return {
    upcoming,
    open,
    in_grace,
    past_due,
    deadline,
    rates,
    ...(rates.length === 1 ? rates[0] : {}),
    warnings: p.is_user_owned ? warnings(data, now, deadline, in_grace) : [],
  };
}
function decide(data, p, f, a, now) {
  const q = quote(data, p, f, now);
  if (a.action === 'withdraw') {
    check(f.status === 'authorized', 'INVALID_TRANSITION');
    return settle(data, p, f, { status: 'cancelled', reason: 'withdrawn' }, now);
  }
  check(f.status === 'scheduled' && p.legal_status === 'granted', 'INVALID_TRANSITION');
  check(q.open || q.in_grace, 'OUTSIDE_FEE_WINDOW');
  const amount = a.action === 'authorize' ? q.amount_usd : 0;
  check(a.confirmed_amount_usd === amount && a.confirmed_deadline === q.deadline, 'QUOTE_CHANGED');
  check(
    !warnings(data, now, q.deadline, q.in_grace && amount, a.soft_warning_acknowledgements).length,
    'WARNING_ACK_REQUIRED',
  );
  if (amount) {
    allow(data, now, amount, p.patent_id);
    data.ledger.push({ fee_id: f.fee_id, at: now, status: 'reserved', amount_usd: amount });
    f.authorization = q;
  }
  f.status = amount ? 'authorized' : 'waived_abandoned';
  f.history.push({
    at: now,
    status: f.status,
    amount_usd: amount,
    acknowledgements: a.soft_warning_acknowledgements || [],
  });
  return f;
}
function settle(data, p, f, a, now) {
  check(f.status === 'authorized', 'INVALID_TRANSITION');
  const entry = data.ledger.find((e) => e.fee_id === f.fee_id && e.status === 'reserved');
  check(entry, 'MISSING_RESERVATION');
  if (a.status === 'paid') {
    check(
      nonblank(a.receipt_number) &&
        !data.fees.some((x) => x.history.some((h) => h.receipt_number === a.receipt_number)),
      'INVALID_RECEIPT',
    );
    const q = quote(data, p, f, now);
    check(p.legal_status === 'granted' && (q.open || q.in_grace), 'OUTSIDE_FEE_WINDOW');
    check(
      q.amount_usd === entry.amount_usd && q.base.fee_code === f.authorization.base.fee_code,
      'QUOTE_CHANGED',
    );
    allow(data, now, q.amount_usd, p.patent_id, entry);
    Object.assign(entry, { status: 'paid', at: now });
    f.history.push({ at: now, status: a.status, receipt_number: a.receipt_number, quote: q });
  } else {
    check(a.status === 'cancelled' && nonblank(a.reason), 'CANCELLATION_REASON_REQUIRED');
    data.ledger.splice(data.ledger.indexOf(entry), 1);
    f.history.push({ at: now, status: a.status, reason: a.reason });
  }
  f.status = a.status;
  return f;
}
function extension(data, oa, n, now) {
  check(oa.status !== 'superseded', 'SUPERSEDED_OA_BLOCK');
  check(oa.status === 'open', 'OA_NOT_OPEN');
  let deadline = oa.effective_due_at,
    fee = null,
    credit_usd = 0,
    amount_usd = 0;
  if (n !== 0) {
    check(
      Number.isInteger(n) &&
        n >= 1 &&
        n <= 3 &&
        oa.extension_eligible &&
        oa.shortened_statutory_due_at === months(oa.mailed_at, 3),
      'INELIGIBLE_EXTENSION',
    );
    check(n > (oa.purchases.at(-1)?.extension_months || 0), 'EXTENSION_STACKING');
    deadline = roll(months(oa.shortened_statutory_due_at, n));
    if (deadline > oa.max_extended_due_at) deadline = oa.max_extended_due_at;
    check(deadline > oa.effective_due_at, 'EXTENSION_LIMIT');
    fee = rate(5 + n, data.account.entity_size, now);
    credit_usd = oa.purchases.reduce((a, b) => a + b.amount_usd, 0);
    amount_usd = Math.max(0, fee.amount_usd - credit_usd);
  }
  check(day(now) <= deadline && deadline <= oa.max_extended_due_at, 'RESPONSE_LATE');
  return { extension_months: n, deadline, fee, credit_usd, amount_usd };
}
function purchase(data, oa, q, now) {
  if (!q.extension_months) return;
  allow(data, now, q.amount_usd);
  oa.purchases.push({ ...q, at: now });
  oa.effective_due_at = q.deadline;
  data.ledger.push({
    oa_id: oa.oa_id,
    extension_months: q.extension_months,
    at: now,
    status: 'paid',
    amount_usd: q.amount_usd,
  });
}
module.exports = { stages, entities, rate, windowDates, quote, decide, settle, extension, purchase };
