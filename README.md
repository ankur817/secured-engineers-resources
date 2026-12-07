# Open Engineering Procurement Toolkit

**Compare scope before price. Keep handover responsibilities visible.**

Reusable code and original templates from [Secured Engineers Pvt. Ltd.](https://www.securedengineers.com/?utm_source=github&utm_medium=referral&utm_campaign=engineering_resources&utm_content=readme). For owners, engineers and procurement teams working on electrical, MEPF and solar projects.

[Open the interactive demo](https://ankur817.github.io/secured-engineers-resources/) · [Read the method](docs/quote-comparison-method.md) · [Download a release](https://github.com/ankur817/secured-engineers-resources/releases)

## Start with your task

| Your task | Resource |
| --- | --- |
| Prepare a tender bidders can price consistently | [Tender readiness checklist](docs/tender-readiness-checklist.md) |
| Compare inclusions, exclusions and adjustments | [Scope and quotation matrix](templates/scope-and-quotation-comparison.md) |
| Track closeout documents and unresolved items | [Handover document register](templates/handover-document-register.md) |
| Check solar monitoring access and responsibilities | [Monitoring handover checklist](docs/solar-monitoring-handover.md) and [blank JSON register](templates/solar-monitoring-register.json) |
| Brief an engineer or request a project proposal | [Project enquiry brief](templates/project-enquiry-brief.md) |
| Reuse the arithmetic in your application | [JavaScript module](src/quote-comparison.mjs), [API documentation](docs/quote-comparison-method.md) and [tests](tests/quote-comparison.test.mjs) |

## What makes the comparison useful

The formula is simple:

```text
Comparable total = quoted total + required-scope allowance
                   - optional-scope deduction + other signed adjustments
```

The important part is deciding when **not to rank**. A missing required-scope allowance is unresolved. It is not zero. The library blocks ranking until every bid has the necessary amounts and a common stated tax basis. It works in INR, uses exact paise arithmetic and preserves equal ranks for ties.

In the fictional demo, Bid A quotes ₹10 lakh and needs ₹2.5 lakh of excluded scope added. Bid B quotes ₹11.5 lakh with no further allowance. Bid C has an unpriced exclusion. The library refuses to rank all three until C's allowance is resolved. Once that is done, you can compare adjusted prices; technical suitability, quantities, programme and commercial terms still need review.

## Use the module

Node 24 is used for development and CI. There are no third-party runtime dependencies.

```js
import { compareQuotes } from './src/quote-comparison.mjs';

const result = compareQuotes([
  { name: 'A', quotedTotal: '1000000', requiredScopeAllowance: '250000', taxBasis: 'Excluding GST' },
  { name: 'B', quotedTotal: '1150000', requiredScopeAllowance: '0', taxBasis: 'Excluding GST' },
]);
console.log(result.ready);   // true
console.log(result.ranking); // B precedes A on the stated assumptions
```

Amounts accept numbers or ungrouped decimal strings with at most two decimal places. Tax labels are user-confirmed; the library does not interpret tax law or calculate GST. Optional deductions and other adjustments default to zero when omitted, so confirm no further adjustment remains unpriced. See the [full input and output contract](docs/quote-comparison-method.md).

```sh
npm test
npm run check
npm run build
```

The browser demo calculates locally and does not upload or persist entries. Downloading a report saves your inputs to your own device. Keep completed registers, real bids and client documents private.

## From a template to a project enquiry

These resources organise a question; they do not provide a project-specific engineering assessment. For a scoped drawing, BOQ or quotation review, [request a technical review](https://www.securedengineers.com/technical-review/?utm_source=github&utm_medium=referral&utm_campaign=engineering_resources&utm_content=readme_review). If your package is ready to tender, use the [project brief](templates/project-enquiry-brief.md) before requesting a quotation.

The main website also has an existing [buyer-facing quotation comparison calculator](https://www.securedengineers.com/mep-quotation-comparison-calculator/?utm_source=github&utm_medium=referral&utm_campaign=engineering_resources&utm_content=readme_method). This repository makes reusable source code and administrative templates available separately.

## Contributions and reuse

Report calculation problems or missing fields through [Issues](https://github.com/ankur817/secured-engineers-resources/issues/new/choose), with fictional examples. Do not post real quotations, drawings, credentials, personal data or client correspondence. Project enquiries belong on the company website.

Original code: [MIT](LICENSE-CODE). Original documentation and templates: [CC BY 4.0](LICENSE-DOCS), with attribution and an indication of changes. Neither licence covers third-party material, trademarks or logos. The [machine-readable catalogue](site/resources.json) lists the resources and intended uses; it contains no client data or claim of search-engine endorsement.
