import assert from 'node:assert/strict';
import {navigate,clear} from '../ecosystem/navigation.mjs';
import {sites} from '../ecosystem/sites.mjs';
import {allocateLand} from '../ecosystem/civic.mjs';
const f={x:-28,z:3,energy:.8};
for(const [x,z] of [...sites,[-26,-18],[-28,-14]]){
 f.goal={x,z};
 for(let i=0;i<1800&&Math.hypot(f.goal.x-f.x,f.goal.z-f.z)>.38;i++){
   const prev={x:f.x,z:f.z};navigate(f,.25);
   assert.ok(clear(f.x,f.z)&&clear((f.x+prev.x)/2,(f.z+prev.z)/2),'Wall or tree overlap');
 }
 assert.ok(Math.hypot(f.goal.x-f.x,f.goal.z-f.z)<.6,'Destination inaccessible');
}
const world={flies:Array(13).fill({health:1})};
allocateLand(world);assert.equal(world.council.plots.length,0);
for(let i=0;i<2;i++){world.council.request="resident";allocateLand(world)}
assert.equal(world.council.plots.length,2);assert.equal(world.council.capacity,16);
console.log('Validated forest routes, all building entrances and capacity-based grants.');
