# One Man Oy — Finnish entrepreneur income simulator

A static, client-side scenario planner for a sole shareholder of a Finnish unlisted limited company. Open index.html locally or serve the repository with GitHub Pages (Settings → Pages → Deploy from a branch → main / root).

## Features
- Live salary, dividend and company equity charts; 1–25 year timeline.
- Master operating surplus and salary assumptions, with independent annual overrides.
- Adjustable effective salary deductions, employer costs, company-paid YEL, corporate tax, opening net assets, distributable earnings, reserve and dividend payout.
- A year picker, annual breakdown and CSV export with assumptions and overrides. Optional local save and restore. No dependencies or network requests.

## Method
Operating surplus is before owner compensation and corporate tax. Subtract annual salary, employer costs and company-paid YEL; offset eligible carried losses before corporate tax. Closing net assets = opening net assets + after-tax profit − gross dividends. Opening net assets proxy mathematical share value unless you enter a confirmed first-year value. Dividends are limited to 8% of mathematical share value, the remaining €150,000 preferential threshold across qualifying dividends, opening distributable earnings and the reserve, with a conservative projected-loss adjustment. The selected year shows which constraint binds. Enter other qualifying dividends as a gross annual amount to reduce the threshold. Include their taxable portion separately in other taxable capital income. Confirmed opening losses can be entered by tax year and are used oldest first. Losses through 2025 have a 10-year deduction period and qualifying losses from 2026 have a 25-year period, assuming continued eligibility. Only preferential dividends are modeled; 25% taxable as capital income at marginal 30/34% rates. No assumption of monthly dividend payments.

Salary tax defaults to the Helsinki progressive estimate for the projection year. Manual flat mode is still available. Actual tax must be verified separately.

Sources: [Vero dividend rules](https://www.vero.fi/en/individuals/property/investments/dividends/dividend-from-an-unlisted-company/), [corporate tax changes](https://www.vero.fi/en/About-us/newsroom/changes-in-taxation/corporate-income-tax-rate-to-be-lowered-and-deduction-period-for-business-losses-extended/), [mathematical share value](https://www.vero.fi/en/businesses-and-corporations/taxes-and-charges/limited-companies-and-cooperatives/tax-return/mathematical-and-comparison-values-of-your-companys-share/).

Run model regression checks with `node test.js`. GitHub Actions also runs the suite on pull requests and pushes to main.

## Optional employee expansion

The owner’s operating surplus excludes all employee activity. Employee revenue = full-year headcount × hourly rate × available working days × working hours per day × billable allocation. Employment costs = headcount × (12 months of gross salary × (1 + employer contribution rate) + annual overhead). The difference flows into company pre-tax profit and the existing corporate tax and dividend model. Zero employees preserves solo projections. Defaults are illustrative, not a payroll quote. Annual headcount, salary, rate and allocation overrides are independent of the owner overrides. Working days, hours, contributions and overhead are master assumptions. No automatic modeling of hiring dates, payroll cash timing or owner management time.

## Compare compensation plans

A deterministic bounded beam search explores annual gross monthly salaries (0–€20,000) and preferential dividend payout percentages, using the existing projection engine and current tax assumptions. The tool previews changes to personal income, company net assets, reserve breaches and annual compensation before **Apply plan** updates the overrides. Business assumptions and employee overrides are retained. The search preserves explicit dividend skips unless you opt in to changing them. The objective is cumulative nominal personal net income within the selected horizon, with nonnegative closing net assets and the configured reserve whenever attainable without compensation. The search is approximate, not a guaranteed global optimum. Its objective excludes remaining company assets and has no minimum personal income constraint. Estimated salary taxation, simplified solvency and full-year assumptions remain important limitations. Undo restores the previous annual overrides until another edit. Annual payout percentages also work independently; the skip checkbox takes precedence.

## Helsinki progressive salary taxation

The projection selects the 2026 or 2027 state brackets, basic allowance, employment credit and health insurance rates by year. The Helsinki municipal rate is 5.3% in both years. Both profiles include the standard earned-income deduction, estimated health contributions on confirmed YEL income and public broadcasting tax. Church tax defaults to zero. Company-paid YEL is separate from the confirmed work income. The profile assumes an owner without employee TyEL or unemployment deductions, other earned income, age or child credits, or individualized deductions.

Years after 2027 reuse the 2027 profile. The profile appears in the selected-year preview and each CSV row. Flat-rate mode is also available. The projections, optimizer and target solver use the same tax engine.

Sources include the [2026 state scale](https://www.finlex.fi/fi/lainsaadanto/saadoskokoelma/2025/1140), the [2026 income tax amendments](https://www.finlex.fi/en/legislation/collection/2025/1141), the [2026 Vero calculation decision](https://vero.fi/syventavat-vero-ohjeet/paatokset/47363/verohallinnon-paatos-ennakonpidatysprosenttien-laskentaperusteista-palkkatuloa-varten-ja-ennakonkannossa-maarattavan-ennakkoveron-laskentaperusteista-vuodelle-2026/), the [2027 scale](https://www.vero.fi/henkiloasiakkaat/verokortti-ja-veroilmoitus/tulot/ansiotulot/) and [2027 Vero calculation decision](https://www.vero.fi/syventavat-vero-ohjeet/paatokset/47363/verohallinnon-paatos-ennakonpidatysprosenttien-laskentaperusteista-palkkatuloa-varten-ja-ennakonkannossa-maarattavan-ennakkoveron-laskentaperusteista-vuodelle-2027/), and the Helsinki municipal rate decisions for [2026](https://paatokset.hel.fi/fi/asia/hel-2025-016033) and [2027](https://paatokset.hel.fi/fi/asia/hel-2026-015952).

The regression suite includes hand-calculated low-, middle- and high-income fixtures derived from these published rates. The low 2026 fixture uses the salary and YEL income from [Vero’s health-insurance example 11](https://www.vero.fi/syventavat-vero-ohjeet/ohje-hakusivu/338472/vakuutetun-sairausvakuutusmaksu2/). The estimates use the calculator’s stated scope. Use Vero for an individual tax card.

## Target monthly net income

Choose Fixed gross salary (default) or Target net income. Target includes annual net dividends divided by twelve, not monthly cash flow. Annual compensation mode and amount can override the master. The sequential solver checks each tax and dividend segment to find the smallest affordable gross salary in cents that reaches the target. For an unreachable target, it reports the highest feasible combined net income within the €20,000 monthly salary cap and the shortfall. The reserve is protected whenever attainable without salary; negative operating results may still violate it. Dividends alone may exceed the target. An optimization proposal can replace target modes with annual fixed-gross overrides on apply and supports undo. No change to underlying tax assumptions.

## Automatic YEL and new entrepreneur discount

Automatic YEL is the UI default: confirmed work income × standard contribution rate (24.4% planning assumption), reduced by 22% during remaining eligible discount months. Confirm eligibility using the new entrepreneur checkbox, then enter the remaining months. The standard contribution applies by default. Partial remaining years are prorated. Work income, rate and remaining months are editable; manual mode bypasses the discount. Company-paid YEL is independent of salary and flows into every projection and optimization. Assumes full-year coverage, no rate or income indexation, and actual eligibility; this is not an insurance quote.

## Monthly company cash flow

Enter opening cash to estimate liquidity independently of net assets. The default dividend payment month is June and can be changed for the whole projection. The model splits annual owner operating surplus, employee revenue and costs, gross salary and employer costs, and YEL equally across the months. Choose even monthly corporate tax payments or two equal payments in March and September. Use the schedule in the company’s actual tax prepayment decision when interpreting monthly balances. It deducts the gross dividend in the chosen month and carries December's closing cash into January. The panel highlights the lowest projected month-end balance and months with a funding gap. The optimizer and target solver still use the annual net asset reserve. An optimizer preview includes the proposed minimum cash balance when opening cash is supplied and flags the first funding-gap month, the largest projected gap and the number of months below zero. Cash-only edits preserve compensation undo. The cash panel also flags dividends where projected losses through the payment month may erode distributable earnings.

The model assumes income is received in the month it is earned and recurring costs are paid in the month they are incurred. Payment delays, intra-month timing, VAT, loan movements, and separately financed purchases or sales are outside the cash estimate.

## Save, compare and export scenarios

Save the active inputs in either the **Baseline** or **Alternative** slot. Both are stored in the current browser and can be restored independently. After restoring or resetting, use **Recover previous inputs** to recover the prior active scenario. A scenario saved by the previous single-slot version is available as the baseline. The comparison shows cumulative personal net income, closing net assets and lowest month-end cash for both saved scenarios, with differences for matching projection periods. Cash comparison requires opening cash in each scenario.

CSV includes the actual modeled personal tax year by row, scenario assumptions as JSON on the first data row, each year's overrides as JSON on its row, and annual cash statistics when opening cash is supplied. CSV also records the corporate tax payment schedule.
