import {treasury,transfer} from './finance.mjs';
import {anatomy,neuralStep} from './neural.mjs';
import {nextResidentialPlot} from './residential.mjs';
export function allocateLand(world){
 const council=world.council??={plots:[],capacity:8};
 const population=world.flies.filter(f=>f.health>0).length;
 const pressure=Math.min(1,population/council.capacity);
 const shortage=Number(population>council.capacity);
 const load=Math.min(1,(world.hydro?.load??0)/Math.max(1,world.hydro?.watts??1));
 const senses=[shortage,pressure,load];
 council.neurons=neuralStep(council.neurons??Array(anatomy.cells.length).fill(.35),senses,.25);
 const scores=senses.map((_,channel)=>{
   const cells=council.neurons.filter((v,i)=>i%3===channel);
   return cells.reduce((a,b)=>a+b,0)/cells.length;
 });
 council.activity=scores[2]>scores[1]?'Reviewing the town’s power demand':'Counting occupied resting places';
 const plot=council.request&&shortage&&scores[0]>.45&&council.plots.length<22&&nextResidentialPlot(council.plots);
 if(plot){
   const works=world.publicWorks??={id:'public-works',wallet:0};
   if(!transfer(world,treasury(world),works,4,'Housing infrastructure'))return council;
   council.activity='Authorising a residential plot';
   council.plots.push({...plot,granted:Date.now(),population});
   (world.events??=[]).push({tick:world.ticks??0,type:"Land grant",detail:"Four new resting places"});council.capacity+=4;delete council.request;
 }
 if(!shortage)delete council.request;
 return council;
}
