const day=at=>new Date(at+19800000).toISOString().slice(0,10);
const noteworthy={craft:2,land:1};
export function recordStandout(w,f,kind,text,at=Date.now()){
 if(f.privateOwner||!Object.hasOwn(noteworthy,kind))return;
 const today=day(at),list=(w.standouts??[]).filter(e=>e.day===today);
 if(list.some(e=>e.name===f.name&&e.kind===kind&&e.text===text))return;
 w.standouts=[...list,{day:today,at,name:f.name,text,kind}].slice(-18);
}
export function todaysStandouts(w,at=Date.now()){
 const seen=new Set();
 return (w.standouts??[]).filter(e=>e.day===day(at))
 .sort((a,b)=>noteworthy[b.kind]-noteworthy[a.kind]||b.at-a.at)
 .filter(e=>{if(seen.has(e.name))return false;seen.add(e.name);return true})
 .slice(0,3).map(({name,text,at})=>({name,text,at}));
}
