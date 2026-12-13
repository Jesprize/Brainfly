import {recordStandout} from './standouts.mjs';
import {recordDiary} from './diary.mjs';
import {settlementGoal,relocate} from './regions.mjs';
import {develop} from './development.mjs';
import {treasury,transfer} from './finance.mjs';
import {openCafe,runCafe,mealPrice} from './cafe.mjs';
import {navigate} from './navigation.mjs';
import {randomUUID} from 'node:crypto';
import {anatomy,neuralStep} from './neural.mjs';
import {propose,construct} from './projects.mjs';
import {counterVisit} from './visits.mjs';
import {sites,hall,hallEntrance,hospital,showroom,boulevard,carPrice} from './sites.mjs';
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const random=(a,b)=>a+Math.random()*(b-a);
const actions=['Forage','Rest','Explore','Socialize','Avoid','Share','Work','Clinic','Buy car','Request land','Manage café','Build','Drink','Migrate','Trade'];
const foods=[0];
export function createFly(name,parent,mate,variation=.07){
  const gene=key=>parent?clamp(((parent.traits[key]??.5)+(mate.traits[key]??.5))/2+random(-variation,variation)):Math.random();
  return {id:randomUUID(),name,x:parent?.x??random(-3,3),z:parent?.z??1.1,y:.22,yaw:0,
    traits:{curiosity:gene('curiosity'),sociability:gene('sociability'),caution:gene('caution'),ambition:gene('ambition')},
    stage:parent?"egg":"adult",yolk:parent ? .32 : 0,age:0,health:1,hunger:.3,energy:.8,generation:parent?Math.max(parent.generation,mate.generation)+1:1,
    parents:parent?[parent.id,mate.id]:[],lastBirth:-300,lastDecision:-10,action:'Explore',goal:null,
    memory:[],recognition:{},values:{},context:'initial',learned:actions.map(()=>0),neurons:anatomy.cells.map(()=>0),movement:'Walking'};
}
export function createWorld(){
  return {started:Date.now(),ticks:0,births:0,deaths:0,streetWh:0,
    houses:sites.map(()=>({wh:0,litres:0,stock:10})),flies:Array.from({length:6},(_,i)=>createFly('Founder '+(i+1)))};
}
function memory(f,kind,text){
 const prior=f.memory.findLast(m=>m.text===text);
 if(prior&&f.age-prior.age<15)return;
 recordDiary(f,kind,text);
 f.memory.push({age:f.age,kind,text,x:f.x,z:f.z});if(f.memory.length>50)f.memory.shift();
}
function reinforce(f,reward){
 const history=f.rewards??=[];if(!history.length||history.at(-1).action!==f.action||f.age-history.at(-1).age>5){history.push({age:f.age,action:f.action,reward});if(history.length>24)history.shift()}
 f.reward=clamp((f.reward??0)+Math.max(0,reward)*(1-(f.reward??0)));
 const i=actions.indexOf(f.action);
 const q=f.values[f.context]??=actions.map(()=>0);
 while(q.length<actions.length)q.push(0);
 q[i]=clamp(q[i]+(f.learningRate??.12)*(reward+.5*Math.max(...q)-q[i]),-.55,.55);
 f.learned[i]=q[i];
}
function destination(index){const [x,z]=sites[index];return {x,z,site:index};}
function choose(f,near,world,night,sleepEnabled=true){
 const other=near[0], food=foods.map(i=>destination(i)).sort((a,b)=>{
   const utility=g=>world.houses[g.site].stock/(4+dist(f,g))+(f.memory.some(m=>m.text==='Fed at '+sites[g.site][2])?.12:0);
   return utility(b)-utility(a);
 })[0];
 const familiar=other?(f.recognition[other.id]??0)+(f.trust?.[other.id]??0):0;
 const senses=[f.hunger,1-f.energy,f.traits.curiosity,f.traits.sociability*(other?1:.3),clamp(near.length/4)*f.traits.caution,other?other.hunger*(1-f.hunger):0];
 senses.push(f.wallet<mealPrice?1+f.hunger*2:.15);
 const pip=f.id===world.cafe.manager;
 const crowded=world.council&&world.flies.filter(n=>n.health>0).length>world.council.capacity;
 senses.push((1-f.health)*4,f.wantsCar&&!f.car&&f.wallet>=carPrice?3:0,crowded&&!world.council.request?1.7:0,pip&&!world.cafe.closed?1.6:0);
 const plan=propose(f,world);
 senses.push(plan?f.traits.curiosity+.35*Math.min(2,f.wallet/10)+.3*f.energy:0);
 senses.push((f.thirst??0)**2*3);
 const region=settlementGoal(world,f),home=world.regions?.find(r=>r.name===f.region);
 senses.push(region?(crowded?1.8:0)+(world.houses[0].stock<2?.8:0)+f.traits.curiosity*.3:0);
 senses.push(home&&(f.cargo||home.stock>=1)&&world.cafe.ingredients<14?1.3+(f.traits.ambition??.5):0);
 if(f.wantsCar&&!f.car&&f.wallet<carPrice)senses[6]+=1.35;
 f.context=[Math.floor(f.hunger*3),Math.floor(f.energy*3),near.length>0,night,f.wallet<mealPrice].join('/');
 f.learned=[...(f.values[f.context]??actions.map(()=>0))];
 const scores=senses.map((input,i)=>input+(f.learned[i]??0)+.4*f.neurons[i]+random(-.09,.09));
 scores[0]+=f.hunger*f.hunger*2; scores[1]+=(1-f.energy)**2*2+(sleepEnabled&&night?(1.35-.85*f.traits.curiosity):0);
 if(f.wallet<mealPrice&&f.knowsPrice||!world.cafe.staffed||world.cafe.closed)scores[0]=-Infinity;
 if(f.health>.85)scores[7]=-Infinity;
 if(!senses[8])scores[8]=-Infinity;
 if(!senses[9])scores[9]=-Infinity;
 if((f.thirst??0)<.25||world.water<.01)scores[12]=-Infinity;
 if(!region||!senses[13])scores[13]=-Infinity;
 if(!senses[14])scores[14]=-Infinity;
 if(!plan)scores[11]=-Infinity;
 if(!senses[10])scores[10]=-Infinity;
 if(pip&&f.hunger>.65&&world.houses[0].stock>=1)scores[10]+=2;
 if(pip&&world.cafe.closed)scores[6]+=2;
 scores[6]+=.35*(f.traits.ambition??.5);scores[4]+=(f.fear??0)*f.traits.caution;
 scores[3]+=.12*Math.tanh(familiar);
 if(!other){scores[3]=-Infinity;scores[4]=-Infinity;scores[5]=-Infinity}
 if(f.age-f.lastDecision<7&&f.goal)scores[actions.indexOf(f.action)]+=.18;
 const choices=actions.map((action,i)=>({action,score:scores[i]})).filter(c=>Number.isFinite(c.score)).sort((a,b)=>b.score-a.score);
 const action=choices[0].action;
 const reasons=[`Hunger is ${Math.round(f.hunger*100)}%.`,`Energy is ${Math.round(f.energy*100)}%.`,`Curiosity is ${Math.round(f.traits.curiosity*100)}%.`,`${near.length} flies are nearby.`,`${near.length} flies are nearby.`,'A nearby fly could use food.',`I have ${f.wallet} coins.`,`Health is ${Math.round(f.health*100)}%.`,'I have saved the purchase price.','The town needs more sleeping places.','The café can open.',`I have ${f.wallet} coins for materials.`,`Thirst is ${Math.round(f.thirst*100)}%.`,crowded?"Housing is crowded.":"Searching for another food source.","The café needs fruit."];
 f.thought={inputs:{hunger:f.hunger,thirst:f.thirst,energy:f.energy,nearby:near.length,night},learned:f.learned[actions.indexOf(action)]??0,action,reason:reasons[actions.indexOf(action)],choices:choices.slice(0,3),tick:world.ticks};

 const decisions=f.decisions??=[];
 if(decisions.at(-1)?.action!==action){decisions.push({...f.thought,age:f.age});if(decisions.length>12)decisions.shift()}
 if(f.action===action&&f.goal&&dist(f,f.goal)>.45&&action==='Explore'){f.lastDecision=f.age;return;}
 f.lastDecision=f.age;f.action=action;
 if(action==='Migrate')f.goal=region;
 else if(action==='Trade')f.goal=f.cargo?destination(0):{x:home.x,z:home.z};
 else if(action==='Drink')f.goal={x:-10,z:4};
 else if(action==='Build')f.goal=plan;
 else if(action==='Clinic')f.goal=destination(hospital);
 else if(action==='Buy car')f.goal=destination(showroom);
 else if(action==='Request land')f.goal={...destination(hall),...hallEntrance};
 else if(action==='Manage café')f.goal={...destination(0),x:sites[0][0]+.5,z:sites[0][1]-.5};
 else if(action==='Work'){
   const site=world.cafe.ingredients<12&&world.harvest>=1?1:2;
   f.goal=destination(site);
 }else if(action==='Forage')f.goal=food;
 else if(action==='Rest'){
   const beds=[...world.projects.filter(p=>p.seat).map(p=>({...p,plot:true})),destination(3),destination(8),...(world.council?.plots??[]).map(p=>({x:p.x,z:p.z,plot:true}))];
   if(home)beds.unshift({...home,plot:true});
   if(pip&&world.cafe.home)beds.unshift({...world.cafe.home,plot:true});
   f.goal=pip&&world.cafe.home?beds[0]:beds.sort((a,b)=>dist(f,a)-dist(f,b))[0];
 }
 else if(action==='Explore'){
   const options=Array.from({length:3},()=>({x:random(-26,22),z:random(-20,17)}));
   const risk=g=>f.memory.filter(m=>m.kind==='danger'&&dist(g,m)<4).length;
   f.goal=options.sort((a,b)=>risk(a)-risk(b))[0];
 }
 else if(action==='Avoid')f.goal={x:clamp(f.x+2*(f.x-other.x),-30,14),z:clamp(f.z+2*(f.z-other.z),-23,10)};
 else f.goal={x:other.x,z:other.z};
}
function move(f,dt){
 const road=boulevard;
 if(f.car&&Math.abs(f.goal.x-f.x)>3&&Math.abs(f.goal.z-road.z)<7&&Math.abs(f.z-road.z)<7&&f.x>=road.west&&f.x<=road.east){
   const goal=f.goal;f.goal={x:Math.max(road.west,Math.min(road.east,goal.x)),z:road.z};
   const driving=Math.abs(f.z-road.z)<.1;
   if(!driving)f.goal.x=f.x;
   navigate(f,dt*(driving?3:1));f.goal=goal;
   if(driving){f.movement='Driving';f.y=.3;return}
 }else navigate(f,dt);
 const river=Math.abs(f.x-(-17+1.85*Math.sin(f.z*.21)))<1.9&&Math.min(Math.abs(f.z-2),Math.abs(f.z+14))>1;
 const pond=((f.x+10)/3.2)**2+((f.z-6)/2.3)**2<1;
 f.movement=river||pond?'Flying':'Walking';
 const altitude=river||pond?1.1:.22;
 f.y+=(altitude-f.y)*(1-Math.exp(-dt*6));
 if(f.movement==='Flying')memory(f,'danger','Crossed open water');
}
export function advance(world,dt,night,climate={}){
 world.ticks++;world.projects??=[];world.materials??=24;world.harvest=Math.min(48,(world.harvest??24)+dt*.035*(world.soil??.7));
 world.water=Math.min(80,(world.water??60)+dt*(.003+(climate.rain??0)*.002));
 world.soil=Math.max(.1,Math.min(1,(world.soil??.7)+dt*((climate.rain??0)*.0002-.000008)));

 for(const p of world.projects)if(p.garden)p.stock=Math.min(2,p.stock+.002*dt*world.soil);
 for(const region of world.regions??[]){
   region.stock=Math.min(8,region.stock+dt*.008*world.soil);
   if(world.ticks%240===0)region.members=region.members.filter(id=>world.flies.some(f=>f.id===id&&f.health>0));
 }
 const cafe=openCafe(world);
 if(!cafe.manager){const pip=createFly('Pip');pip.x=sites[0][0]+.5;pip.z=sites[0][1]-.5;transfer(world,treasury(world),pip,4,'Opening allowance');world.flies.push(pip);cafe.manager=pip.id}
 let manager=world.flies.find(f=>f.id===cafe.manager);
 if(manager?.health===0&&world.ticks%40===0){
   const candidates=world.flies.filter(f=>f.health>0&&!f.privateOwner&&(f.stage??'adult')==='adult'&&f.jobsDone>0);
   const successor=candidates.sort((a,b)=>(b.jobsDone-a.jobsDone)||b.traits.sociability-a.traits.sociability)[0];
   if(successor){cafe.manager=successor.id;cafe.name=successor.name;manager=successor;
     (world.events??=[]).push({tick:world.ticks,type:'Business succession',detail:'Café reopened under a new manager'});}
 }

 cafe.staffed=manager?.health>0&&dist(manager,destination(0))<1.2;
 world.environmentNight=night;runCafe(world,dt);
 if(cafe.order&&!world.flies.some(n=>n.id===cafe.order.owner&&n.health>0&&dist(n,destination(0))<.6))delete cafe.order;
 if(cafe.wallet>=90&&!cafe.home){transfer(world,cafe,treasury(world),80,'Home construction');cafe.home={x:20,z:15};}



 const grid=new Map(),key=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4);
 const initialCount=world.flies.length;
 const living=world.flies.filter(f=>f.health>0);
 for(const f of living){const k=key(f.x,f.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(f)}
 for(const f of living){
   if(develop(f,world,dt))continue;
   f.learningRate=world.learning??.12;f.wallet??=0;f.workProgress??=0;
   f.thirst=clamp((f.thirst??.15)+dt*(.0008+Math.max(0,(climate.temperature??20)-20)*.000025));
   if(f.age%30<dt)f.memory=f.memory.filter(m=>f.age-m.age<(m.kind==='danger'?2400:1200));
   f.reward=(f.reward??0)*Math.exp(-dt/9);
     f.fear=clamp((f.fear??0)*Math.exp(-dt/16)+(f.movement==="Flying"?.02*dt:0));
   const nearCars=dist(f,destination(showroom))<5;
   if(nearCars&&!f.sawCars&&!f.car){f.wantsCar=true;reinforce(f,.38);memory(f,'desire','Saw a car at Amber Motors · save 600 coins')}
   f.sawCars=nearCars;
   const near=[];
   for(const dx of [-4,0,4])for(const dz of [-4,0,4])
     for(const n of grid.get(key(f.x+dx,f.z+dz))??[])if(n!==f&&dist(f,n)<3)near.push(n);
   near.sort((a,b)=>dist(f,a)-dist(f,b));
   const sheltered=sites.some(([x,z,,,,scale])=>Math.abs(x-f.x)<1.55*scale&&Math.abs(z-f.z)<1.4*scale);
   const exposure=near.reduce((risk,n)=>risk+(n.illness??0),0);
   const recovery=f.action==='Clinic'?.008:.0015;
   f.illness=clamp((f.illness??0)+dt*(exposure*.0008+Math.max(0,f.thirst-.85)*.002-recovery*(f.illness??0)));
   f.health=clamp(f.health-dt*f.illness*.001);
   const sun=sheltered?0:(climate.sun??(night?0:1));
   f.warmth=clamp((f.warmth??.55)+dt*.012*((climate.temperature??20)/40+.18*sun-(f.warmth??.55)));
   f.vitamins=clamp((f.vitamins??.65)+dt*(sun*.00035-.000045));
   f.age+=dt;f.hunger=clamp(f.hunger+.0008*dt);f.energy=clamp(f.energy-(f.movement==='Flying'?.0016:.0007)*dt);
   f.health=clamp(f.health-dt*(f.vitamins<.12||f.warmth<.18?.00015:0)+dt*(f.thirst>.97||f.hunger>.96||f.energy<.015?-.001:.0003)-Math.max(0,f.age-7200)*dt/1e7);
   if(f.health===0){
     world.deaths++;f.stage='dead';const heir=living.find(n=>n.health>0&&n.parents?.includes(f.id));
     transfer(world,f,heir??treasury(world),f.wallet,'Estate settlement');
     (world.events??=[]).push({tick:world.ticks,type:'Death',detail:'Generation '+f.generation});continue
   }
   f.neurons=neuralStep(f.neurons,[f.hunger,1-f.energy,night?.15:.8,clamp(near.length/3),f.health,f.traits.curiosity,f.wallet<mealPrice?1:0,Math.max(f.reward,f.id===cafe.manager?cafe.reward:0)],dt);
   if(cafe.order?.owner!==f.id&&(!f.goal||f.age-f.lastDecision>3))choose(f,near,world,night,climate.sleepEnabled!==false);
   move(f,dt);
   if(dist(f,f.goal)<.5){
     const site=f.goal.site,h=world.houses[site];
     if(f.action==='Migrate'){relocate(world,f);f.goal=null}
     else if(f.action==='Trade'){
       const region=world.regions.find(r=>r.name===f.region);
       if(!f.cargo&&region.stock>=1){region.stock--;f.cargo=1;f.goal=null}
       else if(f.cargo&&site===0&&cafe.ingredients<16&&transfer(world,cafe,f,1,'Regional fruit delivery')){cafe.ingredients++;f.cargo=0;f.goal=null}
     }else if(f.action==='Drink'){const sip=Math.min(world.water,.04*dt,f.thirst);world.water-=sip;f.thirst-=sip;f.movement='Drinking'}else if(f.action==='Build'){
       if(construct(f,world)){const text='Built '+(f.goal.garden?'a fruit garden':'a resting bench');memory(f,'craft',text);recordStandout(world,f,'craft',text);reinforce(f,.35)}
       f.goal=null;
     }else if(f.action==='Clinic'){f.health=clamp(f.health+dt*.025);f.movement='Receiving care';}
     else if(f.action==='Buy car'&&!f.car&&f.wallet>=carPrice){transfer(world,f,treasury(world),carPrice,'Vehicle purchase');f.car=true;(world.events??=[]).push({tick:world.ticks,type:"Vehicle sale",detail:"600 coins transferred"});reinforce(f,.85);memory(f,'purchase','Bought a car for 600 coins');f.goal=null}
     else if(f.action==='Request land'&&world.council&&living.length>world.council.capacity){world.council.request=f.id;memory(f,'land','Asked the mayor for space because shelters were full');recordStandout(world,f,'land','Reported a housing shortage to the mayor')}
     else if(f.action==='Manage café'){
       f.movement=cafe.activity;
       if(f.hunger>.6&&h.stock>=1){h.stock--;f.hunger-=.4}
       if(f.energy<.35)f.energy=clamp(f.energy+dt*.01);
       cafe.neurons=f.neurons;
     }else if(f.action==='Work'&&(site===1||site===2)){
       f.movement='Working';
       if(f.workSite!==site){f.workSite=site;f.workProgress=0}
       f.workProgress+=dt;
       if(f.workProgress>=4){
         f.workProgress=0;if(!transfer(world,treasury(world),f,3,'Public wage')){f.goal=null;continue}if(((f.jobsDone??0)+1)%(world.taxEvery??5)===0)transfer(world,f,treasury(world),1,'Wage tax');if(f.id===cafe.manager&&cafe.closed){transfer(world,f,cafe,2,'Owner contribution')}f.jobsDone=(f.jobsDone??0)+1;
         if(site===1){const fruit=Math.min(3,Math.floor(world.harvest),16-world.cafe.ingredients);world.harvest-=fruit;world.cafe.ingredients+=fruit;}
         else world.houses[2].mailSorted=(world.houses[2].mailSorted??0)+1;
         memory(f,'work',site===1?'Packed café fruit for 3 coins':'Sorted post for 3 coins');reinforce(f,.4);
         f.goal=null;
       }
     }else if(f.action==='Forage'&&h&&(f.hunger>.13||cafe.order?.owner===f.id)){
       f.movement=counterVisit(world,f,dt);f.knowsPrice=true;
       if(f.leaveCafe){delete f.leaveCafe;if(f.movement==='Ate lunch'){memory(f,'food','Fed at '+sites[site][2]);reinforce(f,.4)}
         f.action='Explore';f.goal={x:sites[0][0],z:sites[0][1]+2.5};f.lastDecision=f.age;}

     }else if(f.action==='Rest'&&(h||f.goal.plot)){if(h&&site===3&&f.age>=(f.rentUntil??0)&&f.wallet>1){transfer(world,f,treasury(world),1,'Bunkhouse rent');f.rentUntil=f.age+180}
       f.energy=clamp(f.energy+.018*dt);f.movement='Sleeping';memory(f,'shelter','Slept at '+(sites[site]?.[2]??'a granted plot'));reinforce(f,.2)}
     else if(f.action==='Explore'){memory(f,'place','Explored new ground');reinforce(f,.08);f.goal=null}
   }
   const crop=world.projects.find(p=>p.garden&&p.stock>=1&&dist(f,p)<1);
   if(crop&&f.hunger>.5){
     const grower=world.flies.find(n=>n.id===crop.builder&&n.health>0);
     const price=world.houses[0].stock<3?3:world.harvest>24?1:2;
     if(!grower||grower===f||transfer(world,f,grower,price,'Garden fruit')){
       crop.stock--;f.hunger-=.2;memory(f,"food","Picked ripe garden fruit");
     }}
   const other=near[0];
   if(other&&dist(f,other)<1){
     if(other.health<=0||(other.stage&&other.stage!=='adult'))continue;
     if(f.action==='Share'&&other.hunger>f.hunger+.18){
       const amount=Math.min(.02*dt,(other.hunger-f.hunger)/2);other.hunger-=amount;f.hunger+=amount;other.trust??={};other.trust[f.id]=clamp((other.trust[f.id]??0)+amount*3,-1,1);memory(other,'help','Received food from '+f.name);
       reinforce(f,.25);memory(f,'cooperation','Shared a meal with '+other.name);
     }
     if(f.action==='Avoid'&&other.hunger>.7){f.trust??={};f.trust[other.id]=clamp((f.trust[other.id]??0)-dt*.01,-1,1)}
     if(f.action==='Socialize'){
       f.recognition[other.id]=Math.min(10,(f.recognition[other.id]??0)+dt*.1);memory(f,'encounter','Met '+other.name);
       const discovery=other.memory.findLast(m=>m.kind==='food'||m.kind==='danger');
       if(discovery&&!f.memory.some(m=>m.text===discovery.text)){f.memory.push({...discovery,age:f.age,learnedFrom:other.name});if(f.memory.length>50)f.memory.shift()}reinforce(f,.12);
       if(f.age>180&&other.age>180&&f.age-f.lastBirth>240&&other.age-other.lastBirth>240&&f.energy>.55&&other.energy>.55&&f.hunger<.6&&other.hunger<.6&&living.length+world.flies.length-initialCount<Math.min(world.limit??96,(world.council?.capacity??8)+2)&&world.houses[0].stock>=1&&Math.random()<.012*dt){
         const child=createFly('Hatchling '+(++world.births),f,other,world.mutation??.07);world.flies.push(child);world.houses[0].stock--;
         (world.events??=[]).push({tick:world.ticks,type:"Egg laid",detail:"Generation "+child.generation});
         reinforce(f,.65);reinforce(other,.65);f.lastBirth=f.age;other.lastBirth=other.age;f.energy-=.16;other.energy-=.16;memory(f,'family','Offspring '+child.name);
       }
     }
   }
 }
}
