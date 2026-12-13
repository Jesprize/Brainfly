import {clear} from './clearance.mjs';
import {terrainBounds} from './residential.mjs';
const minX=-32,minZ=-25,maxX=terrainBounds.maxX-1,maxZ=20,step=.5;
const width=(maxX-minX)/step+1,height=(maxZ-minZ)/step+1;
const index=(x,z)=>Math.round((z-minZ)/step)*width+Math.round((x-minX)/step);
const point=i=>({x:(i%width)*step+minX,z:Math.floor(i/width)*step+minZ});
const free=Uint8Array.from({length:width*height},(_,i)=>{const p=point(i);return clear(p.x,p.z)});
const neighbors=Array.from(free,(v,i)=>!v?[]:[i-width,i+width,i%width?i-1:-1,i%width<width-1?i+1:-1].filter(j=>free[j]&&clear((point(i).x+point(j).x)/2,(point(i).z+point(j).z)/2)));
function nearest(p){
 const start=index(Math.max(minX,Math.min(maxX,p.x)),Math.max(minZ,Math.min(maxZ,p.z)));
 if(free[start])return start;
 let best=0,min=Infinity;
 for(let i=0;i<free.length;i++)if(free[i]){const q=point(i),d=(q.x-p.x)**2+(q.z-p.z)**2;if(d<min){min=d;best=i}}
 return best;
}
const fields=new Map();
function direction(dest){
 if(fields.has(dest))return fields.get(dest);
 const field=new Int32Array(free.length).fill(-1),queue=[dest];field[dest]=dest;
 for(let k=0;k<queue.length;k++){const i=queue[k];for(const j of neighbors[i])if(field[j]<0){field[j]=i;queue.push(j)}}
 if(fields.size>=64)fields.delete(fields.keys().next().value);
 fields.set(dest,field);return field;
}
export function navigate(f,dt){
 if(!clear(f.x,f.z)){Object.assign(f,point(nearest(f)));f.nav=null}
 const dest=nearest(f.goal);
 if(!clear(f.goal.x,f.goal.z))Object.assign(f.goal,point(dest));
 if(!f.nav||f.nav.grid!==width||f.nav.dest!==dest)f.nav={grid:width,dest,next:nearest(f)};
 const startX=f.x,startZ=f.z;
 let remaining=dt*(.9+.55*f.energy);
 const field=direction(dest);
 while(remaining>1e-6){
   const next=f.nav.next,p=point(next),dx=p.x-f.x,dz=p.z-f.z,d=Math.hypot(dx,dz);
   if(d<1e-6){
     if(field[next]<0||field[next]===next)break;
     f.nav.next=field[next];continue;
   }
   const step=Math.min(remaining,d),x=f.x+dx*step/d,z=f.z+dz*step/d;
   if(!clear(x,z)||!clear((startX+x)/2,(startZ+z)/2))break;
   f.x=x;f.z=z;f.yaw=Math.atan2(dx,dz);remaining-=step;
 }
}
export {clear};
