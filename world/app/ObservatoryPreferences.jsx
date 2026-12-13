'use client';
import {useEffect,useState} from 'react';
import {personalities} from '../ecosystem/personality.mjs';
import {appearancePresets,flyColors,flyOutfits} from '../ecosystem/appearance.mjs';

export const graphics={
 low:{label:'Low',dpr:[.7,.85],texture:false,filter:1,glow:false},
 medium:{label:'Medium',dpr:[.9,1.25],texture:true,filter:1,glow:false},
 high:{label:'High',dpr:[1,1.5],texture:true,filter:4,glow:true},
 'very-high':{label:'Very high',dpr:[1.25,2],texture:true,filter:8,glow:true},
};
const key='brainfly-observatory-settings-v1';
const defaults=()=>({quality:'medium',reducedMotion:window.matchMedia('(prefers-reduced-motion: reduce)').matches});
export function useObservatoryPreferences(){
 const [preferences,set]=useState({quality:'medium',reducedMotion:false});
 useEffect(()=>{
   let saved;
   try{saved=JSON.parse(localStorage.getItem(key))}catch{}
   const base=defaults();
   if(saved&&Object.hasOwn(graphics,saved.quality))base.quality=saved.quality;
   if(typeof saved?.reducedMotion==='boolean')base.reducedMotion=saved.reducedMotion;
   set(base);
 },[]);
 function update(value){
   set(value);
   try{localStorage.setItem(key,JSON.stringify(value))}catch{}
 }
 return [preferences,update,()=>update(defaults())];
}
export function Settings({preferences,update,reset,close}){
 return <aside className="inspector observatory-panel" aria-labelledby="settings-heading">
   <button className="dismiss" aria-label="Close settings" onClick={close}>×</button>
   <small>OBSERVATORY</small><h2 id="settings-heading">Settings</h2>
   <label htmlFor="graphics-quality">Graphics quality</label>
   <select id="graphics-quality" value={preferences.quality} onChange={e=>update({...preferences,quality:e.target.value})}>
     {Object.entries(graphics).map(([key,option])=><option key={key} value={key}>{option.label}</option>)}
   </select>
   <p>Start with Medium. Use Low if the town feels choppy, or Very high for sharper details on a faster device.</p>
   <label className="check"><input type="checkbox" checked={preferences.reducedMotion} onChange={e=>update({...preferences,reducedMotion:e.target.checked})}/>Reduce camera motion</label>
   <p>Jump to landmarks instead of flying the camera there. The town still runs normally.</p>
   <button className="panel-action" onClick={reset}>Reset to defaults</button>
 </aside>;
}
export function StyleFields({appearance,disabled=false,onChange}){
 return <><svg className="fly-style-preview" viewBox="0 0 120 87" role="img" aria-label="Your fly’s preset preview">
   <ellipse cx="36" cy="45" rx="20" ry="11" transform="rotate(-29 36 45)" fill={flyColors[appearance.color].wings}/>
   <ellipse cx="84" cy="45" rx="20" ry="11" transform="rotate(29 84 45)" fill={flyColors[appearance.color].wings}/>
   <ellipse cx="60" cy="54" rx="18" ry="23" fill={flyColors[appearance.color].body}/>
   {appearance.outfit!=='none'&&<path d={appearance.outfit==='scarf'?'M44 47h32v6h-5v14h-6V53H44z':appearance.outfit==='apron'?'M53 49h14l6 22H47z':'M44 50h12v25q-13-2-15-15zm32 0H64v25q13-2 15-15z'} fill={flyOutfits[appearance.outfit].color}/>}
   <circle cx="50" cy="36" r="12" fill="#9a473a"/><circle cx="70" cy="36" r="12" fill="#9a473a"/>
   <circle cx="47" cy="34" r="2.5" fill="#fff1d8"/><circle cx="67" cy="34" r="2.5" fill="#fff1d8"/>
   {appearance.hair!=='none'&&<path d={appearance.hair==='tuft'?'M53 27Q51 9 60 12Q72 9 67 27Z':appearance.hair==='quiff'?'M49 28Q51 11 72 12L65 28Z':'M48 27L49 13L56 24L61 10L65 24L74 15L72 27Z'} fill="#50362f"/>}
 </svg>
 {Object.entries({color:'Body color',hair:'Hairstyle',outfit:'Outfit'}).map(([key,label])=><div key={key}>
   <label htmlFor={'fly-style-'+key}>{label}</label>
   <select id={'fly-style-'+key} value={appearance[key]} disabled={disabled} onChange={e=>onChange(key,e.target.value)}>
     {Object.entries(appearancePresets[key]).map(([value,item])=><option key={value} value={value}>{item.label}</option>)}
   </select>
 </div>)}</>;
}
function FlyAppearance(){
 const [appearance,set]=useState(null),[busy,working]=useState(false),[message,notice]=useState('');
 async function request(update){
   const response=await fetch('/api/appearance',{method:update?'POST':'GET',headers:{'x-brainfly-appearance':'1',...(update?{'Content-Type':'application/json'}:{})},body:update?JSON.stringify(update):undefined});
   const data=await response.json();
   if(!response.ok)throw Error(data.error??'Couldn’t load fly appearance');
   return data;
 }
 useEffect(()=>{
   let active=true;
   request().then(data=>{if(active)set(data)}).catch(e=>{if(active)notice(e.message)});
   return()=>{active=false};
 },[]);
 async function change(makeUpdate){
   working(true);notice('');
   try{set(await request(await makeUpdate()));notice('Saved')}
   catch(e){notice(e.message)}
   finally{working(false)}
 }
 return <section>
   <h3>Fly appearance</h3>
   <p>Make your fly your own with styles from Crumb Corner.</p>
   {appearance&&<StyleFields appearance={appearance} disabled={busy} onChange={(key,next)=>change(()=>({[key]:next}))}/>}
   {message&&<p role="status">{message}</p>}
 </section>;
}
export function Profile({world,ownershipReady,busy,inspect,claim,settings,diary,close}){
 const fly=world?.fly;
 return <aside className="inspector observatory-panel" aria-labelledby="profile-heading">
   <button className="dismiss" aria-label="Close profile" onClick={close}>×</button>
   <small>OBSERVATORY</small><h2 id="profile-heading">Profile</h2>
   {fly?.health>0?<><h3>{fly.name}</h3><p>Your registered fly{fly.personality&&personalities[fly.personality]?' · '+personalities[fly.personality]:''}</p><button className="panel-action" onClick={inspect}>Find my fly</button><button className="panel-action" onClick={diary}>Fly diary</button><FlyAppearance/></>:
   <><h3>{world?.verified?'Signed in':'Guest spectator'}</h3><p>{ownershipReady?'Watch the town or claim your own fly.':'You can watch the town without signing in. Fly claiming is not available in this beta yet.'}</p>
   {ownershipReady&&<button className="panel-action" disabled={busy} onClick={claim}>Make my fly</button>}
   {ownershipReady&&!world?.verified&&<a className="panel-action" href="/api/google/start">Sign in to find my fly</a>}</>}
   <button className="panel-action" onClick={settings}>Settings</button>
 </aside>;
}
