// Compressed developmental times are simulation parameters measured in seconds.
export function develop(f,w,dt){
 if(!f.stage||f.stage==='adult')return false;
 f.age+=dt;
 f.stageAge=(f.stageAge??0)+dt;
 f.goal=null;f.thought=null;
 const next={egg:'larva',larva:'pupa',pupa:'adult'};
 const duration={egg:25,larva:90,pupa:50};
 if(f.stage==='larva'){
   const ration=Math.min(f.yolk??0,.005*dt);
   f.yolk-=ration;f.energy=Math.max(0,f.energy+ ration-.003*dt);
   if(f.energy===0)f.health=Math.max(0,f.health-.01*dt);
 }
 if(f.health<=0){w.deaths++;f.stage='dead';return true}
 f.action=f.stage==='larva'?'Feeding on egg provisions':'Developing';
 f.movement=f.stage==='larva'?'Feeding':'Still';
 if(f.stageAge>=duration[f.stage]){
   f.stage=next[f.stage];f.stageAge=0;
   (w.events??=[]).push({tick:w.ticks,type:'Development',detail:'Generation '+f.generation+' reached '+f.stage});
   if(f.stage==='adult'){f.action='Explore';f.lastDecision=-10;}
 }
 return true;
}
