// Offline administrative runner. Each process owns its seeded RNG and in-memory world.
import {parseArgs} from 'node:util';
import {createWorld,createFly,advance} from '../ecosystem/life.mjs';
import {hydroStep} from '../ecosystem/hydro.mjs';
import {allocateLand} from '../ecosystem/civic.mjs';
import {observe} from '../ecosystem/archive.mjs';
import {treasury} from '../ecosystem/finance.mjs';
const options=Object.fromEntries(['seed','ticks','population','reserve','rain','temperature','mutation','learning','taxEvery'].map(k=>[k,{type:'string'}]));
const {values}=parseArgs({options});
function option(key,defaultValue,min,max){
 const v=Number(values[key]??defaultValue);
 if(!Number.isSafeInteger(v)||v<min||v>max)throw Error('Invalid '+key);
 return v;
}
const seed=option('seed',1,0,0xffffffff),ticks=option('ticks',2400,1,1000000);
let state=seed;
Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const w=createWorld(),population=option('population',6,1,95);
w.flies=Array.from({length:population},(_,i)=>createFly('Founder '+(i+1)));
const reserve=option('reserve',12000,0,10000000);treasury(w).wallet=reserve;
w.mutation=option('mutation',7,0,50)/100;w.learning=option('learning',12,0,100)/100;w.taxEvery=option('taxEvery',5,1,100);
const climate={rain:option('rain',0,0,100),temperature:option('temperature',20,-30,55)};
for(let i=0;i<ticks;i++){
 const night=Math.floor(i/2400)%2===1;
 advance(w,.25,night,climate);allocateLand(w);hydroStep(w,.25,night);
 const total=w.flies.reduce((sum,f)=>sum+(f.wallet??0),0)+w.cafe.wallet+w.treasury.wallet+(w.publicWorks?.wallet??0);
 if(total!==reserve||w.houses.some(h=>h.stock<0)||w.cafe.ingredients<0)throw Error('Invariant failed at tick '+w.ticks);
 w.entries=[];w.events=[];
}
console.log(JSON.stringify({seed,climate,result:observe(w)}));
