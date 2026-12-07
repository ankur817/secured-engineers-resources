import { compareQuotes } from './src/quote-comparison.mjs';

const list = document.querySelector('#bid-list');
const form = document.querySelector('#comparison-form');
const results = document.querySelector('#results');
const add = document.querySelector('#add');
const exportButton = document.querySelector('#export');
let count = 0;
let lastResult = null;

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function invalidate() {
  lastResult = null;
  exportButton.hidden = true;
  results.replaceChildren(node('p', 'Inputs changed. Compare again to update the result.'));
}

function addBid(values = {}) {
  if (list.children.length >= 5) return;
  const id = ++count;
  const fieldset = node('fieldset', undefined, 'bid');
  fieldset.append(node('legend', `Bid ${list.children.length + 1}`));
  const fields = [
    ['name', 'Bid reference', 'text', 'Use a fictional reference; no client names needed.'],
    ['quotedTotal', 'Quoted total (₹)', 'decimal', 'Required. Digits and up to two decimals; no commas.'],
    ['requiredScopeAllowance', 'Required-scope allowance (₹)', 'decimal', 'Required. Leave unknown blank; 0 means confirmed none.'],
    ['optionalDeduction', 'Optional-scope deduction (₹)', 'decimal', 'Blank means 0; confirm nothing remains unpriced.'],
    ['otherAdjustment', 'Other adjustment (+ / − ₹)', 'decimal', 'Blank means 0; document the reason for any adjustment.'],
  ];
  for (const [key, title, mode, help] of fields) {
    const label = node('label', title);
    const input = node('input');
    input.name = key;
    input.id = `bid-${id}-${key}`;
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    if (mode === 'decimal') input.inputMode = 'decimal';
    input.maxLength = key === 'name' ? 80 : 22;
    input.value = values[key] ?? '';
    input.setAttribute('aria-describedby', `help-${id}-${key}`);
    const note = node('span', help, 'field-note');
    note.id = `help-${id}-${key}`;
    label.append(input, note);
    fieldset.append(label);
  }
  const label = node('label', 'Tax basis for this bid and its adjustments');
  const select = node('select');
  select.name = 'taxBasis';
  for (const [value, title] of [['', 'Select a confirmed basis'], ['Excluding GST', 'Excluding GST'], ['Including GST', 'Including GST']]) {
    const option = node('option', title);
    option.value = value;
    select.append(option);
  }
  select.value = values.taxBasis ?? '';
  label.append(select);
  fieldset.append(label);
  const remove = node('button', 'Remove this bid', 'remove');
  remove.type = 'button';
  remove.addEventListener('click', () => {
    if (list.children.length <= 2) return;
    fieldset.remove();
    refreshControls();
    invalidate();
  });
  fieldset.append(remove);
  list.append(fieldset);
  refreshControls();
}

function refreshControls() {
  add.disabled = list.children.length >= 5;
  [...list.children].forEach((fieldset, index) => {
    fieldset.querySelector('legend').textContent = `Bid ${index + 1}`;
    fieldset.querySelector('.remove').disabled = list.children.length <= 2;
  });
}

function readBids() {
  return [...list.children].map(fieldset => {
    const bid = { currency: 'INR' };
    fieldset.querySelectorAll('input,select').forEach(input => { bid[input.name] = input.value; });
    return bid;
  });
}

const rupees = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }).format(value);

function render(result) {
  results.replaceChildren();
  results.append(node('h3', result.ready ? 'Comparison ready' : 'Resolve these items before ranking', result.ready ? 'result-ok' : 'result-hold'));
  if (!result.ready) {
    const ul = node('ul');
    for (const issue of result.issues) {
      const prefix = issue.bidIndex === undefined ? '' : `Bid ${issue.bidIndex + 1}: `;
      ul.append(node('li', prefix + issue.message));
    }
    results.append(ul);
  }
  const table = node('table');
  const head = node('thead');
  const row = node('tr');
  ['Bid reference', 'Tax basis', 'Comparable total'].forEach(title => {
    const th = node('th', title);
    th.scope = 'col';
    row.append(th);
  });
  head.append(row);
  const body = node('tbody');
  result.bids.forEach(bid => {
    const tr = node('tr');
    const name = node('th', bid.name);
    name.scope = 'row';
    tr.append(name, node('td', bid.taxBasis || 'Unconfirmed'), node('td', bid.issues.length === 0 && bid.normalizedTotal !== null ? rupees(bid.normalizedTotal) : 'Unresolved'));
    body.append(tr);
  });
  table.append(head, body);
  const tableWrap = node('div', undefined, 'table-wrap');
  tableWrap.append(table);
  results.append(tableWrap);
  if (result.ready) {
    const lowest = result.ranking.filter(bid => bid.rank === 1);
    results.append(node('p', `${lowest.map(bid => bid.name).join(' and ')} ${lowest.length > 1 ? 'share the lowest adjusted amount' : 'has the lowest adjusted amount'}: ${rupees(lowest[0].normalizedTotal)}.`));
    results.append(node('p', 'This is a price comparison on your stated assumptions, not a contractor recommendation. Review technical scope, exclusions, quantities, programme and commercial terms separately.'));
  } else {
    results.append(node('p', 'Individual arithmetic may be shown, but these bids are not ranked. Restate all offers and adjustments on the same confirmed scope and tax basis.'));
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  lastResult = compareQuotes(readBids());
  render(lastResult);
  exportButton.hidden = false;
});
form.addEventListener('input', invalidate);
form.addEventListener('change', invalidate);
add.addEventListener('click', () => { addBid(); invalidate(); });
document.querySelector('#reset').addEventListener('click', () => {
  list.replaceChildren();
  addBid(); addBid();
  invalidate();
});
document.querySelector('#example').addEventListener('click', () => {
  list.replaceChildren();
  addBid({ name: 'Example A', quotedTotal: '1000000', requiredScopeAllowance: '250000', taxBasis: 'Excluding GST' });
  addBid({ name: 'Example B', quotedTotal: '1150000', requiredScopeAllowance: '0', taxBasis: 'Excluding GST' });
  addBid({ name: 'Example C', quotedTotal: '1100000', requiredScopeAllowance: '', taxBasis: 'Excluding GST' });
  lastResult = compareQuotes(readBids());
  render(lastResult);
  results.prepend(node('p', 'Fictional example: C has an unpriced scope gap, so the library blocks ranking all three offers. Enter a confirmed allowance for C to proceed.'));
  exportButton.hidden = false;
});
exportButton.addEventListener('click', () => {
  if (!lastResult) return;
  const report = { schemaVersion: '1.0.0', createdAt: new Date().toISOString(), method: 'quotedTotal + requiredScopeAllowance - optionalDeduction + otherAdjustment', inputs: readBids(), result: lastResult, note: 'User-entered assumptions; not an engineering assessment or contractor recommendation.' };
  const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
  const link = node('a');
  link.href = url;
  link.download = 'quotation-scope-comparison.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

addBid(); addBid();
document.querySelector('#demo-app').hidden = false;
