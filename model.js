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
// Helsinki 2027 planning estimate; company-paid YEL, no TyEL or employee unemployment deductions.
const HELSINKI_2027={municipal:.053,brackets:[[0,.1264],[22700,.19],[33600,.3025],[41400,.3325],[53800,.375]]};
function salaryTaxEstimate(s,gross,dividend=0){
 if(s.salaryTaxMode!=='progressive')return gross*(s.salaryTax??30)/100;
 const yelIncome=Math.max(0,s.yelIncome??40000),daily=yelIncome*(yelIncome>=17870?.0101:.0019);
 const earned=Math.max(0,gross-Math.min(gross,750)),net=Math.max(0,earned-daily);
 const basic=x=>Math.max(0,Math.min(x,4400-Math.max(0,x-4400)*.18));
 const taxable=Math.max(0,net-basic(net));
 let state=0;const b=HELSINKI_2027.brackets;
 for(let i=0;i<b.length;i++)state+=Math.max(0,Math.min(taxable,b[i+1]?.[0]??Infinity)-b[i][0])*b[i][1];
 const credit=Math.max(0,Math.min(3660,gross*.18)-Math.max(0,Math.min(earned,58250)-38000)*.02);
 const municipal=taxable*.053,church=taxable*Math.max(0,s.churchTax??0)/100;
 const healthNet=Math.max(0,yelIncome-daily),health=Math.max(0,healthNet-basic(healthNet))*.0111;
 const yle=Math.min(160,Math.max(0,Math.max(earned+Math.max(0,s.otherCapital??0)+dividend*.25,yelIncome)-15150)*.025);
 return Math.max(0,state+municipal+church+health-credit)+daily+yle;
}
// Calendar-year model; remaining discount months are measured from projection start.
function yelExpense(s,year){
 if(s.yelMode!=='auto')return Math.max(0,s.yel??0);
 const months=s.newEntrepreneur?Math.max(0,Math.min(12,(s.yelDiscountMonths??48)-12*(year-s.start))):0;
 return Math.round(Math.max(0,s.yelIncome??40000)*Math.max(0,s.yelRate??24.4)/100*(1-.22*months/12)*100)/100;
}
function yearStep(s,year,o,state){
 let {equity,retained,losses}=state;
 const capitalTax=x=>Math.max(0,Math.min(x,30000))*.30+Math.max(0,x-30000)*.34;
 const operating=o.profit??s.profit,salary=(o.salary??s.salary)*12;
 const yel=yelExpense(s,year),cost=salary*(1+s.employer/100)+yel,staff=employeeEconomics(s,o);
 const pre=operating+staff.employeeProfit-cost,taxable=Math.max(0,pre-losses);
 losses=Math.max(0,losses-pre);
 const corporateTax=taxable*(year>=2027?s.taxLater:s.taxNow)/100,after=pre-corporateTax;
 const limit=Math.max(0,equity)*.08;
 const dividend=Math.max(0,Math.min(limit,150000,retained,equity-s.reserve,equity+Math.min(0,after)-s.reserve))*(o.skipDividends?0:Math.max(0,Math.min(100,o.payout??s.payout)))/100;
 const dividendTax=capitalTax(s.otherCapital+dividend*.25)-capitalTax(s.otherCapital),salaryTax=salaryTaxEstimate(s,salary,dividend),netSalary=salary-salaryTax;
 equity+=after-dividend;retained+=after-dividend;
 return {year,operating,employees:staff.employees,employeeRevenue:staff.employeeRevenue,employeeCost:staff.employeeCost,employeeProfit:staff.employeeProfit,salary,yel,cost,pre,corporateTax,after,limit,dividend,dividendTax,netDividend:dividend-dividendTax,salaryTax,salaryTaxRate:salary>0?salaryTax/salary*100:0,netSalary,net:netSalary+dividend-dividendTax,equity,retained,losses};
}
function targetCompensation(s,year,o,state){
 const target=Math.max(0,o.targetNet??s.targetNet??5000)*12;
 const evaluate=salary=>yearStep(s,year,{...o,salary},state);
 const zero=evaluate(0),floor=Math.max(0,Math.min(s.reserve,zero.equity));
 let result=zero;
 if(zero.equity>=floor-1e-7&&zero.net<target){
   let lo=0,hi=2000000;
   while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(evaluate(mid/100).equity>=floor-1e-7)lo=mid;else hi=mid-1;}
   const max=lo;
   // Net income need not increase monotonically: a larger salary can crowd
   // out dividends when the reserve binds. Include the dividend-cap kink and
   // sample the feasible range, then refine the first crossing / best region.
   const points=new Set([0,max]);
   for(let j=1;j<128;j++)points.add(Math.floor(max*j/128));
   if(zero.dividend>0){
     lo=0;hi=max;
     while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(evaluate(mid/100).dividend>=zero.dividend-1e-7)lo=mid;else hi=mid-1;}
     points.add(lo);points.add(Math.min(max,lo+1));
   }
   const ordered=[...points].sort((a,b)=>a-b);
   let best=zero,bestIndex=0,hit=false;
   for(let j=1;j<ordered.length;j++){
     const row=evaluate(ordered[j]/100);
     if(row.net>best.net){best=row;bestIndex=j;}
     if(row.net>=target){
       lo=ordered[j-1];hi=ordered[j];
       while(lo<hi){const mid=Math.floor((lo+hi)/2);if(evaluate(mid/100).net>=target)hi=mid;else lo=mid+1;}
       result=evaluate(lo/100);hit=true;break;
     }
   }
   if(!hit){
     lo=ordered[Math.max(0,bestIndex-1)];hi=ordered[Math.min(ordered.length-1,bestIndex+1)];
     while(hi-lo>6){const a=Math.floor((2*lo+hi)/3),b=Math.floor((lo+2*hi)/3);if(evaluate(a/100).net<evaluate(b/100).net)lo=a;else hi=b;}
     for(let j=lo;j<=hi;j++){const row=evaluate(j/100);if(row.net>best.net)best=row;}
     if(best.net>=target){lo=0;hi=Math.round(best.salary/12*100);while(lo<hi){const mid=Math.floor((lo+hi)/2);if(evaluate(mid/100).net>=target)hi=mid;else lo=mid+1;}result=evaluate(lo/100);}else result=best;
   }
 }
 return {...result,targetNetMonthly:target/12,targetShortfallMonthly:Math.max(0,(target-result.net)/12)};
}
function project(s,overrides={}){
 let state={equity:s.opening,retained:s.retained,losses:0},rows=[];
 for(let i=0;i<s.years;i++){const year=s.start+i;const o=overrides[year]||{},mode=o.compensationMode??(o.salary!==undefined?'gross':s.compensationMode??'gross');state=mode==='target'?targetCompensation(s,year,o,state):{...yearStep(s,year,o,state),targetNetMonthly:null,targetShortfallMonthly:0};rows.push(state);}
 return rows;
}
// Bounded deterministic beam search. Preserve a range of retained capital and
// tax-loss positions; include exact reserve/tax boundaries alongside grid points.
function maximizePersonal(s,overrides={}){
 const sum=rows=>rows.reduce((a,r)=>a+r.net,0),initial={equity:s.opening,retained:s.retained,losses:0,total:0,plan:[]};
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
   if(s.salaryTaxMode==='progressive'){
     const daily=(s.yelIncome??40000)*((s.yelIncome??40000)>=17870?.0101:.0019);
     for(const gross of [3660/.18,750+daily+22700,750+daily+28844,750+daily+33600,38750,750+daily+41400,750+daily+53800,59000])values.add(Math.min(max,Math.max(0,gross/12)));
   }
   return [...values].map(v=>Math.floor(v*100+eps)/100);
 };
 for(let i=0;i<years.length;i++){
   const year=years[i],o=overrides[year]||{},remaining=years.length-i-1,states=[];
   for(const state of beam){
     const target=floor(state,year,o);
     for(const salary of salaryCandidates(state,year,o)){
       const zero=yearStep(s,year,{...o,salary,payout:0,skipDividends:false},state);
       const full=yearStep(s,year,{...o,salary,payout:100,skipDividends:false},state);
       const maxP=full.dividend>0?Math.max(0,Math.min(100,(zero.equity-target)/full.dividend*100)):0;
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
   if(!states.length)return {ok:false,reason:'No solvent compensation plan found with the current operating assumptions and reserve.'};
   if(!remaining){best=states.reduce((a,b)=>b.total>a.total?b:a);break;}
   // Retain best net income in each equity/loss bucket, then sample the frontier.
   let lo=Infinity,hi=-Infinity;for(const st of states){lo=Math.min(lo,st.equity);hi=Math.max(hi,st.equity);}
   const width=Math.max(1,(hi-lo)/95),buckets=new Map();
   for(const st of states){const key=Math.floor((st.equity-lo)/width)+':'+Math.floor(st.losses/Math.max(1000,width));const prev=buckets.get(key);if(!prev||st.total>prev.total)buckets.set(key,st);}
   const frontier=[...buckets.values()];
   const value=st=>st.total+Math.max(0,st.equity-s.reserve)*Math.max(0,(s.salaryTaxMode==='progressive'?.75:1-s.salaryTax/100)/(1+s.employer/100),.925*(1-Math.pow(.92,remaining)));
   frontier.sort((a,b)=>value(b)-value(a));
   beam=frontier.slice(0,96);
   // Preserve the extremes even if near-term personal income is low.
   for(const st of [states.reduce((a,b)=>b.equity>a.equity?b:a),states.reduce((a,b)=>b.total>a.total?b:a)])if(!beam.includes(st))beam.push(st);
 }
 const optimized=Object.fromEntries(Object.entries(overrides).map(([k,v])=>[k,{...v}]));
 for(const p of best.plan)optimized[p.year]={...optimized[p.year],compensationMode:'gross',salary:p.salary,payout:p.payout,skipDividends:p.payout===0};
 const output=project(s,optimized),total=sum(output),before=sum(baseline);
 if(!feasible(output))return {ok:false,reason:'The candidate did not pass the reserve and equity checks.'};
 if(feasible(baseline)&&before>=total-eps)return {ok:true,unchanged:true,overrides,rows:baseline,before,total:before};
 return {ok:true,overrides:optimized,rows:output,before,total};
}
if(typeof module!=='undefined')module.exports={project,employeeEconomics,maximizePersonal,salaryTaxEstimate,yelExpense};else {root.project=project;root.employeeEconomics=employeeEconomics;root.maximizePersonal=maximizePersonal;root.salaryTaxEstimate=salaryTaxEstimate;root.yelExpense=yelExpense;}
})(typeof globalThis!=='undefined'?globalThis:this);