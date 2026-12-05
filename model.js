(function(root){
function employeeEconomics(s,o={}){
 const employees=Math.max(0,Math.floor(o.employees??s.employees??0));
 const salary=Math.max(0,o.employeeSalary??s.employeeSalary??6000);
 const rate=Math.max(0,o.employeeRate??s.employeeRate??100);
 const allocation=Math.max(0,Math.min(100,o.employeeAllocation??s.employeeAllocation??80));
 const days=Math.max(0,s.employeeDays??220), hours=Math.max(0,s.employeeHours??7.5);
 const contributions=Math.max(0,s.employeeContributions??20), overhead=Math.max(0,s.employeeOverhead??5000);
 const capacity=rate*days*hours, unitRevenue=capacity*allocation/100, unitCost=salary*12*(1+contributions/100)+overhead;
 const employeeRevenue=employees*unitRevenue, employeeCost=employees*unitCost;
 return {employees,employeeRevenue,employeeCost,employeeProfit:employeeRevenue-employeeCost,unitRevenue,unitCost,breakEven:capacity>0?unitCost/capacity*100:null};
}
// Calendar-year Helsinki profiles for a YEL-insured owner paid by their own Oy.
const TAX_PROFILES={
 2026:{brackets:[[0,.1264],[22000,.19],[32600,.3025],[40100,.3325],[52100,.375]],
   basic:4265,creditCap:3430,creditStart:35000,creditEnd:50550,
   healthRate:.011,dailyRate:.0088,dailyThreshold:17255,yelSurcharge:.0023},
 2027:{brackets:[[0,.1264],[22700,.19],[33600,.3025],[41400,.3325],[53800,.375]],
   basic:4400,creditCap:3660,creditStart:38000,creditEnd:58250,
   healthRate:.0111,dailyRate:.0082,dailyThreshold:17870,yelSurcharge:.0019}
};
const HELSINKI_MUNICIPAL_RATE=.053, EXPENSE_DEDUCTION=750, BASIC_PHASEOUT=.18;
const CREDIT_RATE=.18, CREDIT_PHASEOUT=.02;
const YLE_START=15150, YLE_CAP=160, YLE_RATE=.025;
const CAPITAL_THRESHOLD=30000, TAXABLE_DIVIDEND_SHARE=.25;
const basicAllowance=(net,maximum)=>Math.max(0,Math.min(net,maximum-Math.max(0,net-maximum)*BASIC_PHASEOUT));
const yelWorkIncome=s=>Math.max(0,s.yelIncome??40000);
const dailyContribution=(income,profile)=>income*(profile.yelSurcharge+(income>=profile.dailyThreshold?profile.dailyRate:0));
const profileYear=year=>year===2026?2026:2027;

function personalTaxYear(s,year=s.start??2027){
 return s.salaryTaxMode==='progressive'?profileYear(year):null;
}

function progressiveTaxParts(s,gross,dividend,profile){
 const yelIncome=yelWorkIncome(s),daily=dailyContribution(yelIncome,profile);
 const earned=Math.max(0,gross-EXPENSE_DEDUCTION),net=Math.max(0,earned-daily);
 const taxable=net-basicAllowance(net,profile.basic);
 let state=0;const brackets=profile.brackets;
 for(let i=0;i<brackets.length;i++){
   const [threshold,rate]=brackets[i];
   state+=Math.max(0,Math.min(taxable,brackets[i+1]?.[0]??Infinity)-threshold)*rate;
 }
 const credit=Math.min(profile.creditCap,gross*CREDIT_RATE)
   -Math.max(0,Math.min(earned,profile.creditEnd)-profile.creditStart)*CREDIT_PHASEOUT;
 const municipal=taxable*HELSINKI_MUNICIPAL_RATE,church=taxable*Math.max(0,s.churchTax??0)/100;
 const healthNet=Math.max(0,yelIncome-daily),health=(healthNet-basicAllowance(healthNet,profile.basic))*profile.healthRate;
 const yleIncome=earned+Math.max(0,s.otherCapital??0)+dividend*TAXABLE_DIVIDEND_SHARE;
 return {daily,incomeTax:state+municipal+church+health-credit,yleIncome};
}

function salaryTaxEstimate(s,gross,dividend=0,year=s.start??2027){
 const taxYear=personalTaxYear(s,year);
 if(taxYear===null)return gross*(s.salaryTax??30)/100;
 const {daily,incomeTax,yleIncome}=progressiveTaxParts(s,gross,dividend,TAX_PROFILES[taxYear]);
 const yle=Math.min(YLE_CAP,Math.max(0,Math.max(yleIncome,yelWorkIncome(s))-YLE_START)*YLE_RATE);
 return Math.max(0,incomeTax)+daily+yle;
}
// Calendar-year model; remaining discount months are measured from projection start.
function yelExpense(s,year){
 if(s.yelMode!=='auto')return Math.max(0,s.yel??0);
 const months=s.newEntrepreneur?Math.max(0,Math.min(12,(s.yelDiscountMonths??48)-12*(year-s.start))):0;
 return Math.round(Math.max(0,s.yelIncome??40000)*Math.max(0,s.yelRate??24.4)/100*(1-.22*months/12)*100)/100;
}
// Keep vintage metadata on the model state without changing the CSV row fields.
const lossBalances=Symbol('tax loss vintages');
function openingState(s){
 const balances=Object.entries(s.openingLosses??{}).map(([year,amount])=>({year:Number(year),amount}))
   .filter(loss=>Number.isInteger(loss.year)&&loss.year>0&&loss.year<s.start&&Number.isFinite(loss.amount)&&loss.amount>0)
   .sort((a,b)=>a.year-b.year);
 return {equity:s.opening,retained:s.retained,[lossBalances]:balances};
}
const lossTerm=year=>year>=2026?25:10;
function applyLosses(balances,year,profit){
 let taxable=Math.max(0,profit),losses=0;
 const remaining=[];
 for(const loss of balances){
   if(year-loss.year>lossTerm(loss.year))continue;
   const used=Math.min(taxable,loss.amount);
   taxable-=used;
   if(used<loss.amount){
     remaining.push(used===0?loss:{year:loss.year,amount:loss.amount-used});
     losses+=loss.amount-used;
   }
 }
 if(profit<0){remaining.push({year,amount:-profit});losses-=profit;}
 return {taxable,losses,remaining};
}

const annualSalaryFactor=s=>12*(1+s.employer/100);
const payoutFraction=(s,o)=>o.skipDividends?0:Math.max(0,Math.min(100,o.payout??s.payout))/100;

function dividendBounds(s,year,state){
 const shareValue=year===s.start?s.openingShareValue??state.equity:state.equity;
 const limit=Math.max(0,shareValue)*.08;
 const preferentialLimit=Math.max(0,150000-(s.otherPreferentialDividends??0));
 const caps=[[limit,'8% of mathematical share value'],[preferentialLimit,'Remaining preferential threshold'],
   [state.retained,'Opening distributable earnings'],[state.equity-s.reserve,'Net asset reserve']];
 const [cap,reason]=caps.reduce((a,b)=>b[0]<a[0]?b:a);
 return {limit,preferentialLimit,cap,reason};
}

function yearStep(s,year,o,state){
 let {equity,retained}=state;
 const otherCapital=s.otherCapital??0;
 const capitalTax=x=>Math.max(0,Math.min(x,CAPITAL_THRESHOLD))*.30+Math.max(0,x-CAPITAL_THRESHOLD)*.34;
 const operating=o.profit??s.profit,grossMonthly=o.salary??s.salary,salary=grossMonthly*12;
 const yel=yelExpense(s,year),cost=grossMonthly*annualSalaryFactor(s)+yel,staff=employeeEconomics(s,o);
 const pre=operating+staff.employeeProfit-cost;
 const {taxable,losses,remaining}=applyLosses(state[lossBalances],year,pre);
 const corporateTax=taxable*((year>=2027?s.taxLater:s.taxNow)/100),after=pre-corporateTax;
 const {limit,preferentialLimit,cap,reason}=dividendBounds(s,year,state);
 const lossAdjustedReserve=equity+Math.min(0,after)-s.reserve;
 const dividend=Math.max(0,Math.min(cap,lossAdjustedReserve))*payoutFraction(s,o);
 const dividendLimitReason=lossAdjustedReserve<cap?'Reserve after projected loss':reason;
 const dividendTax=capitalTax(otherCapital+dividend*TAXABLE_DIVIDEND_SHARE)-capitalTax(otherCapital);
 const salaryTax=salaryTaxEstimate(s,salary,dividend,year),netSalary=salary-salaryTax;
 equity+=after-dividend;retained+=after-dividend;
 return {year,operating,employees:staff.employees,employeeRevenue:staff.employeeRevenue,employeeCost:staff.employeeCost,
   employeeProfit:staff.employeeProfit,salary,yel,cost,pre,corporateTax,after,limit,preferentialLimit,dividendLimitReason,
   dividend,dividendTax,netDividend:dividend-dividendTax,salaryTax,salaryTaxRate:salary>0?salaryTax/salary*100:0,
   netSalary,net:netSalary+dividend-dividendTax,equity,retained,losses,[lossBalances]:remaining};
}

function salaryTaxBreakpoints(s,profile){
 const daily=dailyContribution(yelWorkIncome(s),profile);
 const allowanceEnd=profile.basic*(1+1/BASIC_PHASEOUT);
 const fromTaxable=value=>value<allowanceEnd?profile.basic+value/(1+BASIC_PHASEOUT):value;
 return [EXPENSE_DEDUCTION,EXPENSE_DEDUCTION+daily+profile.basic,EXPENSE_DEDUCTION+daily+allowanceEnd,
   profile.creditCap/CREDIT_RATE,EXPENSE_DEDUCTION+profile.creditStart,EXPENSE_DEDUCTION+profile.creditEnd,
   ...profile.brackets.map(([value])=>EXPENSE_DEDUCTION+daily+fromTaxable(value))];
}

function findSalaryBreakpoints(s,year,o,state,zero,max,evaluate){
 const factor=annualSalaryFactor(s), {cap}=dividendBounds(s,year,state);
 const deductible=state[lossBalances].reduce((sum,loss)=>sum+(year-loss.year<=lossTerm(loss.year)?loss.amount:0),0);
 const points=new Set([0,max]);
 const add=salary=>{if(salary>0&&salary<max)points.add(salary);};
 const sorted=()=>[...points].sort((a,b)=>a-b);
 add((zero.pre-deductible)/factor);
 if(cap>0&&payoutFraction(s,o)>0){
   add((zero.pre+state.equity-s.reserve-cap)/factor);
   add((zero.pre+state.equity-s.reserve)/factor);
 }
 const profile=TAX_PROFILES[personalTaxYear(s,year)];
 if(profile)salaryTaxBreakpoints(s,profile).forEach(gross=>add(gross/12));
 // Between these points the dividend and each unclamped tax component are affine.
 // Interpolate wherever a component crosses a tax threshold or a clamp boundary.
 const addCrossings=(left,right,a,b,levels)=>{
   if(a===b)return;
   for(const level of levels){
     if(level>Math.min(a,b)&&level<Math.max(a,b))add(left+(right-left)*(level-a)/(b-a));
   }
 };
 const intervals=sorted();
 const at=salary=>{
   const dividend=evaluate(salary).dividend;
   return {capital:(s.otherCapital??0)+dividend*TAXABLE_DIVIDEND_SHARE,
     tax:profile?progressiveTaxParts(s,salary*12,dividend,profile):null};
 };
 let left=intervals[0],a=at(left);
 for(const right of intervals.slice(1)){
   const b=at(right);
   addCrossings(left,right,a.capital,b.capital,[CAPITAL_THRESHOLD]);
   if(a.tax){
     addCrossings(left,right,a.tax.incomeTax,b.tax.incomeTax,[0]);
     addCrossings(left,right,a.tax.yleIncome,b.tax.yleIncome,[YLE_START,yelWorkIncome(s),YLE_START+YLE_CAP/YLE_RATE]);
   }
   left=right;a=b;
 }
 return sorted();
}

function targetCompensation(s,year,o,state){
 const target=Math.max(0,o.targetNet??s.targetNet??5000)*12;
 const evaluate=salary=>yearStep(s,year,{...o,salary},state);
 const zero=evaluate(0),floor=Math.max(0,Math.min(s.reserve,zero.equity));
 const eps=1e-7;
 let result=zero;
 if(zero.equity>=floor-eps&&zero.net<target-eps){
   let lo=0,hi=2000000;
   // Closing equity is nonincreasing with salary, even when dividends fall.
   while(lo<hi){
     const mid=Math.ceil((lo+hi)/2);
     if(evaluate(mid/100).equity>=floor-eps)lo=mid;else hi=mid-1;
   }
   const max=lo;
   const knots=findSalaryBreakpoints(s,year,o,state,zero,max/100,evaluate);
   const cents=[...new Set(knots.flatMap(salary=>[Math.floor(salary*100),Math.ceil(salary*100)]))]
     .filter(value=>value<=max).sort((a,b)=>a-b);
   let previous=0;
   for(const point of cents){
     if(point===0)continue;
     const row=evaluate(point/100);
     if(row.net>=target-eps){
       lo=previous+1;hi=point;
       while(lo<hi){
         const mid=Math.floor((lo+hi)/2);
         if(evaluate(mid/100).net>=target-eps)hi=mid;else lo=mid+1;
       }
       result=evaluate(lo/100);
       break;
     }
     if(row.net>result.net)result=row;
     previous=point;
   }
 }
 return {...result,targetNetMonthly:target/12,targetShortfallMonthly:Math.max(0,(target-result.net)/12)};
}
function project(s,overrides={}){
 let state=openingState(s),rows=[];
 for(let i=0;i<s.years;i++){
   const year=s.start+i,o=overrides[year]||{},master=s.compensationMode??'gross';
   const mode=o.compensationMode==='inherit'?master:o.compensationMode??(o.salary!==undefined?'gross':master);
   state=mode==='target'?targetCompensation(s,year,o,state):
     {...yearStep(s,year,o,state),targetNetMonthly:null,targetShortfallMonthly:0};
   if(![state.pre,state.corporateTax,state.net,state.retained,state.equity].every(Number.isFinite)){
     throw new RangeError('The '+year+' projection exceeds the supported numeric range.');
   }
   rows.push(state);
 }
 return rows;
}
// Bounded deterministic beam search. Preserve a range of retained capital and
// tax-loss positions; include exact reserve/tax boundaries alongside grid points.
function maximizePersonal(s,overrides={},options={}){
 const sum=rows=>rows.reduce((a,r)=>a+r.net,0),initial={...openingState(s),losses:0,total:0,plan:[]};
 const cap=20000,eps=.00001,years=Array.from({length:s.years},(_,i)=>s.start+i);
 const baseline=project(s,overrides);
 // The reserve is a target until reachable: never allow discretionary compensation
 // to delay reaching it, and never permit negative closing equity.
 const floor=(state,year,o)=>Math.max(0,Math.min(s.reserve,yearStep(s,year,{...o,salary:0,payout:0,skipDividends:false},state).equity));
 const feasible=(rows)=>{let state=initial;for(const r of rows){if(r.equity+eps<floor(state,r.year,overrides[r.year]||{}))return false;state=r;}return true;};
 let beam=[initial],best=null;
 const salaryCandidates=(state,year,o)=>{
   const zero=yearStep(s,year,{...o,salary:0,payout:0,skipDividends:false},state),target=floor(state,year,o);
   if(zero.equity+eps<target)return [];
   let lo=0,hi=cap;
   for(let j=0;j<38;j++){let mid=(lo+hi)/2;if(yearStep(s,year,{...o,salary:mid,payout:0,skipDividends:false},state).equity>=target)lo=mid;else hi=mid;}
   const max=Math.min(cap,Math.floor(lo*100+eps)/100),factor=12*(1+s.employer/100);
   const values=new Set([0,max,Math.min(max,Math.max(0,o.salary??s.salary)),Math.min(max,Math.max(0,zero.pre/factor)),Math.min(max,Math.max(0,(zero.pre-state.losses)/factor))]);
   for(let j=1;j<24;j++)values.add(Math.floor(max*j/24*100)/100);
   const profile=TAX_PROFILES[personalTaxYear(s,year)];
   if(profile){
     for(const gross of salaryTaxBreakpoints(s,profile))values.add(Math.min(max,Math.max(0,gross/12)));
   }
   return [...values].map(v=>Math.floor(v*100+eps)/100);
 };
 for(let i=0;i<years.length;i++){
   const year=years[i],o=overrides[year]||{},remaining=years.length-i-1,states=[];
   const preserveSkip=o.skipDividends&&!options.allowDividendChanges;
   for(const state of beam){
     const target=floor(state,year,o);
     for(const salary of salaryCandidates(state,year,o)){
       const zero=yearStep(s,year,{...o,salary,payout:0,skipDividends:false},state);
       const full=yearStep(s,year,{...o,salary,payout:100,skipDividends:false},state);
       const maxP=!preserveSkip&&full.dividend>0?Math.max(0,Math.min(100,(zero.equity-target)/full.dividend*100)):0;
       const pcts=new Set([0,maxP,Math.min(maxP,o.skipDividends?0:(o.payout??s.payout))]);
       if(remaining>0){for(const p of [.25,.5,.75])pcts.add(maxP*p);}
       for(const raw of pcts){
         const payout=Math.floor(Math.max(0,raw)*100+eps)/100;
         const row=yearStep(s,year,{...o,salary,payout,skipDividends:false},state);
         if(row.equity+eps<target)continue;
         states.push({...row,total:state.total+row.net,plan:[...state.plan,{year,salary,payout}]});
       }
     }
   }
   if(!states.length)return {ok:false,reason:'The search found no compensation plan that meets the net-asset checks.'};
   if(!remaining){best=states.reduce((a,b)=>b.total>a.total?b:a);break;}
   // Retain best net income in each equity/loss bucket, then sample the frontier.
   let lo=Infinity,hi=-Infinity;for(const st of states){lo=Math.min(lo,st.equity);hi=Math.max(hi,st.equity);}
   const width=Math.max(1,(hi-lo)/95),buckets=new Map();
   for(const st of states){const expiring=st[lossBalances].filter(loss=>loss.year+lossTerm(loss.year)<years.at(-1))
     .map(loss=>loss.year+'='+Math.floor(loss.amount/Math.max(1000,width))).join(',');
   const key=Math.floor((st.equity-lo)/width)+':'+Math.floor(st.losses/Math.max(1000,width))+':'+expiring;const prev=buckets.get(key);if(!prev||st.total>prev.total)buckets.set(key,st);}
   const frontier=[...buckets.values()];
   const value=st=>st.total+Math.max(0,st.equity-s.reserve)*Math.max(0,(s.salaryTaxMode==='progressive'?.75:1-s.salaryTax/100)/(1+s.employer/100),.925*(1-Math.pow(.92,remaining)));
   frontier.sort((a,b)=>value(b)-value(a));
   beam=frontier.slice(0,96);
   // Preserve the extremes even if near-term personal income is low.
   for(const st of [states.reduce((a,b)=>b.equity>a.equity?b:a),states.reduce((a,b)=>b.total>a.total?b:a)])if(!beam.includes(st))beam.push(st);
 }
 const optimized=Object.fromEntries(Object.entries(overrides).map(([k,v])=>[k,{...v}]));
 for(const p of best.plan)optimized[p.year]={...optimized[p.year],compensationMode:'gross',salary:p.salary,payout:p.payout,skipDividends:!!overrides[p.year]?.skipDividends&&p.payout===0};
 const output=project(s,optimized),total=sum(output),before=sum(baseline);
 if(!feasible(output))return {ok:false,reason:'The candidate did not pass the reserve and equity checks.'};
 if(feasible(baseline)&&before>=total-eps)return {ok:true,unchanged:true,overrides,rows:baseline,before,total:before};
 return {ok:true,overrides:optimized,rows:output,before,total};
}
// Cash timing is a separate estimate. Recurring flows follow the annual model
// evenly, and the full company dividend leaves cash in the selected month.
function projectCashFlow(s,rows=project(s)){
 if(!Number.isFinite(s.openingCash))return null;
 const dividendMonth=s.dividendMonth??6;
 let balance=s.openingCash,lowest=null,shortfalls=0;
 const months=[];
 for(const row of rows){
   const opening=balance;
   const recurringBeforeTax=(row.operating+row.employeeProfit-row.cost)/12;
   const twoInstalments=s.corporateTaxSchedule==='two-instalments';
   const instalment=row.corporateTax/2;
   for(let month=1;month<=12;month++){
     const dividend=month===dividendMonth?row.dividend:0;
     const tax=twoInstalments?(month===3||month===9?instalment:0):row.corporateTax/12;
     const taxToDate=twoInstalments?instalment*(Number(month>=3)+Number(month>=9)):month*tax;
     const recurring=recurringBeforeTax-tax;
     const cash=opening+month*recurringBeforeTax-taxToDate-(month>=dividendMonth?row.dividend:0);
     // Keep floating point residue from flagging a zero balance as a shortfall.
     balance=Math.abs(cash)<1e-8?0:cash;
     const record={year:row.year,month,recurring,tax,dividend,closingCash:balance};
     if(lowest===null||balance<lowest.closingCash)lowest=record;
     if(balance<0)shortfalls++;
     months.push(record);
   }
 }
 return {months,lowest,closingCash:balance,shortfalls};
}

// Use the same month-end convention as the cash estimate. Reduce opening
// earnings by projected losses through the payment month, without crediting profits.
function dividendEarningsShortfalls(s,rows=project(s)){
 const month=s.dividendMonth??6;
 return rows.flatMap(row=>{
   const openingEarnings=row.retained-row.after+row.dividend;
   const available=Math.max(0,openingEarnings+Math.min(0,row.after)*month/12);
   return row.dividend>available+1e-7?[{year:row.year,month,shortfall:row.dividend-available}]:[];
 });
}

const calculator={project,projectCashFlow,dividendEarningsShortfalls,employeeEconomics,maximizePersonal,salaryTaxEstimate,personalTaxYear,yelExpense};
if(typeof module!=='undefined')module.exports=calculator;
else Object.assign(root,calculator);
})(typeof globalThis!=='undefined'?globalThis:this);
