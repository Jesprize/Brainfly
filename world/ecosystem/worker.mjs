import {ownership} from './ownership.mjs';
import {archive,observe} from './archive.mjs';
import {parentPort} from 'node:worker_threads';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createWorld,createFly,advance} from './life.mjs';
import {delhi,weather} from './environment.mjs';
import {allocateLand} from './civic.mjs';
import {sites} from './sites.mjs';
import {hydroStep} from './hydro.mjs';
import {anatomy} from './neural.mjs';
const dir=process.env.BRAINFLY_DATA_DIR||'data';
mkdirSync(dir,{recursive:true});
const db=new DatabaseSync(join(dir,'ecosystem.sqlite'));
db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY, body TEXT); CREATE TABLE IF NOT EXISTS owners(token TEXT PRIMARY KEY, fly TEXT)');
const identity=ownership(db);
const row=db.prepare('SELECT body FROM state WHERE id=1').get();
const world=row?JSON.parse(row.body):createWorld();
while(world.houses.length<sites.length)world.houses.push({wh:0,litres:0,stock:0});
const claimed=new Set(db.prepare("SELECT fly FROM owners").all().map(row=>row.fly));
for(const f of world.flies)if(claimed.has(f.id))f.privateOwner=true;
allocateLand(world);
const save=archive(db,world);
world.limit=Math.max(1,Math.min(256,Number(process.env.BRAINFLY_POPULATION_LIMIT)||96));
const trends=db.prepare('SELECT body FROM census ORDER BY tick DESC LIMIT 60');
const timeline=db.prepare('SELECT tick,type,detail FROM chronicle ORDER BY id DESC LIMIT 30');
const payments=db.prepare('SELECT tick,amount,purpose,source FROM ledger WHERE source=? OR destination=? ORDER BY id DESC LIMIT 15');
let publicHistory={};
function refresh(){publicHistory={samples:trends.all().map(r=>JSON.parse(r.body)).reverse(),events:timeline.all()}}
refresh();
let env=delhi(),reading=null;
const sleepEnabled=process.env.BRAINFLY_SLEEP_ENABLED==='1';
async function refreshWeather(){try{reading=await weather()}catch(error){console.warn(error.message)}}
void refreshWeather();
setInterval(refreshWeather,900000);setInterval(()=>{env=delhi()},10000);
hydroStep(world,0,env.night,reading);
const motion=new Map();
function recordMotion(){
 const now=Date.now();
 for(const fly of world.flies){
   if(!fly.health){motion.delete(fly.id);continue}
   const samples=motion.get(fly.id)??[];
   samples.push({at:now,x:fly.x,y:fly.y,z:fly.z,yaw:fly.yaw,movement:fly.movement});
   if(samples.length>12)samples.shift();
   motion.set(fly.id,samples);
 }
}
const timer=setInterval(()=>{const fresh=reading&&Date.now()-reading.at<10800000;advance(world,.25,env.night,{sleepEnabled,sun:env.sunPower*(fresh&&reading.code>=3?.55:1),rain:fresh?reading.precipitation:0,temperature:fresh?reading.temperature:undefined});recordMotion();allocateLand(world);hydroStep(world,.25,env.night,reading)},250);
setInterval(()=>{save();refresh()},5000);
parentPort.on('message',({id,method,token,name,session,email,code})=>{
 try{
 if(method==='issue'||method==='verify'){
   const result=method==='issue'?identity.issue(email):identity.verify(email,code,token);
   parentPort.postMessage({id,result});return;
 }
 const account=session&&identity.resolve(session);
 if(account)token=account;
 else if(token&&db.prepare('SELECT 1 FROM accounts WHERE owner=?').get(token))token=null;
 if(method==='register'&&process.env.BRAINFLY_MAIL_KEY&&!account)throw Error('Verify email before registering');
 if(method==='close'){clearInterval(timer);save();db.close();parentPort.postMessage({id,result:true});return}
 const owner=token&&db.prepare('SELECT fly FROM owners WHERE token=?').get(token);
 let fly=owner&&world.flies.find(f=>f.id===owner.fly);
 if(method==='register'&&(!fly||!fly.health)){
   if(world.flies.filter(f=>f.health>0).length>=world.limit)throw Error('Town is at capacity');
   fly=createFly(name);fly.privateOwner=true;world.flies.push(fly);
   try{save(()=>{if(owner)db.prepare('INSERT OR IGNORE INTO memorial VALUES(?,?)').run(token,owner.fly);db.prepare('INSERT OR REPLACE INTO owners VALUES(?,?)').run(token,fly.id)})}
   catch(error){world.flies.pop();throw error}
 }
 const manager=world.flies.find(f=>f.id===world.cafe?.manager);
 const pip=manager&&{thought:manager.thought,name:manager.name,x:manager.x,y:manager.y,z:manager.z,yaw:manager.yaw,health:manager.health,hunger:manager.hunger,energy:manager.energy,action:manager.action,movement:manager.movement,age:manager.age,sampleTime:Date.now(),samples:motion.get(manager.id)};
 const memorial=token?db.prepare('SELECT fly FROM memorial WHERE owner=?').all(token).map(r=>world.flies.find(f=>f.id===r.fly)).filter(Boolean).map(f=>({name:f.name,generation:f.generation,age:f.age})):[];
 const regions=(world.regions??[]).map(({name,x,z,stock,members})=>({name,x,z,stock,population:members.length}));
 const result={regions,verified:!!account,authProvider:process.env.BRAINFLY_AUTH_PROVIDER??'none',emailEnabled:!!process.env.BRAINFLY_MAIL_KEY,memorial,civilization:{...publicHistory,now:observe(world)},pip,ownLiving:fly?.health>0?1:0,projects:(world.projects??[]).map(({builder,...plot})=>plot),powerReceipts:world.powerReceipts??0,started:world.started,tick:world.ticks,population:world.flies.filter(f=>f.health>0).length,
   cafe:world.cafe&&{...world.cafe,neurons:manager?.neurons??world.cafe.neurons,manager:undefined,order:world.cafe.order&&{stage:world.cafe.order.stage,elapsed:world.cafe.order.elapsed}},council:{...world.council,deeds:(world.council.deeds??[]).map(({owner,...d})=>d),request:undefined},births:world.births,deaths:world.deaths,houses:world.houses,streetWh:world.streetWh,hydro:world.hydro,environment:{...env,weather:reading},
   fly:fly?{relationships:Object.entries(fly.trust??{}).map(([id,trust])=>({name:world.flies.find(f=>f.id===id)?.name??'Former resident',trust})).sort((a,b)=>Math.abs(b.trust)-Math.abs(a.trust)).slice(0,12),decisions:fly.decisions??[],region:fly.region,illness:fly.illness??0,thirst:fly.thirst??.15,stage:fly.stage??'adult',rewards:fly.rewards??[],parents:world.flies.filter(f=>fly.parents.includes(f.id)).map(f=>f.name),payments:payments.all(fly.id,fly.id).map(p=>({tick:p.tick,purpose:p.purpose,amount:p.source===fly.id?-p.amount:p.amount})),thought:fly.thought,car:!!fly.car,wantsCar:fly.wantsCar,reward:fly.reward??0,wallet:fly.wallet??0,jobsDone:fly.jobsDone??0,samples:motion.get(fly.id),sampleTime:Date.now(),name:fly.name,x:fly.x,z:fly.z,y:fly.y,yaw:fly.yaw,movement:fly.movement,action:fly.action,age:fly.age,
   goal:fly.goal?.site!==undefined?sites[fly.goal.site][2]:null,warmth:fly.warmth??.55,vitamins:fly.vitamins??.65,health:fly.health,energy:fly.energy,hunger:fly.hunger,generation:fly.generation,traits:fly.traits,memory:fly.memory.slice(-8),
   neurons:fly.neurons,cellIds:anatomy.cells}:null};
 parentPort.postMessage({id,result});
 }catch(error){parentPort.postMessage({id,error:error.message})}
});
