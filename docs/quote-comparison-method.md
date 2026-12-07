# How the quotation comparison works

The [interactive quotation comparison tool](https://ankur817.github.io/secured-engineers-resources/) puts two to five offers on a common commercial scope. It compares the amounts you supply. It does not estimate missing work, calculate tax or determine which contractor is technically suitable.

For the related website tool and enquiry route, see Secured Engineers’ [MEP quotation comparison calculator](https://www.securedengineers.com/mep-quotation-comparison-calculator/).

## Formula

For each bid:

```text
Comparable total = quoted total
                 + allowance for required scope excluded from the offer
                 - separately priced optional scope outside this comparison
                 + signed other adjustment
```

Do not add a cost already included in the quoted total. Record the quantity, rate source and reason for each adjustment in your project comparison sheet. An allowance is a comparison assumption; it does not change a bidder’s offer or become an agreed variation.

All offers and adjustments must use INR and the same agreed tax basis. The tool does not add GST, remove GST, convert currencies or assess whether a particular tax treatment is correct.

## Blank and zero mean different things

`requiredScopeAllowance` is mandatory. An omitted, `null`, empty or whitespace-only value means that required scope remains unresolved. The tool returns `ready: false` and an empty `ranking` for the complete comparison, even if some other bids have valid totals.

Use `0` only after confirming that this bid needs no required-scope allowance. Zero is a confirmation, not a substitute for missing information.

`optionalDeduction` and `otherAdjustment` default to zero if omitted, `null` or blank. Review those defaults before relying on the comparison. Unknown required work must be recorded under `requiredScopeAllowance`, not hidden in a blank optional field.

## Example

Bid A is ₹1,00,000, with ₹30,000 of required termination work excluded. Bid B is ₹1,20,000 and includes that work. Both offers are stated on the same tax basis.

| Bid | Quoted total | Required-scope allowance | Comparable total |
| --- | ---: | ---: | ---: |
| A | ₹1,00,000 | ₹30,000 | ₹1,30,000 |
| B | ₹1,20,000 | Confirmed ₹0 | ₹1,20,000 |

Bid B has the lower comparable amount. That arithmetic does not establish that its design, specification, programme, payment terms or contractor capability are acceptable. Those require a separate review.

If the ₹30,000 allowance is unknown, leave it unresolved. The result has no ranking until the missing allowance is confirmed.

## JavaScript API

There are no package dependencies. Import the ES module in Node.js or a browser module:

```js
import { compareQuotes } from './src/quote-comparison.mjs';

const result = compareQuotes([
  {
    name: 'Bid A',
    quotedTotal: '100000.00',
    requiredScopeAllowance: '30000.00',
    optionalDeduction: '0.00',
    otherAdjustment: '0.00',
    taxBasis: 'Excluding GST',
    currency: 'INR',
  },
  {
    name: 'Bid B',
    quotedTotal: '120000.00',
    requiredScopeAllowance: '0.00',
    taxBasis: 'Excluding GST',
    currency: 'INR',
  },
]);

if (result.ready) {
  console.log(result.ranking);
} else {
  console.log(result.issues);
}
```

Adjust the import path to the calling file. The browser must load the script with `type="module"` and serve the files over HTTP.

### Input fields

| Field | Accepted value | Missing value |
| --- | --- | --- |
| `name` | Plain string | Label becomes `Bid 1`, `Bid 2`, etc. |
| `quotedTotal` | Nonnegative amount | Blocks ranking |
| `requiredScopeAllowance` | Explicit nonnegative amount, including confirmed zero | Blocks ranking |
| `optionalDeduction` | Nonnegative amount | Defaults to zero |
| `otherAdjustment` | Signed amount | Defaults to zero |
| `taxBasis` | Nonempty string describing the agreed basis | Blocks ranking |
| `currency` | `INR`, ignoring case and surrounding spaces | Defaults to `INR` when omitted; `null` or another currency blocks ranking |

Amounts may be finite JavaScript numbers or plain decimal strings with at most two decimal places. For example, use `"125000.50"`. Commas, currency symbols, scientific notation, booleans and fractional paise are rejected. A string such as `"1,25,000"` must be converted to plain digits before calling the API.

The tax-basis strings are compared after trimming, collapsing repeated spaces and ignoring case. The engine does not interpret their meaning or verify the offers. `"Excluding GST"` and `"Including GST"` block comparison; `"Excluding GST"` and `"excluding   gst"` match. Supply a consistent, confirmed label for every bid.

### JSON input sample with an unresolved allowance

```json
[
  {
    "name": "Bid A",
    "quotedTotal": "100000.00",
    "requiredScopeAllowance": null,
    "optionalDeduction": "0.00",
    "otherAdjustment": "0.00",
    "taxBasis": "Excluding GST",
    "currency": "INR"
  },
  {
    "name": "Bid B",
    "quotedTotal": "120000.00",
    "requiredScopeAllowance": "0.00",
    "taxBasis": "Excluding GST",
    "currency": "INR"
  }
]
```

This returns `ready: false`, `ranking: []` and a `scope_allowance_unresolved` issue for Bid A. It does not rank Bid B as the winner simply because Bid A is incomplete.

### JSON Schema starter for resolved inputs

This schema describes a resolved input shape for integrations. The engine still enforces matching tax bases, supported currencies, safe monetary ranges and valid final totals. The schema does not certify a quotation’s content.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "array",
  "minItems": 2,
  "maxItems": 5,
  "$defs": {
    "nonnegativeAmount": {
      "anyOf": [
        { "type": "number", "minimum": 0 },
        { "type": "string", "pattern": "^[0-9]+(\\.[0-9]{1,2})?$" }
      ]
    },
    "signedAmount": {
      "anyOf": [
        { "type": "number" },
        { "type": "string", "pattern": "^-?[0-9]+(\\.[0-9]{1,2})?$" }
      ]
    }
  },
  "items": {
    "type": "object",
    "required": ["quotedTotal", "requiredScopeAllowance", "taxBasis"],
    "properties": {
      "name": { "type": "string" },
      "quotedTotal": { "$ref": "#/$defs/nonnegativeAmount" },
      "requiredScopeAllowance": { "$ref": "#/$defs/nonnegativeAmount" },
      "optionalDeduction": { "$ref": "#/$defs/nonnegativeAmount" },
      "otherAdjustment": { "$ref": "#/$defs/signedAmount" },
      "taxBasis": { "type": "string", "pattern": "\\S" },
      "currency": { "const": "INR" }
    }
  }
}
```

### Output contract

```text
{
  ready: boolean,
  currency: "INR",
  bids: [
    {
      index, name,
      quotedTotal, requiredScopeAllowance, optionalDeduction, otherAdjustment,
      taxBasis, currency,
      normalizedTotal, normalizedTotalPaise,
      issues
    }
  ],
  ranking: [
    { index, name, normalizedTotal, normalizedTotalPaise, rank }
  ],
  issues: [
    { code, message, field?, bidIndex? }
  ]
}
```

`index` and `bidIndex` are zero-based input positions. Valid amounts and totals are returned as numbers; unresolved or invalid amounts are `null`. Totals may remain available for individual bids when the overall comparison is blocked. They are arithmetic results only: **use `ranking` only when `ready` is true**. Do not create your own ranking from the `bids` array while issues remain.

Ranking entries are sorted by comparable amount. Equal totals share rank and retain their input order. The next rank follows competition ranking: `1, 1, 3`.

The engine calculates using integer paise and rejects an amount or final total above JavaScript’s maximum safe integer in paise. `normalizedTotalPaise` is the exact integer amount; `normalizedTotal` is the convenient rupee representation. For additional arithmetic or exact storage, use paise.

Names are plain data, not HTML. A browser integration must insert them using `textContent`, not `innerHTML`. The function does not mutate the input.

## Verification and reuse

Run the tests from the repository root:

```sh
node --test tests/quote-comparison.test.mjs
```

Code is licensed under MIT. This documentation is licensed under CC BY 4.0, with attribution to Secured Engineers. Keep client offers, project drawings and personal information out of public GitHub issues.
