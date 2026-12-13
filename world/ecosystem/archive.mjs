export function observe(w){
 const living=w.flies.filter(f=>f.health>0);
 const coins=living.map(f=>f.wallet??0).sort((a,b)=>a-b);
 const generations={};
 for(const f of living)generations[f.generation]=(generations[f.generation]??0)+1;
 return {tick:w.ticks,population:living.length,generations,births:w.births,deaths:w.deaths,
   working:living.filter(f=>f.movement==='Working'||f.action==='Manage café').length,
   water:w.water??60,soil:w.soil??.7,regions:w.regions?.length??0,migrants:living.filter(f=>f.region).length,materials:w.materials??24,median:coins[Math.floor(coins.length/2)]??0,wealth:coins.reduce((a,b)=>a+b,0),
   treasury:w.treasury?.wallet??12000,food:w.houses[0].stock,sales:w.cafe?.sales??0,
   capacity:w.council?.capacity??8,energyWh:w.hydro?.deliveredWh??0};
}
export function archive(db,w){
 db.exec('CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY,tick INTEGER,source TEXT,destination TEXT,amount INTEGER,purpose TEXT);CREATE INDEX IF NOT EXISTS ledger_source ON ledger(source,id);CREATE INDEX IF NOT EXISTS ledger_dest ON ledger(destination,id);CREATE TABLE IF NOT EXISTS chronicle(id INTEGER PRIMARY KEY,tick INTEGER,type TEXT,detail TEXT);CREATE TABLE IF NOT EXISTS census(tick INTEGER PRIMARY KEY,body TEXT)');
 const entry=db.prepare('INSERT INTO ledger(tick,source,destination,amount,purpose) VALUES(?,?,?,?,?)');
 const event=db.prepare('INSERT INTO chronicle(tick,type,detail) VALUES(?,?,?)');
 const snapshot=db.prepare('INSERT OR REPLACE INTO state VALUES(1,?)');
 const sample=db.prepare('INSERT INTO census VALUES(?,?)');
 let sampled=db.prepare('SELECT max(tick) AS t FROM census').get().t??-240;
 return function save(extra){
   const sampling=w.ticks-sampled>=240;
   db.exec('BEGIN IMMEDIATE');
   try{
     extra?.();
     for(const e of w.entries??[])entry.run(e.tick,e.source,e.destination,e.amount,e.purpose);
     for(const e of w.events??[])event.run(e.tick,e.type,e.detail);
     if(sampling)sample.run(w.ticks,JSON.stringify(observe(w)));
     snapshot.run(JSON.stringify({...w,entries:[],events:[]}));
     db.exec('COMMIT');
   }catch(error){db.exec('ROLLBACK');throw error}
   w.entries=[];w.events=[];if(sampling)sampled=w.ticks;
 };
}
