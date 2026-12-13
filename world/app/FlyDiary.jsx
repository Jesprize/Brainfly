'use client';
import {useEffect,useState} from 'react';
export default function FlyDiary({name,close}){
 const [data,set]=useState(null),[error,fail]=useState(''),[busy,working]=useState(false);
 async function request(through,signal){
   const headers={'x-brainfly-diary':'1'};
   if(through!==undefined)headers['x-brainfly-through']=String(through);
   const response=await fetch('/api/diary',{method:through===undefined?'GET':'POST',headers,signal});
   const value=await response.json();
   if(!response.ok)throw Error(value.error??'Couldn’t open the diary');
   set(value);
 }
 useEffect(()=>{
   const controller=new AbortController();
   request(undefined,controller.signal).catch(e=>{if(!controller.signal.aborted)fail(e.message)});
   return()=>controller.abort();
 },[]);
 async function read(){
   working(true);fail('');
   try{await request(data.through)}catch(e){fail(e.message)}finally{working(false)}
 }
 const items=entries=><ul>{entries.map(e=><li key={e.id}>{e.label&&<strong>{e.label}: </strong>}{e.text} <time dateTime={new Date(e.at).toISOString()}>{new Date(e.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</time></li>)}</ul>;
 return <aside className="inspector observatory-panel" aria-labelledby="fly-diary-title">
   <button className="dismiss" aria-label="Close diary" onClick={close}>×</button>
   <small>PRIVATE DIARY</small><h2 id="fly-diary-title">{name}’s diary</h2>
   {error&&<p role="alert">{error}</p>}
   {!data&&!error&&<p>Opening the diary…</p>}
   {data&&<><h3>Since you left</h3>{data.newEntries.length?items(data.newEntries):<p>No new memories yet.</p>}
   {data.unseen>6&&<p>{data.unseen-6} more new entries in recent activity.</p>}
   {data.unseen>0&&<button disabled={busy} className="panel-action" onClick={read}>Mark as read</button>}
   {data.clue&&<><h3>Check back for</h3><p>{data.clue.text}</p></>}
   <h3>Scrapbook</h3>{data.firsts.length?items(data.firsts):<p>Real firsts will appear as your fly lives its life.</p>}
   {data.entries.length>0&&<details><summary>Recent activity</summary>{items(data.entries)}</details>}</>}
 </aside>;
}
