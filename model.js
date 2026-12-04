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
function project(s, overrides={}){
 let equity=s.opening, retained=s.retained, losses=0, rows=[];
 const capitalTax=x=>Math.max(0,Math.min(x,30000))*.30+Math.max(0,x-30000)*.34;
 for(let i=0;i<s.years;i++){
 const year=s.start+i, o=overrides[year]||{}, operating=o.profit??s.profit, salary=(o.salary??s.salary)*12;
 const cost=salary*(1+s.employer/100)+s.yel;
 const staff=employeeEconomics(s,o);
 const pre=operating+staff.employeeProfit-cost, taxable=Math.max(0,pre-losses);
 losses=Math.max(0,losses-pre);
 const corporateTax=taxable*(year>=2027?s.taxLater:s.taxNow)/100, after=pre-corporateTax;
 const limit=Math.max(0,equity)*.08;
 const dividend=Math.max(0,Math.min(limit,150000,retained,equity-s.reserve,equity+Math.min(0,after)-s.reserve))*(o.skipDividends?0:s.payout)/100;
 const dividendTax=capitalTax(s.otherCapital+dividend*.25)-capitalTax(s.otherCapital);
 const netSalary=salary*(1-s.salaryTax/100);
 equity+=after-dividend; retained+=after-dividend;
 rows.push({year,operating,employees:staff.employees,employeeRevenue:staff.employeeRevenue,employeeCost:staff.employeeCost,employeeProfit:staff.employeeProfit,salary,cost,pre,corporateTax,after,limit,dividend,dividendTax,netDividend:dividend-dividendTax,netSalary,net:netSalary+dividend-dividendTax,equity,retained,losses});
 }
 return rows;
}
if(typeof module!=='undefined')module.exports={project,employeeEconomics};else {root.project=project;root.employeeEconomics=employeeEconomics;}
})(typeof globalThis!=='undefined'?globalThis:this);