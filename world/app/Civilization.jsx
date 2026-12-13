'use client';
import {useState} from 'react';
export default function Civilization({data,close}){
 const [at,set]=useState(null);
 const history=data.samples;
 const record=at===null?data.now:history.find(s=>s.tick===at)??data.now;
 const ceiling=Math.max(1,...history.map(s=>s.population));
 return <aside className="inspector"><button className="dismiss" onClick={close} aria-label="Close civilization">×</button><h2>Civilization</h2>
 <label>Census <select value={record===data.now?'live':record.tick} onChange={e=>set(e.target.value==='live'?null:Number(e.target.value))}><option value="live">Live</option>{history.map(s=><option key={s.tick} value={s.tick}>Tick {s.tick}</option>)}</select></label>
 <dl>{Object.entries({Population:record.population,Births:record.births,Deaths:record.deaths,Settlements:record.regions??0,Migrants:record.migrants??0,'Water reserve':(record.water??0).toFixed(1),'At work':record.working,'Median purse':record.median,'Resident wealth':record.wealth,'Treasury coins':record.treasury,'Resting places':record.capacity,'Meals available':Math.floor(record.food),'Meals sold':record.sales,'Delivered Wh':record.energyWh.toFixed(2)}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
 <h3>Population history</h3><svg viewBox="0 0 240 62" aria-label="Recorded census population"><polyline fill="none" stroke="#487562" strokeWidth="2" points={history.map((s,i)=>[2+i*236/Math.max(1,history.length-1),60-s.population*55/ceiling].join(',')).join(' ')}/></svg>
 <p>{Object.entries(record.generations).map(([g,n])=>'Generation '+g+' · '+n).join(' / ')}</p><h3>Recorded events</h3>{data.events.filter(e=>e.tick<=record.tick).map((e,i)=><p key={i}>Tick {e.tick} · {e.type} · {e.detail}</p>)}</aside>;
}
