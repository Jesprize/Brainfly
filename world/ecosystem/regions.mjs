import {treasury,transfer} from './finance.mjs';
export const frontier=[{x:31,z:5,name:'Alder Reach'},{x:32,z:-12,name:'Millbank'}];
export function settlementGoal(w,f){
 if(f.region)return null;
 const region=w.regions?.find(r=>r.members.length<r.beds);
 if(region)return {...region,region:region.name};
 const plot=frontier.find(p=>!w.regions?.some(r=>r.name===p.name));
 return plot&&f.wallet>=16&&f.jobsDone>=2&&w.materials>=4?{...plot,region:plot.name}:null;
}
export function relocate(w,f){
 const site=frontier.find(p=>p.name===f.goal.region);
 if(!site||f.region)return;
 const regions=w.regions??=[];
 let town=regions.find(r=>r.name===site.name);
 if(!town){
   if(w.materials<4||!transfer(w,f,treasury(w),16,'Settlement charter and materials'))return;
   w.materials-=4;
   town={...site,members:[],beds:4,stock:0,id:'region-'+site.name,wallet:0};
   regions.push(town);(w.events??=[]).push({tick:w.ticks,type:'Settlement founded',detail:site.name});
 }
 if(town.members.length>=town.beds)return;
 town.members.push(f.id);f.region=town.name;
 (w.events??=[]).push({tick:w.ticks,type:'Migration',detail:'Arrival at '+town.name});
}
