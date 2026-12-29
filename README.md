# Loan Payment Calculator

Enter an initial amount, an interest rate, and an amortization factor; the app shows
total cost and the number of payment intervals for a range of procedurally generated
payments, in two tables and a d3 cost graph.

## What it needs

- Node.js and pnpm (`corepack enable` or your package manager of choice).
- `pnpm install` — also enables the pre-commit gate hook.
- `pnpm dev` to run, `pnpm check` to run the full gate (formatting, types, tests,
  build), `pnpm build` for a production bundle in `dist/`.

## Model assumptions

Interest is added to the loan **after** each payment cycle. I'm not an accountant,
so if that assumption is wrong it's a fix in `src/core/loans.ts`, not an excuse.
A toggle for interest-before-payment is a possible future change.

## Tested on

- Unit tests (`pnpm test`) cover the core loan math with values pinned against the
  pre-refactor implementation; they pass on Node 25 with vitest 5.
- The UI has been visually verified in a browser engine (Chromium via playwright)
  at desktop widths, including the amortization-factor path; not verified on
  mobile or other engines — untested, not "supported".

## Known problems

No known bugs. The graph draws cost curves with a grid, formatted axes, and a legend;
mobile/print layouts are unimplemented — a gap in the feature set, tracked in the project
notes, not a defect.
