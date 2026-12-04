(function(root){
function project(s, overrides={}){
 let equity=s.opening, retained=s.retained, losses=0, rows=[];
 const capitalTax=x=>Math.max(0,Math.min(x,30000))*.30+Math.max(0,x-30000)*.34;
 for(let i=0;i<s.years;i++){
 const year=s.start+i, o=overrides[year]||{}, operating=o.profit??s.profit, salary=(o.salary??s.salary)*12;
 const cost=salary*(1+s.employer/100)+s.yel;
 const pre=operating-cost, taxable=Math.max(0,pre-losses);
 losses=Math.max(0,losses-pre);
 const corporateTax=taxable*(year>=2027?s.taxLater:s.taxNow)/100, after=pre-corporateTax;
 const limit=Math.max(0,equity)*.08;
 const dividend=Math.max(0,Math.min(limit,150000,retained,equity-s.reserve,equity+Math.min(0,after)-s.reserve))*(o.skipDividends?0:s.payout)/100;
 const dividendTax=capitalTax(s.otherCapital+dividend*.25)-capitalTax(s.otherCapital);
 const netSalary=salary*(1-s.salaryTax/100);
 equity+=after-dividend; retained+=after-dividend;
 rows.push({year,operating,salary,cost,pre,corporateTax,after,limit,dividend,dividendTax,netDividend:dividend-dividendTax,netSalary,net:netSalary+dividend-dividendTax,equity,retained,losses});
 }
 return rows;
}
if(typeof module!=='undefined')module.exports={project};else root.project=project;
})(typeof globalThis!=='undefined'?globalThis:this);