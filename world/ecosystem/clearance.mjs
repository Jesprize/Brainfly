import {sites} from './sites.mjs';
import {forest} from './forest.mjs';
const trees=[...forest];
for(let row=0;row<2;row++)for(let i=0;i<5;i++)trees.push({x:-10+2.7*i,z:-22+4*row,width:1.04});
function clear(x,z){
 for(const [cx,cz,,,,s,angle] of sites){
   const dx=x-cx,dz=z-cz;
   const u=Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle))/s,v=(dx*Math.sin(angle)+dz*Math.cos(angle))/s;
   const pad=.27/s;
   if(u>2+pad||Math.abs(v)>1.6+pad)continue;
   if(u>1.81-pad||v< -1.42+pad||(v>1.4-pad&&u>.72-pad))return false;
 }
 return !trees.some(t=>(t.x-x)**2+(t.z-z)**2<(t.width+.32)**2);
}
export {clear};
