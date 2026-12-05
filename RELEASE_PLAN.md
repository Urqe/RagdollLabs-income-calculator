# One Man Oy release plan

The next release should make salary and dividend projections easier to verify and use. Ship the target-income correction, optimizer preview, and tax-assumption disclosures together. Use the same release to improve the mobile and keyboard workflows where practical.

This plan follows the review of [`main` at `09fa60e`](https://github.com/Urqe/RagdollLabs-income-calculator/commit/09fa60ee7a71655da8eff57d0d7b37a322e30c07). The existing `node test.js` suite passed. Additional cases were reproduced against the model, and the repository page was rendered locally in Chromium at desktop and mobile widths. GitHub reported a successful Pages deployment. Direct verification of the deployed URL was unavailable. [Pages build](https://github.com/Urqe/RagdollLabs-income-calculator/actions/runs/47509633866)

## Release blockers

### Find the lowest gross salary that meets the net target

Salary can reduce the dividend available under the reserve. Combined net income can therefore rise, fall, and rise again across the feasible salary range. The current sampling search can miss an earlier crossing. Search across the relevant tax, dividend, and reserve breakpoints. Within each segment, check cent rounding and verify the affordability of the result. When the target is unreachable, return the highest feasible combined net income and its shortfall. [Reviewed solver](https://github.com/Urqe/RagdollLabs-income-calculator/blob/09fa60ee7a71655da8eff57d0d7b37a322e30c07/model.js#L49-L86)

Use this one-year fixture with the reviewed tax model to reproduce the bug. Amounts are in euros.

| Input | Value |
| --- | ---: |
| Projection year | 2027 |
| Owner operating surplus | 36,752 |
| Opening net assets | 455,118 |
| Opening distributable earnings | 73,104 |
| Minimum net asset reserve | 396,452 |
| Eligible dividend payout | 55% |
| Owner employer costs | 11% |
| Confirmed YEL work income | 30,918 |
| Company-paid YEL expense | 0, manual |
| Other taxable capital income | 29,226 |
| Corporate tax | 18% |
| Salary tax profile | Helsinki 2027 progressive, 0% church tax |
| Target monthly net income | 5,043.12 |

Use zero employees and leave dividends enabled. The reviewed solver picks **€5,086.77 gross per month**. A fixed gross salary of **€4,571.85 per month** already meets the target and preserves the reserve. With the reviewed tax parameters, require the corrected solver to return a gross salary at or below €4,571.85 and verify that no smaller feasible salary meets the target.

### Preview optimization before applying it

Rename the action to **Compare compensation plans** or **Find a compensation plan**. Show current and proposed cumulative personal net income, closing net assets, the years below the reserve, and any compensation or dividend decisions the proposal changes. Keep the current scenario in place until the user chooses **Apply plan**. Preserve explicit **Skip dividends** choices by default and let users opt in to changing them. Keep undo available after apply. [Reviewed optimizer](https://github.com/Urqe/RagdollLabs-income-calculator/blob/09fa60ee7a71655da8eff57d0d7b37a322e30c07/model.js#L95-L154) · [Reviewed apply flow](https://github.com/Urqe/RagdollLabs-income-calculator/blob/09fa60ee7a71655da8eff57d0d7b37a322e30c07/index.html#L143-L155)

Exercise the comparison with a one-year 2027 scenario with €30,000 operating surplus, €5,000 gross monthly salary, 30% flat salary tax, 18% corporate tax, a €20,000 reserve, and zero opening balances, employees, employer costs and YEL expense. The current model shows €42,000 of personal net income with a reserve breach. The optimizer finds a reserve-compliant plan yielding €3,926.75. The comparison should explain the drop before asking the user to apply it.

### Align tax previews and disclose the assumed tax year

- Build the tax preview from the selected year's projection so it uses the same gross salary, dividend and other capital income. The current preview omits the projected dividend when estimating broadcasting tax. With a €1,000 gross monthly salary, €40,000 gross annual dividend, €10,000 confirmed YEL income and the reviewed progressive profile, the preview shows about €998 net salary per month and the projection shows about €986. [Reviewed tax preview](https://github.com/Urqe/RagdollLabs-income-calculator/blob/09fa60ee7a71655da8eff57d0d7b37a322e30c07/index.html#L131-L135) · [Reviewed tax calculation](https://github.com/Urqe/RagdollLabs-income-calculator/blob/09fa60ee7a71655da8eff57d0d7b37a322e30c07/model.js#L15-L27)
- Display the personal tax profile and assumed tax year next to results and include them in exports. Selecting 2026 currently changes corporate tax to 20% while personal tax still uses 2027 Helsinki rules. If the release adds a 2026 profile, validate it independently. Mark future years that reuse the same assumptions. [Vero employment deductions by year](https://www.vero.fi/en/individuals/deductions/what-can-I-deduct/these-deductions-are-calculated-automatically-by-the-tax-administration/) · [Vero corporate tax change](https://www.vero.fi/en/About-us/newsroom/changes-in-taxation/corporate-income-tax-rate-to-be-lowered-and-deduction-period-for-business-losses-extended/) · [Helsinki 2027 tax decision](https://paatokset.hel.fi/fi/asia/hel-2026-015952)

## Tax content and model improvements

- **Explain what limits the dividend.** Show the binding limit and explain that the €150,000 preferential threshold applies across a person's qualifying dividends. Let users enter the remaining threshold and, when available, a confirmed mathematical share value. Place the statutory solvency and liquidity caveats beside the payout. [Vero dividend rules](https://www.vero.fi/en/individuals/property/investments/dividends/dividend-from-an-unlisted-company/) · [Vero share valuation](https://www.vero.fi/en/businesses-and-corporations/taxes-and-charges/limited-companies-and-cooperatives/tax-return/mathematical-and-comparison-values-of-your-companys-share/) · [Limited Liability Companies Act, Chapter 13](https://www.finlex.fi/api/media/statute-foreign-language-translation/688318/mainPdf/main.pdf#page=85)
- **Handle confirmed opening tax losses.** The current projection starts the loss balance at zero. Let established companies enter confirmed carryforwards by tax year and apply the remaining deduction period. Vero's 25-year extension applies to qualifying business losses incurred in 2026 or later. [Reviewed opening state](https://github.com/Urqe/RagdollLabs-income-calculator/blob/09fa60ee7a71655da8eff57d0d7b37a322e30c07/model.js#L88-L91) · [Vero loss deduction rules](https://www.vero.fi/en/About-us/newsroom/changes-in-taxation/corporate-income-tax-rate-to-be-lowered-and-deduction-period-for-business-losses-extended/)
- **Make YEL discount eligibility an explicit assumption.** Show the confirmed work income, assumed rate, and remaining discount months near the results. Ask users to confirm that they qualify before applying the discount to their own scenario. [Finnish Centre for Pensions guidance](https://www.etk.fi/en/finnish-pension-system/pensions/pension-coverage-and-insurance/faqs-on-yel-insurance/)

## Page and workflow improvements

- **Separate salary and dividend timing in the summary.** Lead with net salary per month and net dividends per year. Label combined income as a monthly equivalent. Show target shortfalls and reserve breaches beside the totals.
- **Add a mobile year view.** At 390 px, chart labels rendered at roughly 5 px, and the 2,560 px breakdown table appeared in a 326 px scroll area. Provide a year picker and a readable summary of salary, dividends, tax, and closing net assets. Keep the full table and CSV available for detailed review.
- **Keep keyboard focus on the active control.** The annual compensation selector lost focus when it was changed. A 25-year projection also added 50 chart tab stops. Keep focus when updating an annual row, give each chart one tab stop with arrow-key year navigation, and visibly distinguish inherited settings from explicit overrides.
- **Save and reproduce scenarios.** Refreshing discarded input edits. Add local save and restore, and export assumptions and annual overrides with the results so someone can reproduce a projection later.

## Release acceptance checks

- [ ] `node test.js` passes with the target-solver fixture, an unreachable-target case, a dividend skip, and a reserve-bound case.
- [ ] Browser tests confirm optimization preserves the current scenario until **Apply plan**, exposes changes to dividend decisions, and can be undone.
- [ ] The tax preview matches the selected projection row. The displayed profile and tax-year assumptions agree with the export.
- [ ] Complete keyboard-only and touch passes at 320 px and 390 px. Edit an annual assumption, inspect the year and any shortfall, then export the scenario.
- [ ] Check the deployed GitHub Pages build on desktop and mobile after publishing.
