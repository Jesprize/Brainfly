import assert from 'node:assert/strict';
import {navigate,clear} from '../ecosystem/navigation.mjs';
import {sites,hallEntrance} from '../ecosystem/sites.mjs';
import {residentialPlots,terrainBounds} from '../ecosystem/residential.mjs';
import {allocateLand} from '../ecosystem/civic.mjs';
const f={x:-28,z:3,energy:.8};
for(const [x,z] of [...sites,[-26,-18],[-28,-14],[hallEntrance.x,hallEntrance.z],...residentialPlots.map(({x,z})=>[x,z])]){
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
assert.deepEqual(world.council.plots.map(p=>p.id),['meadow-1','meadow-2']);
const old={x:14.8,z:-23,granted:123,population:10};
const existing={flies:Array(13).fill({health:1}),council:{plots:[{...old}],capacity:12,request:'resident'}};
allocateLand(existing);
assert.deepEqual(existing.council.plots[0],old);
assert.equal(existing.council.plots[1]?.id,'meadow-1');
assert.equal(new Set(residentialPlots.map(p=>p.id)).size,residentialPlots.length);
assert.ok(residentialPlots.every(p=>p.x<terrainBounds.maxX&&p.z<terrainBounds.maxZ&&clear(p.x,p.z)));
console.log('Validated old and new paths, the hall entrance, all housing plots and preservation of existing grants.');
