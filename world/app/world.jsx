'use client';
import {useMemo,useRef,useState,useEffect} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {OrbitControls,Html} from '@react-three/drei';
import {CanvasTexture,SRGBColorSpace,Vector3} from 'three';
import DelhiSky from './DelhiSky';
import Waterworks,{damSite} from './Waterworks';
import Districts from './Districts';
import ConnectomeFly from './ConnectomeFly';
import Forest from './Forest';

import {sites as lots,hall,boulevard} from '../ecosystem/sites.mjs';
import Civilization from './Civilization';
import Inspector from './Inspector';
function weatherText(w){
 if(!w || Date.now()-w.at>3*3600000)return 'Weather unavailable';
 const code=w.code;
 const label=code===0?'Clear':code<=3?'Cloudy':code<=48?'Fog':code<=57?'Drizzle':code<=67?'Rain':code<=77?'Snow':code<=82?'Showers':code<=86?'Snow showers':'Thunderstorms';
 return label+' · '+w.temperature+' °C';
}
function Box({p,s,color,lit=false}){return <mesh position={p}><boxGeometry args={s}/><meshLambertMaterial color={color} emissive={lit?color:0} emissiveIntensity={lit?.95:0}/></mesh>}
function Board({p,text}){
 const texture=useMemo(()=>{
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#315751';ctx.fillRect(0,0,512,112);
   ctx.strokeStyle='#ddc899';ctx.lineWidth=5;ctx.strokeRect(6,6,500,100);
   ctx.font='bold 46px sans-serif';ctx.fillStyle='#fff1ce';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,56,478);
   const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;return map;
 },[text]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 return <group position={p}><Box p={[0,.52,0]} s={[.12,1.04,.12]} color="#87694d"/><Box p={[0,1.13,0]} s={[2.15,.48,.1]} color="#315751"/>
 {[0,Math.PI].map(angle=><mesh key={angle} rotation={[0,angle,0]} position={[0,1.13,angle?-.052:.052]}><planeGeometry args={[2.15,.48]}/><meshBasicMaterial map={texture}/></mesh>)}</group>;
}
function Car({p=[0,0,0]}){
 return <group position={p}><Box p={[0,.17,0]} s={[.56,.22,.99]} color="#df9657"/><Box p={[0,.36,-.05]} s={[.46,.22,.5]} color="#82b3bc"/>
 {[-.29,.29].flatMap(x=>[-.31,.31].map(z=><Box key={x+','+z} p={[x,.12,z]} s={[.1,.22,.23]} color="#454a48"/>))}</group>
}
function Service({order}){
 const prop=useRef(),clock=useRef(0);
 useEffect(()=>{clock.current=order.elapsed},[order.elapsed]);
 useFrame((_,dt)=>{clock.current+=dt;if(!prop.current)return;
 const u=Math.min(1,Math.max(0,(clock.current-(order.stage==='Paying two coins'?3:order.elapsed<6?4.5:6))/1.5));
 prop.current.position.set(.55,.8+.22*Math.sin(u*Math.PI),order.stage==='Serving a bowl'?-.4+u*.65:order.stage==='Collecting lunch'?.25+u*.6:.85-u*.6);
 });
 const coin=order.stage==='Paying two coins';
 return <><group position={[.55,.32,.88]} rotation={[0,Math.PI,0]}><mesh scale={[.16,.15,.3]}><icosahedronGeometry/><meshLambertMaterial color="#74553f"/></mesh>{[-1,1].map(side=><mesh key={side} position={[side*.16,.1,0]} scale={[.15,.04,.23]}><icosahedronGeometry/><meshLambertMaterial color="#d1e1db"/></mesh>)}</group><Html position={[0,2.65,0]} center><span className="place" style={{whiteSpace:'nowrap'}}>{order.stage}</span></Html>
 {(coin||order.stage==='Serving a bowl'||order.stage==='Collecting lunch')&&<mesh ref={prop}><sphereGeometry args={[coin?.1:.16,10,6]}/><meshLambertMaterial color={coin?'#f4bf49':'#df8157'}/></mesh>}</>
}
function Building({lot,open,toggle,night,cafe,inspectMayor,inspectCafe}){
 const [x,z,name,color,kind,scale]=lot;
 return <group position={[x,0,z]} scale={scale} rotation={[0,lot[6],0]} onClick={e=>{if(e.delta<5){e.stopPropagation();toggle();}}}>
 <Box p={[0,.055,0]} s={[4.6,.11,3.8]} color="#dec8a0"/>
 {[[0,1,-1.5,3.9,2,.16],[-1.9,1,0,.16,2,3],[1.9,1,0,.16,2,3],[-1.32,.92,1.5,1.2,1.84,.18],[1.32,.92,1.5,1.2,1.84,.18]].map(([a,b,c,d,e,f],i)=><Box key={i} p={[a,b,c]} s={[d,e,f]} color="#e4dfd0"/>)}
 {[-1.32,1.32].map(a=><Box key={a} p={[a,1.05,1.61]} s={[1.13,1.03,.06]} color={night?"#ffd391":"#588488"} lit={night}/>)}
 <Box p={[-1.2,.4,-.5]} s={[.65,.8,1.3]} color={color}/><Box p={[1.16,.21,-.65]} s={[.7,.42,1.15]} color="#a57d56"/>
 {open&&<group>
 <Box p={[0,.13,.25]} s={[1.55,.045,1.65]} color={color}/>
 <Box p={[0,.82,-1.18]} s={[2.85,.12,.45]} color="#b68867"/>
 {[-.9,0,.9].map((dx,i)=><group key={dx} position={[dx,0,-1.17]}>
 <Box p={[0,1.08,0]} s={[.38,.37,.25]} color={['#c48974','#91aaa2','#ddb965'][i]}/>
 </group>)}
 {kind==='house'||kind==='shelter'?<><Box p={[1.07,.48,-.47]} s={[.85,.21,1.65]} color={color}/><Box p={[1.07,.63,-1]} s={[.65,.12,.4]} color="#fff0d8"/></>:
 <><Box p={[.57,.57,.24]} s={[1.12,.15,.69]} color="#bc956b"/><Box p={[.57,.31,.24]} s={[.2,.52,.22]} color="#97765d"/><Box p={[.58,.29,.94]} s={[.46,.52,.4]} color={color}/></>}
 </group>}
 {!open&&<group onClick={e=>{e.stopPropagation();if(e.delta<5)toggle()}}>
 {kind==='house'||kind==='shelter'?<group>
 {[-1,1].map(side=><mesh key={side} position={[side*1.03,2.52,0]} rotation={[0,0,-side*.44]}><boxGeometry args={[2.39,.18,3.75]}/><meshLambertMaterial color={color}/></mesh>)}
 <Box p={[1.2,2.73,-.7]} s={[.36,1.1,.43]} color="#af8371"/></group>:<>
 <Box p={[0,2.08,0]} s={[4.35,.24,3.65]} color="#e7e7dd"/>
 <Box p={[0,2.24,0]} s={[4.1,.12,3.42]} color={color}/>
 {kind==='research'&&<mesh position={[.5,2.34,0]}><sphereGeometry args={[1.32,10,5,0,Math.PI*2,0,Math.PI/2]}/><meshLambertMaterial color="#90bdc6" flatShading/></mesh>}
 </>}
 </group>}
 {kind==='utility'&&<Board p={[0,0,2.3]} text="Electricity Office"/>}
 {kind==='hospital'&&<><Box p={[0,1.68,1.64]} s={[.84,.22,.11]} color="#d96e68"/><Box p={[0,1.68,1.65]} s={[.24,.78,.12]} color="#d96e68"/><Board p={[1.6,0,2.1]} text="Clover Hospital"/></>}
 {kind==='showroom'&&<><Car p={[0,.16,2.4]}/><Board p={[-1.6,0,2.4]} text="Cars · 600 coins"/></>}
 {kind==='café'&&open&&cafe?.order&&<Service order={cafe.order}/>}
 {kind==='café'&&cafe?.level>1&&<group position={[-2.55,0,0]}><Box p={[0,.64,0]} s={[.95,.14,1.8]} color="#b4875b"/><Box p={[0,1.8,0]} s={[1.3,.13,2.2]} color="#dc967a"/></group>}

 {kind==='town hall'&&<><Board p={[1.45,0,2.25]} text="Mayor’s Hall"/>{open&&<group scale={1.6}><ConnectomeFly hideLabel fly={{name:'Mayor',x:.34,y:.31,z:-.32,yaw:0,movement:'Standing'}} inspect={inspectMayor}/></group>}</>}

 </group>
}
function Landscape({night,winter}){
 return <><Box p={[2,-.58,-3]} s={[72,1,48]} color="#ae8663"/><Box p={[2,-.1,-3]} s={[72,.27,48]} color={winter?"#b0b68d":"#a4bd74"}/>
 {[[-5,0,9,1.8],[5,0,9,1.8],[0,0,1.8,16],[-5,6.45,10,1.4],[5,6.45,10,1.4]].map(([x,z,w,d],i)=><Box key={i} p={[x,.052,z]} s={[w,.035,d]} color="#b3b8aa"/>)}
 {lots.map(([x,z,name,,,,angle])=><group key={name} position={[x,0,z]} rotation={[0,angle,0]}><Box p={[0,.058,2.23]} s={[1.1,.04,1.65]} color="#b3b8aa"/></group>)}
 <Box p={[(boulevard.west+boulevard.east)/2,.075,boulevard.z]} s={[boulevard.east-boulevard.west,.055,boulevard.width]} color="#8c9999"/>
 {Array.from({length:14},(_,i)=><Box key={i} p={[boulevard.west+i*2,.109,boulevard.z]} s={[.85,.018,.065]} color="#efe4ba"/>)}
 <Box p={[0,.07,7.9]} s={[1.8,.05,2.7]} color="#8c9999"/><Forest/><Districts/>
 {[-7,-3,2,7].map(x=><group key={x} position={[x,0,-1.2]}><Box p={[0,.82,0]} s={[.09,1.64,.09]} color="#535e61"/>{night&&<mesh position={[.13,.19,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.82,14]}/><meshBasicMaterial color="#ffe0a4" transparent opacity={.17} depthWrite={false}/></mesh>}<Box p={[.13,1.66,0]} s={[.38,.09,.14]} color={night?"#ffdf9a":"#e9c992"} lit={night}/></group>)}

 </>
}
function Camera({revision,focus,tracked}){
 const controls=useRef(null);
 const camera=useThree(state=>state.camera);
 const size=useThree(state=>state.size);
 const flight=useRef(null),following=useRef(false),last=useRef(new Vector3());
 useEffect(()=>{
   const factor=Math.max(1,1.28/(size.width/size.height));
   following.current=!!tracked;
   const target=focus?new Vector3(focus[0],.6,focus[1]):new Vector3(-7,0,-6);
   const offset=focus?new Vector3(3.4,7.8,6.8):new Vector3(32,36,42);
   flight.current={target,eye:offset.multiplyScalar(factor).add(target)};
 },[revision,focus,size.width,size.height]);
 useFrame((_,dt)=>{
   if(!controls.current)return;
   if(!flight.current){
     if(following.current && tracked){
       const alpha=1-Math.exp(-dt*4),dx=(tracked.x-last.current.x)*alpha,dz=(tracked.z-last.current.z)*alpha;
       camera.position.x+=dx;camera.position.z+=dz;
       controls.current.target.x+=dx;controls.current.target.z+=dz;
       last.current.x+=dx;last.current.z+=dz;controls.current.update();
     }
     return;
   }
   const {target,eye}=flight.current,blend=1-Math.exp(-dt*5);
   camera.position.lerp(eye,blend);controls.current.target.lerp(target,blend);controls.current.update();
   if(camera.position.distanceToSquared(eye)<.0001){flight.current=null;last.current.copy(target)}
 });
 return <OrbitControls ref={controls} onStart={()=>{flight.current=null;following.current=false}} makeDefault enableDamping minDistance={.45} maxDistance={200} maxPolarAngle={Math.PI*.51}/>;
}
export default function World(){
 const [world,setWorld]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [revision,revise]=useState(0),[focus,setFocus]=useState(null),[roofs,setRoofs]=useState({}),[selected,select]=useState(null);
 useEffect(()=>{
   const controller=new AbortController();let timer;
   async function poll(){
     try{const r=await fetch('/api/ecosystem',{signal:controller.signal,cache:'no-store'});if(!r.ok)throw Error('Waiting for ecosystem');setWorld(await r.json());setError('')}
     catch(e){if(!controller.signal.aborted)setError(e.message)}
     if(!controller.signal.aborted)timer=setTimeout(poll,450);
   }
   poll();return()=>{controller.abort();clearTimeout(timer)};
 },[]);
 async function register(){
   setBusy(true);
   try{
     if(world.emailEnabled&&!world.verified){
       const email=window.prompt('Email for your fly account');if(!email)return;
       const send=async code=>{const r=await fetch('/api/email',{method:'POST',headers:{'content-type':'application/json','x-brainfly-register':'1'},body:JSON.stringify({email,code})});if(!r.ok)throw Error((await r.json()).error)};
       await send();const code=window.prompt('Enter the code from your email');if(!code)return;await send(code);
     }
     const name=window.prompt('Name your fly','Resident');if(!name?.trim())return;
     const r=await fetch('/api/ecosystem',{method:'POST',headers:{'x-brainfly-register':'1','x-fly-name':encodeURIComponent(name.trim().slice(0,36))}});const body=await r.json();if(!r.ok)throw Error(body.error);setWorld(body);select('fly');setFocus([body.fly.x,body.fly.z])}
   catch(e){setError(e.message)}finally{setBusy(false)}
 }
 const env=world?.environment,night=!!env?.night,age=world?Math.max(0,Math.floor((Date.now()-world.started)/1000)):0;
 const ownershipReady=world?.authProvider==='supabase-google';
 const city=()=>{setFocus(null);select(null);revise(value=>value+1)};
 const inspectFly=()=>{select('fly');setFocus([world.fly.x,world.fly.z]);revise(n=>n+1)};
 const toggle=i=>{const opened=!roofs[i];setRoofs(old=>({...old,[i]:opened}));select(opened?i:null);setFocus(opened?lots[i]:null)};
 return <main><header><strong>BrainFly<span> / Observatory</span> <em className="beta-tag">BETA</em></strong><div>Your registered flies · {world?.ownLiving??"…"}　·　{Math.floor(age/60)}m {age%60}s</div></header>
 <section className="scene"><div className="heading"><small>FIELD OBSERVATORY</small><h1>Crumb Corner</h1><span>{env?env.clock+' IST · '+env.season+' · '+weatherText(env.weather):'Connecting to New Delhi time'}</span></div>
 <Canvas dpr={[1,1.5]} camera={{position:[17,19,23],fov:38,near:.04,far:350}} gl={{antialias:true,powerPreference:'low-power'}} fallback={<p>Enable WebGL to explore the town.</p>}>
 <color attach="background" args={[night?'#505d79':env?.weather?.code>=45?'#b7c2c1':'#dfebdf']}/><DelhiSky env={env}/><Landscape night={night} winter={env?.season==='Winter'}/>
 <Waterworks hydro={world?.hydro} inspect={()=>{select('dam');setFocus(damSite)}}/>
 {lots.map((lot,i)=><Building key={i} lot={lot} open={roofs[i]} night={night&&(i!==0||!world?.cafe?.closed)} cafe={world?.cafe} inspectCafe={()=>{select(0);setFocus(lots[0])}} inspectMayor={()=>{select(i);setFocus(lot)}} toggle={()=>toggle(i)}/>)}
 <Box p={[-25,.045,-.15]} s={[1.65,.04,4.6]} color="#dbc59e"/>
 <Board p={[-24,0,2.8]} text="Mayor’s Hall ↑"/><Board p={[1.7,0,-1.5]} text="Town Square"/><Board p={[-9,0,-16]} text="Fruit Gardens"/>

 {world?.regions?.map(r=><group key={r.name} position={[r.x,0,r.z]}><Box p={[0,.57,0]} s={[1.6,1.1,1.3]} color="#e0cda9"/><Box p={[0,1.23,0]} s={[1.85,.24,1.5]} color="#aa8174"/><Board p={[1,0,1]} text={r.name}/></group>)}
 {world?.projects?.map(p=><group key={p.x+','+p.z} position={[p.x,0,p.z]}>
 {p.seat&&<><Box p={[0,.35,.32]} s={[1.35,.16,.45]} color="#a37854"/><Box p={[0,.19,.32]} s={[.85,.32,.22]} color="#82664e"/></>}
 {p.garden&&<><Box p={[0,.17,-.35]} s={[1.6,.26,.72]} color="#af8867"/>{[-.45,0,.45].map(x=><Box key={x} p={[x,.4,-.35]} s={[.32,.36,.35]} color={p.stock>=1?'#dc9970':'#87aa70'}/>)}</>}</group>)}
 {world?.pip?.health>0&&<ConnectomeFly hideLabel fly={world.pip} inspect={()=>{select(0);setFocus(lots[0]);setRoofs(r=>({...r,0:true}))}}/>}
 {world?.cafe?.home&&<group position={[world.cafe.home.x,0,world.cafe.home.z]}><Box p={[0,.75,0]} s={[2.2,1.5,2]} color="#ead6b1"/><Box p={[0,1.6,0]} s={[2.5,.3,2.3]} color="#a36d64"/><Board p={[0,0,1.4]} text="Pip’s home"/></group>}
 {world?.council?.plots.map((p,i)=><group key={i} position={[p.x,0,p.z]}><Box p={[0,.09,0]} s={[1.4,.12,2.15]} color="#dfc18c"/><Box p={[-.58,.41,-.91]} s={[.09,.72,.09]} color="#9a7759"/><Box p={[-.36,.68,-.91]} s={[.5,.26,.08]} color="#7aa695"/></group>)}
 {world?.fly?.health>0&&<ConnectomeFly fly={world.fly} inspect={inspectFly}/>}<Camera revision={revision} focus={focus} tracked={selected==='fly'?world?.fly:null}/></Canvas>
 {selected==='thoughts'&&world&&<aside className="inspector"><button className="dismiss" aria-label="Close thoughts" onClick={()=>select(null)}>×</button><small>LIVE DECISIONS</small><h2>Fly thoughts</h2>{[world.fly,world.pip].filter(f=>f?.health>0).map(f=><section key={f.name}><h3>{f.name}</h3>{f.thought?<><strong>{f.thought.action}</strong><p>{f.thought.reason}</p><p>Choices by decision score</p>{f.thought.choices.map(c=><div key={c.action}>{c.action} · {c.score.toFixed(2)}</div>)}</>:<p>Waiting for a decision.</p>}</section>)}<h3>Mayor</h3><p>{world.council.activity}</p><p>Town projects built · {world.projects.length}</p></aside>}
 {selected==='civilization'&&world?.civilization&&<Civilization data={world.civilization} close={()=>select(null)}/>}
 <Inspector dam={selected==='dam'} world={world} house={typeof selected==='number'?{index:selected,lot:lots[selected]}:null} fly={selected==='fly'?world?.fly:null} close={()=>select(null)}/>
 <div className="toolbar"><button onClick={()=>select("civilization")}>Civilization</button><button onClick={()=>select("thoughts")}>Live thoughts</button>{error&&<span role="status">{error}</span>}{world&&!world.fly?.health?<button disabled={busy||!ownershipReady} title={ownershipReady?'Sign in with Google to claim one fly':'Google sign-in is not configured yet'} onClick={register}>{ownershipReady?'Make my fly':'Spectator beta · fly claiming soon'}</button>:world?.fly&&<button onClick={inspectFly}>My fly</button>}
 {typeof selected==='number'&&roofs[selected]&&<button onClick={()=>toggle(selected)}>Replace roof</button>}
 <button onClick={()=>{select('dam');setFocus(damSite)}}>River dam</button><button onClick={()=>{setRoofs(r=>({...r,0:true}));select(0);setFocus(lots[0])}}>Crumb Café</button><button onClick={()=>{const i=hall;setRoofs(r=>({...r,[i]:true}));select(i);setFocus(lots[i])}}>Mayor’s Hall</button><button onClick={city}>City view</button></div></section>
 <footer>Drag to orbit · Right-drag or two fingers to pan · Scroll or pinch to zoom · Tap a building to lift its roof</footer></main>
}
