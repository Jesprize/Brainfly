'use client';
import NeuronGraph from './NeuronGraph';
import {useState} from 'react';
export default function Inspector({house,fly,dam,world,close}){
 const [search,filter]=useState('');
 if(!world||(!house&&!fly&&!dam))return null;
 const data=world.houses[house?.index];
 return <aside className="inspector"><button className="dismiss" onClick={close} aria-label="Close inspector">×</button>
 {dam?<><small>TOWN UTILITIES</small><h2>River dam</h2><p>Run-of-river hydroelectric plant</p><dl>
 <dt>Water flow</dt><dd>{(world.hydro.flow*1000).toFixed(1)} L/s</dd><dt>Hydraulic head</dt><dd>{world.hydro.head} m</dd>
 <dt>Generating</dt><dd>{world.hydro.watts.toFixed(1)} W</dd><dt>Lighting demand</dt><dd>{world.hydro.load} W</dd>
 <dt>Generated</dt><dd>{world.hydro.generatedWh.toFixed(3)} Wh</dd><dt>Used by town lights</dt><dd>{world.hydro.suppliedWh.toFixed(3)} Wh</dd>
 <dt>Surplus exported</dt><dd>{world.hydro.exportWh.toFixed(3)} Wh</dd><dt>Wind</dt><dd>{world.hydro.wind.toFixed(1)} m/s · {world.hydro.direction}°</dd></dl>
 <p>{world.hydro.windSource}. Water flow and generation are simulated.</p></>:house?<><small>BUILDING</small><h2>{house.lot[2]}</h2><p>{house.lot[4]}</p>{house.lot[4]==='utility'&&<><h3>Town distribution</h3><p>River dam supply with grid imports when demand exceeds generation.</p><dl><dt>Current demand</dt><dd>{world.hydro.load.toFixed(1)} W</dd><dt>Delivered since office opened</dt><dd>{(world.hydro.deliveredWh??0).toFixed(3)} Wh</dd><dt>Café payments received</dt><dd>{world.powerReceipts} coins</dd></dl></>}{house.index===0&&world.cafe&&<><h3>{world.cafe.name} · Café manager</h3><p>{world.cafe.activity}</p><dl>
 <dt>Business</dt><dd>Level {world.cafe.level??1} · {world.cafe.closed?"Utilities suspended":world.cafe.staffed?"Open":"Off shift"}</dd><dt>Utilities paid</dt><dd>{world.cafe.paid??0} coins</dd><dt>Water / power accrued</dt><dd>{(world.cafe.waterBill??0).toFixed(2)} / {(world.cafe.powerBill??0).toFixed(2)} coins</dd><dt>Manager</dt><dd>{world.pip?.action} · {Math.round((world.pip?.health??0)*100)}% health</dd>
 <dt>Fruit bowls available</dt><dd>{Math.floor(data.stock)} · 2 coins each</dd>
 <dt>Manager’s till</dt><dd>{world.cafe.wallet} coins · {world.cafe.sales} sales</dd>
 <dt>Kitchen skill</dt><dd>{Math.round(world.cafe.skill*100)}%</dd>
 <dt>Fruit in pantry</dt><dd>{world.cafe.ingredients}</dd>
 <dt>Modeled dopamine reward</dt><dd>{(world.cafe.reward*100).toFixed(1)}%</dd></dl>
 <details><summary>Manager’s neural activity</summary><p>Sales raise the reward signal. Stock, fatigue and learned service value influence when Pip prepares more bowls.</p><NeuronGraph fly={world.cafe}/></details></>}{house.lot[4]==='town hall'&&<><h3>Mayor’s office</h3><p>{world.council.activity}</p><p>Skills · Housing surveys, land allocation and power monitoring</p>{world.council.neurons&&<details><summary>Explore the mayor’s neural activity</summary><p>Simulated activity on a FlyWire subnetwork. Town management uses experimental readouts.</p><NeuronGraph fly={world.council}/></details>}<h3>Land register</h3><p>{world.population} residents · space for {world.council.capacity}. Each new plot provides four resting places.</p>{world.council.plots.map((p,i)=><p key={i}>Plot {i+1} granted when population reached {p.population}.</p>)}</>}
 <dl><dt>Builder</dt><dd>Original town</dd><dt>Established in this world</dt><dd>{new Date(world.started).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</dd>
 <dt>Electricity supplier</dt><dd>Electricity Office</dd><dt>Lighting load</dt><dd>{world.environment.night&&(house.index!==0||!world.cafe?.closed)?12:0} W</dd><dt>Electricity used</dt><dd>{data.wh.toFixed(3)} Wh</dd><dt>Water used</dt><dd>{data.litres.toFixed(3)} L</dd>
 <dt>Town street lighting</dt><dd>{world.environment.night?32:0} W · {world.streetWh.toFixed(3)} Wh</dd></dl></>:
 <><small>YOUR REGISTERED FLY</small><h2>{fly.name}</h2><p>{fly.health>0?fly.movement+' · '+fly.action:'Life completed'} · Generation {fly.generation}</p>
 <p>{fly.wallet??0} coins · {fly.jobsDone??0} paid jobs completed · {fly.car?"Car owner":fly.wantsCar?"Saving for a car":"On foot"} · reward {Math.round((fly.reward??0)*100)}%</p><dl>{['health','energy','hunger','thirst','warmth','vitamins'].map(key=><div key={key}><dt>{key}</dt><dd>{Math.round(fly[key]*100)}%</dd></div>)}</dl>
 <p>{fly.movement==='Sleeping'?'Asleep and recovering energy.':fly.movement==='Flying'?'Flying across open water.':({Forage:'Looking for food',Rest:'Heading to a resting place',Explore:'Exploring the neighborhood',Avoid:'Moving away from a crowd',Share:'Approaching a hungry neighbor',Socialize:'Looking for company'}[fly.action]??fly.action)+(fly.goal?' at '+fly.goal:'')+'.'}</p>
 <p>Warmth and vitamin reserve are simulated needs. Daylight exposure contributes to both.</p><h3>Neural activity</h3><NeuronGraph fly={fly}/><p>FlyWire v783 · AVLP_R · {fly.neurons.length} simulated rate units · tick {world.tick}</p>
 <input aria-label="Filter neurons by root ID" placeholder="Filter by root ID" value={search} onChange={e=>filter(e.target.value)}/>
 <section className="rates">{fly.cellIds.map((id,i)=>id.includes(search)&&<div key={id}><code>{id}</code><meter min="0" max="1" value={fly.neurons[i]}/><span>{fly.neurons[i].toFixed(2)}</span></div>)}</section>
 <details><summary>Decision history</summary>{fly.decisions?.slice().reverse().map(d=><p key={d.tick}>Tick {d.tick} · {d.action} · {d.reason} Learned value {(d.learned??0).toFixed(2)}.</p>)}</details><details><summary>Relationships</summary>{fly.relationships?.map((r,i)=><p key={i}>{r.name} · trust {r.trust.toFixed(2)}</p>)}</details><h3>Life record</h3><p>{fly.stage} · {fly.parents?.length?'Parents: '+fly.parents.join(', '):'Founder or registered resident'}</p><details><summary>Financial history</summary>{fly.payments?.map((p,i)=><p key={i}>Tick {p.tick} · {p.purpose} · {p.amount} coins</p>)}</details><details><summary>Reinforcement history</summary>{fly.rewards?.map((r,i)=><p key={i}>{Math.round(r.age)}s · {r.action} · {r.reward.toFixed(2)}</p>)}</details>{world.memorial?.length>0&&<details><summary>Memorial</summary>{world.memorial.map((f,i)=><p key={i}>{f.name} · Generation {f.generation} · {Math.floor(f.age)} seconds lived</p>)}</details>}<h3>Experiences</h3>{fly.memory.slice().reverse().map((m,i)=><p key={i}>{m.text} · {Math.round(m.age)}s</p>)}
 <p><a href="https://doi.org/10.5281/zenodo.10676866">FlyWire connectivity · CC BY 4.0</a></p></>}
 </aside>
}
