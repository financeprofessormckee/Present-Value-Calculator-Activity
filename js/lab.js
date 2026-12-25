/* Optional experiment tools. Pure functions; no storage, network, or DOM access. */
(function(root,factory) {
  if(typeof module==='object' && module.exports) module.exports=factory(require('./model.js'));
  else root.PresentValueLab=factory(root.PresentValueModel);
})(typeof self!=='undefined' ? self : this,function(M) {
  'use strict';
  function copy(state) {
    var error=M.validateState(state); if(error) throw new RangeError(error);
    return {rate:Number(state.rate),payments:state.payments.map(p=>({id:p.id,amount:Number(p.amount),year:Number(p.year)}))};
  }
  function sensitivity(state) {
    var scenario=copy(state), points=[];
    for(var i=0;i<=250;i+=5) {
      scenario.rate=i/10;
      points.push({rate:scenario.rate,net:M.calculate(scenario).net});
    }
    return points;
  }
  function compare(saved,current) {
    var a=M.calculate(saved), b=M.calculate(current);
    return ['nominal','receipts','outflows','net'].map(key=>({key:key,saved:a[key],current:b[key],change:b[key]-a[key]}));
  }
  // Follow two accounts at the annual rate, which is also charged on a balance below zero. The payments
  // account takes every payment in its year. The other holds a lump sum from today, the net PV by default.
  // In each row, `later` is what the payments still to come are worth in that year.
  function accounts(state,lump,through) {
    var result=M.calculate(state), rate=Number(state.rate)/100, last=Math.max(...result.payments.map(p=>p.year));
    if(lump===null || lump===undefined) lump=result.net;
    else { var error=M.validate(lump,'lump'); if(error) throw new RangeError(error); lump=Number(lump); }
    var balance=0, earned=0, rows=[];
    for(var year=0;year<=Math.max(last,through || 0);year++) {
      var interest=balance*rate, paid=0, later=0;
      for(var p of result.payments) {
        if(p.year===year) paid+=p.amount;
        else if(p.year>year) later+=p.amount/Math.pow(1+rate,p.year-year);
      }
      balance+=interest+paid;
      if(year<=last) earned+=interest;
      rows.push({year:year,interest:interest,paid:paid,balance:balance,later:later,lump:lump*Math.pow(1+rate,year)});
    }
    return {net:result.net,nominal:result.nominal,interest:earned,lump:lump,last:last,rows:rows};
  }
  function csv(state) {
    var result=M.calculate(state);
    var rows=[['Payment','Amount ($)','Year','Annual rate (%)','Discount factor','Present value ($)']];
    result.payments.forEach((p,i)=>rows.push([i+1,p.amount,p.year,Number(state.rate),p.factor,p.pv]));
    rows.push(['Discounted receipts','','','','',result.receipts]);
    rows.push(['Discounted outflows (positive magnitude)','','','','',result.outflows]);
    rows.push(['Net present value','','','','',result.net]);
    return rows.map(row=>row.join(',')).join('\r\n')+'\r\n';
  }
  return {copy:copy,sensitivity:sensitivity,compare:compare,accounts:accounts,csv:csv};
});
