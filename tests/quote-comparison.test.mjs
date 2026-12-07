import test from 'node:test';
import assert from 'node:assert/strict';
import { compareQuotes } from '../src/quote-comparison.mjs';

const bid = (name, quotedTotal, overrides = {}) => ({ name, quotedTotal, requiredScopeAllowance: 0, taxBasis: 'Excluding GST', currency: 'INR', ...overrides });

test('scope additions change which offer is lowest on a common basis', () => {
  const result = compareQuotes([bid('A', '100000', { requiredScopeAllowance: '30000' }), bid('B', '120000')]);
  assert.equal(result.ready, true);
  assert.deepEqual(result.ranking.map(b => [b.name, b.normalizedTotal]), [['B', 120000], ['A', 130000]]);
});

test('an unknown required-scope allowance blocks the complete ranking', () => {
  for (const missing of [null, undefined, '', ' ']) {
    const result = compareQuotes([bid('A', 100, { requiredScopeAllowance: missing }), bid('B', 120)]);
    assert.equal(result.ready, false);
    assert.deepEqual(result.ranking, []);
    assert.equal(result.bids[0].normalizedTotal, null);
    assert.equal(result.bids[1].normalizedTotal, 120);
    assert.ok(result.issues.some(i => i.code === 'scope_allowance_unresolved' && i.bidIndex === 0));
  }
});

test('a confirmed zero scope allowance is accepted', () => {
  assert.equal(compareQuotes([bid('A', 100, { requiredScopeAllowance: '0.00' }), bid('B', 120)]).ready, true);
});

test('mixed tax bases block ranking without pretending to convert taxes', () => {
  const result = compareQuotes([bid('A', 100), bid('B', 118, { taxBasis: 'Including GST' })]);
  assert.equal(result.ready, false);
  assert.deepEqual(result.ranking, []);
  assert.equal(result.bids[0].normalizedTotal, 100);
  assert.ok(result.issues.some(i => i.code === 'mixed_tax_basis'));
});

test('missing tax basis and unsupported currency are explicit unresolved inputs', () => {
  const result = compareQuotes([bid('A', 100, { taxBasis: '' }), bid('B', 100, { currency: 'USD' })]);
  assert.equal(result.ready, false);
  assert.ok(result.issues.some(i => i.code === 'tax_basis_unresolved'));
  assert.ok(result.issues.some(i => i.code === 'unsupported_currency'));
});

test('common tax basis ignores case and repeated whitespace', () => {
  const result = compareQuotes([bid('A', 100), bid('B', 100, { taxBasis: ' excluding   GST ' })]);
  assert.equal(result.ready, true);
});

test('paise arithmetic is exact, signed adjustments and optional deductions are applied once', () => {
  const result = compareQuotes([
    bid('A', '10.10', { requiredScopeAllowance: '0.20', optionalDeduction: '0.10', otherAdjustment: '-0.05' }),
    bid('B', '10.16'),
  ]);
  assert.equal(result.ready, true);
  assert.equal(result.bids[0].normalizedTotalPaise, 1015);
  assert.equal(result.bids[0].normalizedTotal, 10.15);
  assert.equal(result.ranking[0].name, 'A');
});

test('unknown optional deduction and other adjustment default to zero', () => {
  const result = compareQuotes([bid('A', 100, { optionalDeduction: '', otherAdjustment: null }), bid('B', 110)]);
  assert.equal(result.ready, true);
  assert.equal(result.bids[0].normalizedTotal, 100);
});

test('ties retain equal rank and stable input order', () => {
  const result = compareQuotes([bid('B', 100), bid('A', 100), bid('C', 110)]);
  assert.deepEqual(result.ranking.map(b => [b.name, b.rank]), [['B', 1], ['A', 1], ['C', 3]]);
});

test('invalid or coercible monetary inputs are rejected', () => {
  for (const value of [NaN, Infinity, -Infinity, true, false, [], {}, '0x10', '1e3', '1,000', '₹100', '1.005', '10abc']) {
    const result = compareQuotes([bid('A', value), bid('B', 100)]);
    assert.equal(result.ready, false, String(value));
    assert.deepEqual(result.ranking, []);
    assert.ok(result.issues.some(i => i.field === 'quotedTotal'), String(value));
  }
});

test('negative base amounts, allowances and deductions cannot produce a ranking', () => {
  for (const field of ['quotedTotal', 'requiredScopeAllowance', 'optionalDeduction']) {
    const result = compareQuotes([bid('A', 100, { [field]: -1 }), bid('B', 100)]);
    assert.equal(result.ready, false);
    assert.ok(result.issues.some(i => i.code === 'negative_amount' && i.field === field));
  }
});

test('adjustments that make totals negative or unsafe are blocked', () => {
  assert.ok(compareQuotes([bid('A', 100, { optionalDeduction: 101 }), bid('B', 100)]).issues.some(i => i.code === 'negative_total'));
  assert.ok(compareQuotes([bid('A', '90071992547409.91', { requiredScopeAllowance: 1 }), bid('B', 100)]).issues.some(i => i.code === 'total_too_large'));
  assert.ok(compareQuotes([bid('A', '90071992547409.92'), bid('B', 100)]).issues.some(i => i.code === 'amount_too_large'));
});

test('two to five bids are required and malformed bids do not throw', () => {
  for (const value of [undefined, null, {}, [], [bid('A', 1)], Array.from({ length: 6 }, () => bid('A', 1))]) {
    assert.equal(compareQuotes(value).ready, false);
    assert.equal(compareQuotes(value).issues[0].code, 'bid_count');
  }
  const result = compareQuotes([null, bid('B', 100)]);
  assert.equal(result.ready, false);
  assert.ok(result.issues.some(i => i.code === 'invalid_bid'));
});

test('input data is not mutated and names remain plain strings for safe UI insertion', () => {
  const name = '<img src=x onerror=alert(1)>';
  const input = [Object.freeze(bid(name, '100.00')), Object.freeze(bid('B', 120))];
  Object.freeze(input);
  const result = compareQuotes(input);
  assert.equal(result.bids[0].name, name);
  assert.equal(input[0].quotedTotal, '100.00');
});

test('sparse array slots are invalid bids rather than an empty successful ranking', () => {
  const input = new Array(2);
  input[1] = bid('B', 100);
  const result = compareQuotes(input);
  assert.equal(result.ready, false);
  assert.deepEqual(result.ranking, []);
  assert.equal(result.bids.length, 2);
  assert.ok(result.issues.some(i => i.code === 'invalid_bid' && i.bidIndex === 0));
});
