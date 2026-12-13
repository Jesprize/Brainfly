import {treasury,transfer} from './finance.mjs';
// A builder combines amenities according to its own experiences and budget.
const parcels=Array.from({length:12},(_,i)=>({x:-8+(i%6)*5,z:16+Math.floor(i/6)*3}));
export function propose(f,world){
 if(f.wallet<5||!(f.jobsDone||f.memory.some(m=>m.kind==="craft"))||world.materials<2)return null;
 const garden=f.memory.some(m=>m.kind==='food'||m.kind==='competition');
 const seat=f.memory.some(m=>m.kind==='shelter')||f.energy<.65;
 if(!garden&&!seat)return null;
 const site=parcels.filter(p=>!world.projects.some(q=>q.x===p.x&&q.z===p.z))
   .sort((a,b)=>Math.hypot(f.x-a.x,f.z-a.z)-Math.hypot(f.x-b.x,f.z-b.z))[0];
 if(!site)return null;
 return {...site,garden,seat:seat&&(!garden||f.wallet>=8),cost:garden&&seat&&f.wallet>=8?8:5};
}
export function construct(f,world){
 const plan=f.goal;
 if(!parcels.some(p=>p.x===plan.x&&p.z===plan.z)||world.materials<2)return false;
 if(!plan.cost||f.wallet<plan.cost||world.projects.some(p=>p.x===plan.x&&p.z===plan.z))return false;
 const council=world.council;
 if(!council)return false;
 const deeds=council.deeds??=[];
 if(deeds.some(d=>d.x===plan.x&&d.z===plan.z))return false;
 if(!transfer(world,f,treasury(world),plan.cost,'Building materials'))return false;
 deeds.push({x:plan.x,z:plan.z,owner:f.id,approved:world.ticks});
 world.materials-=2;
 (world.events??=[]).push({tick:world.ticks,type:"Construction",detail:plan.garden?"Fruit garden opened":"Public bench completed"});
 world.projects.push({...plan,stock:0,built:world.ticks,builder:f.id});
 return true;
}
