'use strict';
const assert=require('node:assert/strict');
const M=require('../js/model.js'), L=require('../js/lab.js');
let checks=0;
function ok(condition,message) { assert.ok(condition,message); checks++; }
const state=M.initial(), copy=L.copy(state);
copy.payments[0].amount=0;
ok(state.payments[0].amount===-2000,'Snapshots do not alias payments');
const before=JSON.stringify(state), points=L.sensitivity(state);
ok(points.length===51,'Samples cover 0–25% every 0.5 percentage point');
ok(points[0].net===1000,'Zero-rate net equals face sum');
ok(Math.abs(points[20].net-486.85199098422)<1e-9,'Ten-percent sensitivity acceptance');
ok(points.at(-1).net===-48,'Twenty-five-percent acceptance');
ok(JSON.stringify(state)===before,'Sensitivity does not mutate state');
const outflow={rate:10,payments:[{id:'p1',amount:-1000,year:5}]};
const outpoints=L.sensitivity(outflow);
ok(outpoints[0].net<outpoints.at(-1).net,'Higher rates can increase net PV with outflows');
const mixed={rate:10,payments:[{id:'p1',amount:-100,year:0},{id:'p2',amount:230,year:1},{id:'p3',amount:-132,year:2}]};
const mixedpoints=L.sensitivity(mixed);
ok(mixedpoints.some((p,i)=>i>0 && i<mixedpoints.length-1 && p.net>mixedpoints[i-1].net && p.net>mixedpoints[i+1].net),'Mixed-flow net can turn rather than stay monotonic');
const changed=L.copy(state);changed.rate=25;
const comparison=L.compare(state,changed);
ok(comparison.find(r=>r.key==='net').saved.toFixed(2)==='486.85','Original comparison retained');
ok(comparison.find(r=>r.key==='net').current===-48,'New comparison calculated');
ok(comparison.find(r=>r.key==='net').change.toFixed(2)==='-534.85','Current minus saved');
ok(comparison.find(r=>r.key==='nominal').change===0,'Rate-only change preserves face sum');
// Two accounts, worked by hand. Each payments balance is last year's balance × (1 + rate) + the year's payments.
const flows=(rate,...pairs)=>({rate,payments:pairs.map(([amount,year],i)=>({id:'p'+(i+1),amount,year}))});
const start=[[-2000,0],[1000,1],[1000,2],[1000,3]];
for(const [name,schedule,offer,worked] of [
  // −2,000 × 1.1 + 1,000 = −1,200; × 1.1 + 1,000 = −320; × 1.1 + 1,000 = 648. And 486.852 × 1.1³ = 648.
  // Still to come after year 1: 1,000/1.1 + 1,000/1.21 = 1,735.54.
  ['Starting example',flows(10,...start),null,{total:-352,interest:[0,-200,-120,-32],balance:[-2000,-1200,-320,648],later:[2486.85,1735.54,909.09,0],lump:[486.85,535.54,589.09,648]}],
  // −2,000 × 1.25 + 1,000 = −1,500; × 1.25 + 1,000 = −875; × 1.25 + 1,000 = −93.75. And −48 × 1.25³ = −93.75.
  ['Net PV below zero',flows(25,...start),null,{total:-1093.75,interest:[0,-500,-375,-218.75],balance:[-2000,-1500,-875,-93.75],later:[1952,1440,800,0],lump:[-48,-60,-75,-93.75]}],
  // 1,000/1.1⁵ = 620.92, which 10% a year turns back into 1,000 by year 5.
  ['One receipt',flows(10,[1000,5]),null,{total:0,interest:[0,0,0,0,0,0],balance:[0,0,0,0,0,1000],later:[620.92,683.01,751.31,826.45,909.09,0],lump:[620.92,683.01,751.31,826.45,909.09,1000]}],
  // Prompt 4: $1,000 held from year 2 to year 5 earns 100 + 110 + 121 = 331, worth 331/1.1⁵ = 205.52 today.
  ['Equal opposite payments',flows(10,[1000,2],[-1000,5]),null,{total:331,interest:[0,0,0,100,110,121],balance:[0,0,1000,1100,1210,331],later:[205.52,226.08,-751.31,-826.45,-909.09,0],lump:[205.52,226.08,248.69,273.55,300.91,331]}],
  // No interest, so only face amounts move the balance. Shared dates are added together.
  ['Zero rate and a shared date',flows(0,[1000,1],[500,3],[-200,3]),null,{total:0,interest:[0,0,0,0],balance:[0,1000,1000,1300],later:[1300,300,300,0],lump:[1300,1300,1300,1300]}],
  // −1,000; −1,000 × 1.1 − 1,000 = −2,100; × 1.1 − 1,000 = −3,310. Paying 2,486.85 today settles the same loan.
  ['Outflows only',flows(10,[-1000,1],[-1000,2],[-1000,3]),null,{total:-310,interest:[0,0,-100,-210],balance:[0,-1000,-2100,-3310],later:[-2486.85,-1735.54,-909.09,0],lump:[-2486.85,-2735.54,-3009.09,-3310]}],
  // 600 × 1.331 = 798.60, which is 150.60 ahead of 648. And 150.60/1.331 = 113.15 = 600 − 486.85.
  ['Offer above net PV',flows(10,...start),600,{total:-352,interest:[0,-200,-120,-32],balance:[-2000,-1200,-320,648],later:[2486.85,1735.54,909.09,0],lump:[600,660,726,798.6]}]
]) {
  const result=L.accounts(schedule,offer);
  ok(result.last===worked.balance.length-1 && result.rows.length===worked.balance.length,name+': rows stop at the last payment');
  ok(Math.abs(result.interest-worked.total)<0.005,name+': interest by the last payment is '+result.interest);
  for(const key of ['interest','balance','later','lump']) result.rows.forEach((row,year)=>
    ok(Math.abs(row[key]-worked[key][year])<0.005,name+': '+key+' in year '+year+' is '+row[key]));
}
const offered=L.accounts(flows(10,...start),600), end=offered.rows[3];
ok(((end.lump-end.balance)/1.331).toFixed(2)==='113.15' && (offered.lump-offered.net).toFixed(2)==='113.15','The later gap, discounted, is the offer minus net PV');
const compounded=L.accounts(flows(10,[1000,0]),null,30);
ok(compounded.rows.length===31 && compounded.last===0,'Rows can run past the last payment');
ok(compounded.rows[30].balance.toFixed(2)==='17449.40' && compounded.rows[30].lump.toFixed(2)==='17449.40','1,000 × 1.1³⁰ = 17,449.40 in both accounts');
// For any schedule: balance + still to come = net PV compounded, every year, so net PV ends level.
let seed=7;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(let trial=0;trial<200;trial++) {
  const schedule=flows(Math.floor(random()*251)/10,...Array.from({length:1+Math.floor(random()*12)},()=>[(Math.floor(random()*2000001)-1000000)/100,Math.floor(random()*31)]));
  const untouched=JSON.stringify(schedule), result=L.accounts(schedule,null,30), last=result.rows[result.last];
  const close=(a,b)=>Math.abs(a-b)<1e-6*Math.max(1,Math.abs(a),Math.abs(b));
  ok(result.rows.every(row=>close(row.balance+row.later,result.net*Math.pow(1+schedule.rate/100,row.year))),'Value is carried through every year');
  ok(result.rows.slice(result.last).every(row=>row.later===0 && close(row.balance,row.lump)),'Net PV stays level from the last payment');
  ok(close(M.calculate(schedule).nominal+result.interest,last.balance),'Face amounts plus interest make the final balance');
  ok(JSON.stringify(schedule)===untouched,'Accounts do not mutate state');
}
for(const lump of ['',NaN,Infinity,120000.01,0.001]) { assert.throws(()=>L.accounts(state,lump),RangeError); checks++; }
const csv=L.csv(state), rows=csv.trim().split('\r\n').map(r=>r.split(','));
ok(rows.length===8 && rows[0].length===6,'CSV shape and summary rows');
ok(Number(rows[1][1])===-2000 && Number(rows[1][2])===0,'CSV preserves sign and date');
ok(Number(rows.at(-1).at(-1))===M.calculate(state).net,'CSV retains full-precision total');
ok(Number(rows[2][4])===1/1.1,'CSV retains full-precision factor');
for(const bad of [{rate:26,payments:state.payments},{rate:10,payments:[]}]) {
  for(const fn of [L.copy,L.sensitivity,L.accounts,L.csv]) { assert.throws(()=>fn(bad),RangeError); checks++; }
}
console.log(checks+' experiment-tool checks, 0 failures');
