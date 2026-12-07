/**
 * Compare project quotations on a user-confirmed, common scope and tax basis.
 * This module performs arithmetic only. It does not estimate missing scope,
 * calculate tax, assess engineering suitability or recommend a contractor.
 *
 * Input: 2–5 objects with name, quotedTotal, requiredScopeAllowance,
 * optionalDeduction, otherAdjustment, taxBasis and currency (INR).
 * Money accepts finite numbers or plain decimal strings with at most two
 * decimal places. Use digits and a decimal point, without commas or symbols.
 * requiredScopeAllowance must be explicitly supplied; 0 means confirmed zero.
 * optionalDeduction and otherAdjustment default to 0 when absent or blank.
 */

const MAX_PAISE = BigInt(Number.MAX_SAFE_INTEGER);

function issue(code, message, field, bidIndex) {
  return { code, message, ...(field ? { field } : {}), ...(bidIndex === undefined ? {} : { bidIndex }) };
}

function parseMoney(value, { field, bidIndex, allowNegative = false, defaultZero = false }) {
  const absent = value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
  if (absent) {
    if (defaultZero) return { paise: 0n, issue: null };
    return {
      paise: null,
      issue: issue(
        field === 'requiredScopeAllowance' ? 'scope_allowance_unresolved' : 'amount_required',
        field === 'requiredScopeAllowance'
          ? 'Confirm the cost of required scope excluded from this bid. Enter 0 only when no allowance is needed.'
          : 'Enter the quoted total.',
        field,
        bidIndex,
      ),
    };
  }

  if ((typeof value !== 'number' && typeof value !== 'string') || (typeof value === 'number' && !Number.isFinite(value))) {
    return { paise: null, issue: issue('invalid_amount', 'Enter a finite amount using digits and an optional decimal point.', field, bidIndex) };
  }

  const text = String(value).trim();
  // Deliberately reject coercions such as booleans, hex, scientific notation,
  // locale-dependent grouping, currency symbols and fractional paise.
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(text)) {
    return { paise: null, issue: issue('invalid_amount', 'Use a plain decimal amount with at most two decimal places and no commas or currency symbols.', field, bidIndex) };
  }

  const negative = text.startsWith('-');
  const [whole, fraction = ''] = (negative ? text.slice(1) : text).split('.');
  const absolutePaise = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (negative && absolutePaise !== 0n && !allowNegative) {
    return { paise: null, issue: issue('negative_amount', 'This amount must be zero or greater.', field, bidIndex) };
  }
  if (absolutePaise > MAX_PAISE) {
    return { paise: null, issue: issue('amount_too_large', 'This amount is too large to compare accurately.', field, bidIndex) };
  }
  return { paise: negative ? -absolutePaise : absolutePaise, issue: null };
}

/**
 * @param {Array<object>} bids
 * @returns {{ready:boolean,currency:string,bids:Array<object>,ranking:Array<object>,issues:Array<object>}}
 * Individual valid totals remain available when global comparison is blocked.
 * Only ranking indicates a comparable ordering; never rank the bids array.
 * Names are returned as plain data. UIs must insert them with textContent.
 */
export function compareQuotes(bids) {
  if (!Array.isArray(bids) || bids.length < 2 || bids.length > 5) {
    return {
      ready: false,
      currency: 'INR',
      bids: [],
      ranking: [],
      issues: [issue('bid_count', 'Provide between two and five bids to compare.')],
    };
  }

  const issues = [];
  // Array.from also visits sparse slots, which must not silently count as bids.
  const results = Array.from(bids, (input, index) => {
    const validObject = input !== null && typeof input === 'object' && !Array.isArray(input);
    const bid = validObject ? input : {};
    const bidIssues = validObject ? [] : [issue('invalid_bid', 'Each bid must be an object containing quotation details.', undefined, index)];
    const name = typeof bid.name === 'string' && bid.name.trim() ? bid.name.trim() : `Bid ${index + 1}`;
    const taxBasis = typeof bid.taxBasis === 'string' ? bid.taxBasis.trim().replace(/\s+/g, ' ') : '';
    const currency = bid.currency === undefined ? 'INR' : typeof bid.currency === 'string' ? bid.currency.trim().toUpperCase() : '';

    if (!taxBasis) bidIssues.push(issue('tax_basis_unresolved', 'Confirm the tax basis used for this bid and all comparison adjustments.', 'taxBasis', index));
    if (currency !== 'INR') bidIssues.push(issue('unsupported_currency', 'Use INR for every bid. This tool does not convert currencies.', 'currency', index));

    const amounts = {};
    for (const field of ['quotedTotal', 'requiredScopeAllowance', 'optionalDeduction', 'otherAdjustment']) {
      amounts[field] = parseMoney(bid[field], {
        field,
        bidIndex: index,
        allowNegative: field === 'otherAdjustment',
        defaultZero: field === 'optionalDeduction' || field === 'otherAdjustment',
      });
      if (amounts[field].issue) bidIssues.push(amounts[field].issue);
    }

    let total = null;
    if (Object.values(amounts).every(amount => amount.paise !== null)) {
      total = amounts.quotedTotal.paise + amounts.requiredScopeAllowance.paise - amounts.optionalDeduction.paise + amounts.otherAdjustment.paise;
      if (total < 0n) {
        bidIssues.push(issue('negative_total', 'The adjustments produce a negative total. Review the deductions and adjustments.', undefined, index));
        total = null;
      } else if (total > MAX_PAISE) {
        bidIssues.push(issue('total_too_large', 'The adjusted total is too large to compare accurately.', undefined, index));
        total = null;
      }
    }

    const normalizedTotalPaise = total === null ? null : Number(total);
    issues.push(...bidIssues);
    return {
      index,
      name,
      ...Object.fromEntries(Object.entries(amounts).map(([field, amount]) => [field, amount.paise === null ? null : Number(amount.paise) / 100])),
      taxBasis,
      currency,
      normalizedTotal: normalizedTotalPaise === null ? null : normalizedTotalPaise / 100,
      normalizedTotalPaise,
      issues: bidIssues,
    };
  });

  const bases = new Set(results.filter(bid => bid.taxBasis).map(bid => bid.taxBasis.toLowerCase()));
  if (bases.size > 1) issues.push(issue('mixed_tax_basis', 'The bids use different tax bases. Restate every offer and adjustment on one agreed basis before ranking.'));

  const ready = issues.length === 0;
  const ranking = [];
  if (ready) {
    const sorted = [...results].sort((a, b) => a.normalizedTotalPaise - b.normalizedTotalPaise || a.index - b.index);
    let previousPaise = null;
    let rank = 0;
    sorted.forEach((bid, position) => {
      if (bid.normalizedTotalPaise !== previousPaise) rank = position + 1;
      ranking.push({ index: bid.index, name: bid.name, normalizedTotal: bid.normalizedTotal, normalizedTotalPaise: bid.normalizedTotalPaise, rank });
      previousPaise = bid.normalizedTotalPaise;
    });
  }
  return { ready, currency: 'INR', bids: results, ranking, issues };
}
