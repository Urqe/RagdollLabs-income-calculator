# One Man Oy — Finnish entrepreneur income simulator

A static, client-side scenario planner for a sole shareholder of a Finnish unlisted limited company. Open index.html locally or serve the repository with GitHub Pages (Settings → Pages → Deploy from a branch → main / root).

## Features
- Live salary, dividend and company equity charts; 1–25 year timeline.
- Master operating surplus and salary assumptions, with independent annual overrides.
- Adjustable effective salary deductions, employer costs, company-paid YEL, corporate tax, opening net assets, distributable earnings, reserve and dividend payout.
- A year picker, annual breakdown and CSV export with assumptions and overrides. Optional local save and restore. No dependencies or network requests.

## Method
Operating surplus is before owner compensation and corporate tax. Subtract annual salary, employer costs and company-paid YEL; offset eligible carried losses before corporate tax. Closing net assets = opening net assets + after-tax profit − gross dividends. Opening net assets proxy mathematical share value unless you enter a confirmed first-year value. Dividends are limited to 8% of mathematical share value, the remaining €150,000 preferential threshold across qualifying dividends, opening distributable earnings and the reserve, with a conservative projected-loss adjustment. The selected year shows which constraint binds. Enter other qualifying dividends as a gross annual amount to reduce the threshold. Include their taxable portion separately in other taxable capital income. Confirmed opening losses can be entered by tax year and are used oldest first. Losses through 2025 have a 10-year deduction period and qualifying losses from 2026 have a 25-year period, assuming continued eligibility. Only preferential dividends are modeled; 25% taxable as capital income at marginal 30/34% rates. No assumption of monthly dividend payments.

Salary tax defaults to the Helsinki 2027 progressive estimate described below. Manual flat mode is still available. Actual tax must be verified separately.

Sources: [Vero dividend rules](https://www.vero.fi/en/individuals/property/investments/dividends/dividend-from-an-unlisted-company/), [corporate tax changes](https://www.vero.fi/en/About-us/newsroom/changes-in-taxation/corporate-income-tax-rate-to-be-lowered-and-deduction-period-for-business-losses-extended/), [mathematical share value](https://www.vero.fi/en/businesses-and-corporations/taxes-and-charges/limited-companies-and-cooperatives/tax-return/mathematical-and-comparison-values-of-your-companys-share/).

Run model regression checks with `node test.js`.

## Optional employee expansion

The owner’s operating surplus excludes all employee activity. Employee revenue = full-year headcount × hourly rate × available working days × working hours per day × billable allocation. Employment costs = headcount × (12 months of gross salary × (1 + employer contribution rate) + annual overhead). The difference flows into company pre-tax profit and the existing corporate tax and dividend model. Zero employees preserves solo projections. Defaults are illustrative, not a payroll quote. Annual headcount, salary, rate and allocation overrides are independent of the owner overrides. Working days, hours, contributions and overhead are master assumptions. No automatic modeling of hiring dates, payroll cash timing or owner management time.

## Compare compensation plans

A deterministic bounded beam search explores annual gross monthly salaries (0–€20,000) and preferential dividend payout percentages, using the existing projection engine and current tax assumptions. The tool previews changes to personal income, company net assets, reserve breaches and annual compensation before **Apply plan** updates the overrides. Business assumptions and employee overrides are retained. The search preserves explicit dividend skips unless you opt in to changing them. The objective is cumulative nominal personal net income within the selected horizon, with nonnegative closing net assets and the configured reserve whenever attainable without compensation. The search is approximate, not a guaranteed global optimum. Its objective excludes remaining company assets and has no minimum personal income constraint. Estimated salary taxation, simplified solvency and full-year assumptions remain important limitations. Undo restores the previous annual overrides until another edit. Annual payout percentages also work independently; the skip checkbox takes precedence.

## Helsinki progressive salary taxation

The default UI uses 2027 Helsinki state brackets and 5.3% municipal tax, standard earned-income deduction, basic allowance, employment credit, estimated health contributions on confirmed YEL income and public broadcasting tax. Church tax defaults to zero. Company-paid YEL is separate from the confirmed work income (default €40,000); no employee TyEL/unemployment deductions. Health contribution bases and credit treatment are approximations; no other earned income, age/child credits or individualized deductions. 2027 parameters are held constant throughout all years, including 2026. The assumed personal tax profile is shown beside the results and included in CSV exports. The tax preview uses the same figures as the selected year. Flat-rate mode is retained. The same engine is used for projections and optimization. Sources: [state scale](https://vero.fi/henkiloasiakkaat/verokortti-ja-veroilmoitus/tulot/ansiotulot/), [automatic deductions](https://www.vero.fi/en/individuals/deductions/what-can-I-deduct/these-deductions-are-calculated-automatically-by-the-tax-administration/), [2027 tax bases](https://vero.fi/en/individuals/tax-cards-and-tax-returns/tax_card/tax-rate-and-income-ceiling/tax-bases/). Not a replacement for Vero's calculator.

## Target monthly net income

Choose Fixed gross salary (default) or Target net income. Target includes annual net dividends divided by twelve, not monthly cash flow. Annual compensation mode and amount can override the master. The sequential solver checks each tax and dividend segment to find the smallest affordable gross salary in cents that reaches the target. For an unreachable target, it reports the highest feasible combined net income within the €20,000 monthly salary cap and the shortfall. The reserve is protected whenever attainable without salary; negative operating results may still violate it. Dividends alone may exceed the target. An optimization proposal can replace target modes with annual fixed-gross overrides on apply and supports undo. No change to underlying tax assumptions.

## Automatic YEL and new entrepreneur discount

Automatic YEL is the UI default: confirmed work income × standard contribution rate (24.4% planning assumption), reduced by 22% during remaining eligible discount months. Confirm eligibility using the new entrepreneur checkbox, then enter the remaining months. The standard contribution applies by default. Partial remaining years are prorated. Work income, rate and remaining months are editable; manual mode bypasses the discount. Company-paid YEL is independent of salary and flows into every projection and optimization. Assumes full-year coverage, no rate or income indexation, and actual eligibility; this is not an insurance quote.

## Save and export a scenario

Use **Save on this device** and **Restore saved scenario** in Scenario assumptions to keep one scenario in the current browser. CSV includes both the tax profile and assumed year, scenario assumptions as JSON on the first data row, and each projected year’s overrides as JSON on its row.
