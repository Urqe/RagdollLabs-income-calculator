const assert=require('node:assert/strict');
const {project,employeeEconomics,maximizePersonal,salaryTaxEstimate,yelExpense,personalTaxYear,projectCashFlow,dividendEarningsShortfalls}=require('./model');
const s={start:2027,years:2,profit:100000,salary:0,salaryTax:30,employer:0,yel:0,opening:0,retained:0,reserve:0,payout:100,taxNow:20,taxLater:18,otherCapital:0};
const r=project(s);
assert.equal(r[0].dividend,0);assert.equal(r[0].equity,82000);
assert.equal(r[1].dividend,6560);assert.equal(r[1].dividendTax,492);assert.equal(r[1].equity,157440);
assert.equal(project(s,{2027:{profit:-10000}})[1].corporateTax,16200);
assert.equal(project({...s,opening:100000,retained:0})[0].dividend,0);
assert.equal(project({...s,opening:100000,retained:100000,otherCapital:30000})[0].dividendTax,680);
assert.equal(project({...s,opening:3000000,retained:3000000})[0].dividend,150000);
assert.equal(project({...s,opening:100000,retained:100000,reserve:99000})[0].dividend,1000);
const skipped=project({...s,years:3},{2028:{skipDividends:true}});
assert.equal(skipped[1].dividend,0);
assert.equal(skipped[1].equity,164000);
assert.equal(skipped[2].dividend,13120);
assert.equal(skipped[1].dividendTax,0);
const staff={employees:2,employeeSalary:6000,employeeRate:100,employeeAllocation:80,employeeDays:220,employeeHours:7.5,employeeContributions:20,employeeOverhead:5000};
const e=employeeEconomics(staff);
assert.equal(e.employeeRevenue,264000);assert.equal(e.employeeCost,182800);assert.equal(e.employeeProfit,81200);
assert.equal(project({...s,...staff})[0].pre,181200);
assert.equal(project({...s,...staff})[0].after,148584);
assert.equal(project({...s,...staff},{2027:{employees:0}})[0].after,82000);
assert.equal(project({...s,...staff},{2027:{employeeAllocation:0}})[0].employeeProfit,-182800);
assert.equal(project({...s,...staff},{2027:{employeeSalary:5000,employeeRate:100,employeeAllocation:100,employees:1}})[0].employeeProfit,88000);
assert.equal(project({...s,employees:0})[0].after,r[0].after);
assert.equal(project({...s,employees:0},{2028:{employees:1}})[1].employeeProfit,40600);
const optSettings={...s,years:3,salary:1000,employer:2,reserve:20000};
const optOverrides={2028:{profit:70000,employees:1,skipDividends:true}};
const opt=maximizePersonal(optSettings,optOverrides);
assert.equal(opt.ok,true);assert.ok(opt.total>=opt.before-0.01);
assert.ok(opt.rows.every(row=>row.equity>=20000-0.01));
assert.equal(opt.overrides[2028].profit,70000);assert.equal(opt.overrides[2028].employees,1);
assert.ok(Math.abs(opt.total-opt.rows.reduce((a,r)=>a+r.net,0))<0.01);
assert.equal(project({...s,opening:100000,retained:100000},{2027:{payout:50}})[0].dividend,4000);
assert.equal(maximizePersonal({...s,profit:-100000}).ok,false);
const progressive={...s,salaryTaxMode:'progressive',yelIncome:40000,churchTax:0};
assert.equal(salaryTaxEstimate(s,60000),18000);
assert.ok(salaryTaxEstimate(progressive,120000)/120000>salaryTaxEstimate(progressive,60000)/60000);
assert.ok(salaryTaxEstimate(progressive,60000)>0);
assert.ok(salaryTaxEstimate(progressive,0)>0);
assert.ok(salaryTaxEstimate({...progressive,churchTax:1},60000)>salaryTaxEstimate(progressive,60000));
const progressiveOpt=maximizePersonal({...progressive,years:4,reserve:20000,salary:5000,yel:10000});
assert.equal(progressiveOpt.ok,true);
assert.ok(progressiveOpt.total>=progressiveOpt.before-.01);
assert.ok(progressiveOpt.rows.every(r=>r.equity>=20000-.01));
const targetSettings={...s,profit:120000,compensationMode:'target',targetNet:5000,salary:9000,reserve:20000};
const targetRows=project(targetSettings);
assert.ok(Math.abs(targetRows[0].net/12-5000)<.01);
assert.ok(targetRows[1].salary<targetRows[0].salary);
assert.ok(targetRows.every(x=>x.equity>=20000-.01));
assert.ok(Math.abs(project(targetSettings,{2028:{skipDividends:true}})[1].salary-targetRows[0].salary)<.01);
assert.equal(project(targetSettings,{2027:{compensationMode:'gross',salary:2000}})[0].salary,24000);
assert.ok(Math.abs(project(targetSettings,{2027:{compensationMode:'target',targetNet:3000}})[0].net/12-3000)<.01);
const limited=project({...targetSettings,profit:30000})[0];
assert.ok(limited.targetShortfallMonthly>0);assert.ok(limited.equity>=20000-.01);
const excess=project({...targetSettings,opening:1000000,retained:1000000,targetNet:1000})[0];
assert.equal(excess.salary,0);assert.ok(excess.net/12>1000);
const insolvent=project({...targetSettings,profit:-1000})[0];assert.equal(insolvent.salary,0);assert.ok(insolvent.targetShortfallMonthly>0);
const pt=project({...progressive,compensationMode:'target',targetNet:4000,profit:120000,yel:10000,reserve:20000});
assert.ok(pt.every(x=>Math.abs(x.net/12-4000)<.01));
const ot=maximizePersonal({...targetSettings,years:3});
assert.ok(ot.ok);if(!ot.unchanged)assert.ok(ot.rows.every(x=>x.targetNetMonthly===null));
const crowd={...s,years:1,opening:100000,retained:100000,reserve:20000,profit:0,compensationMode:'target',targetNet:4800};
const cr=project(crowd)[0];assert.ok(Math.abs(cr.net/12-4800)<.01);assert.ok(cr.dividend>0);assert.ok(cr.equity>=20000-.01);
const peak=project({...crowd,targetNet:6000})[0];assert.ok(peak.net/12>4800);assert.ok(peak.targetShortfallMonthly>0);assert.ok(peak.dividend>0);
const yelAuto={...s,years:6,yelMode:'auto',yelIncome:40000,yelRate:24.4,newEntrepreneur:true,yelDiscountMonths:48};
assert.equal(yelExpense(yelAuto,2027),7612.8);
assert.equal(yelExpense(yelAuto,2030),7612.8);
assert.equal(yelExpense(yelAuto,2031),9760);
assert.equal(yelExpense({...yelAuto,newEntrepreneur:false},2027),9760);
assert.equal(yelExpense({...yelAuto,yelDiscountMonths:18},2028),8686.4);
assert.equal(yelExpense({...yelAuto,yelMode:'manual',yel:12345},2027),12345);
assert.equal(yelExpense({...yelAuto,yelIncome:60000},2027),11419.2);
assert.equal(project(yelAuto)[0].pre,92387.2);
assert.equal(project(yelAuto)[4].yel,9760);
assert.ok(maximizePersonal({...yelAuto,years:2}).ok);
// The first reachable target is on a narrow peak before a later crossing.
const narrowPeak={
 ...s,years:1,profit:36752,employer:11,opening:455118,retained:73104,reserve:396452,
 payout:55,otherCapital:29226,yelIncome:30918,salaryTaxMode:'progressive',
 compensationMode:'target',targetNet:5043.12
};
const firstHit=project(narrowPeak)[0];
assert.ok(firstHit.salary/12<=4571.85+1e-8);
assert.ok(firstHit.net/12>=narrowPeak.targetNet);
assert.ok(firstHit.equity>=narrowPeak.reserve);
const previousCent=project({...narrowPeak,compensationMode:'gross',salary:firstHit.salary/12-.01})[0];
assert.ok(previousCent.net/12<narrowPeak.targetNet);
const unreachable=project({...crowd,targetNet:20000})[0];
assert.ok(unreachable.targetShortfallMonthly>0);
for(const salary of [0,unreachable.salary/12-.01,unreachable.salary/12+.01,6666.66]){
 const alternative=project({...crowd,compensationMode:'gross',salary})[0];
 assert.ok(unreachable.net>=alternative.net-1e-7);
}

const skipSettings={...s,years:1,profit:0,salaryTax:65,opening:100000,retained:100000};
const skipOverride={2027:{skipDividends:true}};
assert.equal(maximizePersonal(skipSettings,skipOverride).rows[0].dividend,0);
assert.ok(maximizePersonal(skipSettings,skipOverride,{allowDividendChanges:true}).rows[0].dividend>0);
assert.equal(project(targetSettings,{2027:{compensationMode:'inherit',salary:1000,targetNet:2500}})[0].targetNetMonthly,2500);
assert.equal(project({...s,opening:3000000,retained:3000000,otherPreferentialDividends:100000})[0].dividend,50000);
const shareValueRows=project({...s,opening:100000,retained:100000,openingShareValue:50000});
assert.equal(shareValueRows[0].dividend,4000);
assert.equal(shareValueRows[1].limit,shareValueRows[0].equity*.08);
assert.equal(project({...s,opening:100000,retained:100000,openingShareValue:0})[0].dividend,0);

// A loss is deductible through the last eligible year and is consumed oldest first.
const eligible=project({...s,start:2035,openingLosses:{2024:200000,2025:150000,2026:50000}});
assert.equal(eligible[0].corporateTax,0);
assert.equal(eligible[0].losses,100000);
assert.equal(eligible[1].corporateTax,9000);
assert.equal(project({...s,start:2051,years:2,profit:0,openingLosses:{2026:1000}})[0].losses,1000);
const expiredNew=project({...s,start:2051,years:2,profit:0,openingLosses:{2026:1000}})[1];
assert.equal(expiredNew.losses,0);
// Annual totals calculated independently from the published state scales,
// Vero's annual calculation decisions, and Helsinki's 5.30% municipal rate.
// The 2026 low-income case uses Vero health-insurance example 11. The
// employment credit covers state, municipal and health care tax in that case.
const annualTaxFixtures=[
 // Tax year, gross pay, YEL work income, estimated tax and contributions.
 [2026,9000,11000,25.30],
 [2026,48000,20000,9257.95],
 [2026,120000,40000,40285.13],
 [2027,9000,11000,20.90],
 [2027,48000,20000,8759.97],
 [2027,120000,40000,39862.38]
];
for(const [year,salary,yelIncome,expected] of annualTaxFixtures){
 const profile={...progressive,start:year,yelIncome};
 assert.equal(salaryTaxEstimate(profile,salary).toFixed(2),expected.toFixed(2),year+' tax for '+salary);
}
const spanningSettings={...progressive,start:2026,years:3,salary:4000,yelIncome:20000};
const spanning=project(spanningSettings);
assert.deepEqual(spanning.map(row=>personalTaxYear(spanningSettings,row.year)),[2026,2027,2027]);
assert.deepEqual(spanning.map(row=>row.salaryTax.toFixed(2)),['9257.95','8759.97','8759.97']);
assert.equal(personalTaxYear(s,2026),null);
const target2026={...spanningSettings,years:1,compensationMode:'target',targetNet:3500};
const targetRow=project(target2026)[0];
assert.ok(targetRow.net/12>=3500);
assert.ok(project({...target2026,compensationMode:'gross',salary:targetRow.salary/12-.01})[0].net/12<3500);

const cashSettings={...s,years:2,profit:12000,taxLater:0,opening:500000,retained:500000,
 openingCash:36000,dividendMonth:1};
const cashAnnual=project(cashSettings,{2028:{skipDividends:true}});
const cash=projectCashFlow(cashSettings,cashAnnual);
assert.equal(cash.months.length,24);
assert.equal(cash.months[0].dividend,40000);
assert.equal(cash.lowest.closingCash,-3000);
assert.equal(cash.shortfalls,3);
assert.equal(cash.months[11].closingCash,8000);
assert.equal(cash.months[12].closingCash,9000);
assert.equal(cash.closingCash,20000);
const december=projectCashFlow({...cashSettings,dividendMonth:12},cashAnnual);
assert.equal(december.shortfalls,0);
assert.equal(december.months[11].dividend,40000);
assert.equal(december.closingCash,cash.closingCash);
assert.equal(projectCashFlow({...cashSettings,openingCash:null},cashAnnual),null);
const staffedCashSettings={...s,years:1,profit:120000,salary:5000,employer:2,yel:9500,
 ...staff,openingCash:0};
const staffedAnnual=project(staffedCashSettings);
const staffedCash=projectCashFlow(staffedCashSettings,staffedAnnual);
assert.ok(Math.abs(staffedCash.closingCash-staffedAnnual[0].after)<1e-8);
const marchTax={...s,years:1,profit:6666.67,opening:15000,retained:15000,
 openingCash:0,dividendMonth:3};
const monthlyTax=projectCashFlow(marchTax);
const twoPayments=projectCashFlow({...marchTax,corporateTaxSchedule:'two-instalments'});
assert.equal(monthlyTax.months[2].closingCash.toFixed(2),'166.67');
assert.equal(twoPayments.months[2].closingCash.toFixed(2),'-133.33');
assert.deepEqual(twoPayments.months.filter(month=>month.tax>0).map(month=>month.month),[3,9]);
assert.equal(monthlyTax.closingCash.toFixed(2),twoPayments.closingCash.toFixed(2));
const lossAtPayout={...s,years:1,profit:-100000,opening:500000,retained:10000,dividendMonth:12};
assert.deepEqual(dividendEarningsShortfalls(lossAtPayout),[{year:2027,month:12,shortfall:10000}]);
assert.deepEqual(dividendEarningsShortfalls(lossAtPayout,project(lossAtPayout,{2027:{skipDividends:true}})),[]);
assert.throws(()=>project(s,{2027:{profit:1.7e308},2028:{profit:1.7e308}}),/supported numeric range/);
console.log('All model checks passed');
