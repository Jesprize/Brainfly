'use client';
import {useEffect,useState} from 'react';
import {personalities} from '../ecosystem/personality.mjs';
import {flyColors} from '../ecosystem/appearance.mjs';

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
 async function picture(file){
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5000000)throw Error('Choose a PNG, JPEG or WebP under 5 MB');
   const bitmap=await createImageBitmap(file);
   try{
     const image=document.createElement('canvas');image.width=image.height=192;
     const ctx=image.getContext('2d');const side=Math.min(bitmap.width,bitmap.height);
     ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,192,192);
     return {portrait:image.toDataURL('image/png')};
   }finally{bitmap.close()}
 }
 return <section>
   <h3>Fly appearance</h3>
   {appearance&&<>
    {appearance.portrait&&<img className="fly-portrait" src={appearance.portrait} width="64" height="64" alt="Your fly’s profile picture"/>}
    <label htmlFor="fly-portrait">Private profile picture</label>
    <input id="fly-portrait" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)change(()=>picture(file));e.target.value=''}}/>
    {appearance.portrait&&<button className="panel-action" disabled={busy} onClick={()=>change(()=>({portrait:null}))}>Remove picture</button>}
    <label htmlFor="fly-color">Fly color in the town</label>
    <select id="fly-color" value={appearance.color} disabled={busy} onChange={e=>{const color=e.target.value;change(()=>({color}))}}>
      {Object.entries(flyColors).map(([key,color])=><option key={key} value={key}>{color.label}</option>)}
    </select>
   </>}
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
