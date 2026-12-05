# One Man Oy — Finnish entrepreneur income simulator

A static, client-side scenario planner for a sole shareholder of a Finnish unlisted limited company. Open index.html locally or serve the repository with GitHub Pages (Settings → Pages → Deploy from a branch → main / root).

## Features
- Live salary, dividend and company equity charts; 1–25 year timeline.
- Master operating surplus and salary assumptions, with independent annual overrides.
- Adjustable effective salary deductions, employer costs, company-paid YEL, corporate tax, opening net assets, distributable earnings, reserve and dividend payout.
- Annual breakdown and CSV export. No dependencies or network requests.

## Method
Operating surplus is before owner compensation and corporate tax. Subtract annual salary, employer costs and company-paid YEL; offset eligible carried losses before corporate tax. Closing net assets = opening net assets + after-tax profit − gross dividends. Opening net assets proxy mathematical share value. Dividends are limited to 8% of opening net assets, €150,000, opening retained earnings and the reserve, with conservative projected-loss adjustment. Only preferential dividends are modeled; 25% taxable as capital income at marginal 30/34% rates. No assumption of monthly dividend payments.

Salary tax is an editable effective rate, not an official tax calculation. Recalibrate when salary changes. Tax losses are assumed eligible throughout the timeline, without expiration or ownership changes. Net assets are not cash; statutory solvency, tax valuations, other dividends and distributable funds require independent verification. Generic illustrative defaults, not financial advice.

Sources: [Vero dividend rules](https://www.vero.fi/en/individuals/property/investments/dividends/dividend-from-an-unlisted-company/), [corporate tax changes](https://www.vero.fi/en/About-us/newsroom/changes-in-taxation/corporate-income-tax-rate-to-be-lowered-and-deduction-period-for-business-losses-extended/), [mathematical share value](https://www.vero.fi/en/businesses-and-corporations/taxes-and-charges/limited-companies-and-cooperatives/tax-return/mathematical-and-comparison-values-of-your-companys-share/).

Run model regression checks with `node test.js`.

## Optional employee expansion

The owner’s operating surplus excludes all employee activity. Employee revenue = full-year headcount × hourly rate × available working days × working hours per day × billable allocation. Employment costs = headcount × (12 months of gross salary × (1 + employer contribution rate) + annual overhead). The difference flows into company pre-tax profit and the existing corporate tax and dividend model. Zero employees preserves solo projections. Defaults are illustrative, not a payroll quote. Annual headcount, salary, rate and allocation overrides are independent of the owner overrides. Working days, hours, contributions and overhead are master assumptions. No automatic modeling of hiring dates, payroll cash timing or owner management time.

## Maximize personal profit

A deterministic bounded beam search explores annual gross monthly salaries (0–€20,000) and preferential dividend payout percentages, using the existing projection engine and current tax assumptions. It updates only annual compensation overrides; business assumptions and employee overrides are retained. The objective is cumulative nominal personal net income within the selected horizon, with nonnegative closing net assets and the configured reserve whenever attainable without compensation. The search is approximate, not a guaranteed global optimum. It does not value remaining company assets or impose a minimum personal income. Fixed effective salary tax, simplified solvency and full-year assumptions remain important limitations. Undo restores the previous annual overrides until another edit. Annual payout percentages also work independently; the skip checkbox takes precedence.
