'use client';
import {useLayoutEffect,useRef} from 'react';
import {Object3D,Color} from 'three';
import {boulevard} from '../ecosystem/sites.mjs';
import {residentialLanes,residentialPlots} from '../ecosystem/residential.mjs';

// Repeated scenery shares a draw call for each primitive.
const batches={box:[],stone:[],round:[],cone:[]};
function put(shape,x,y,z,w,h,d,color,turn=0){
  batches[shape].push({x,y,z,w,h,d,color,turn});
}
function strip(x,z,endX,endZ,width,y,height,color){
  put('box',(x+endX)/2,y,(z+endZ)/2,width,height,Math.hypot(endX-x,endZ-z)+.12,color,Math.atan2(endX-x,endZ-z));
}
const asphalt='#596567',lane='#f3df9e',water='#77bfc1',timber='#ac795a';
function path(points,width=1){
  // Fill bends with the same surface so rotated sections cannot leave triangular seams.
  for(const [x,z] of points.slice(1,-1))put('round',x,.08,z,width/2,.06,width/2,asphalt);
  points.slice(1).forEach(([x,z],i)=>{
    const [sx,sz]=points[i],length=Math.hypot(x-sx,z-sz);
    if(!length)return;
    const ux=(x-sx)/length,uz=(z-sz)/length;
    strip(sx,sz,x,z,width,.08,.06,asphalt);
    // Dashed center lines make every town road read as paved, while preserving
    // the existing instanced geometry and leaving crossings visually clear.
    for(let d=1.2;d<length-.35;d+=2.1){
      const dash=Math.min(.82,length-.35-d),cx=sx+ux*(d+dash/2),cz=sz+uz*(d+dash/2);
      strip(cx-ux*dash/2,cz-uz*dash/2,cx+ux*dash/2,cz+uz*dash/2,.085,.145,.025,lane);
    }
  });
}
function bench(x,z){
  put('box',x,.42,z,1.15,.14,.42,timber);
  put('box',x,.7,z-.19,1.15,.42,.1,timber);
  for(const dx of [-.39,.39])put('box',x+dx,.21,z,.12,.42,.32,'#536863');
}
function fence(x,z,length){
  put('box',x+length/2,.54,z,length,.14,.10,'#e6cda7');
  for(let n=0;n<=length;n++)put('box',x+n,.4,z,.12,.8,.13,'#f3dfbd');
}
function flowers(x,z,count){
  for(let i=0;i<count;i++){
    const dx=Math.sin(i*3.7)*1.2,dz=Math.cos(i*1.8)*.55;
    put('stone',x+dx,.21,z+dz,.17,.22,.17,['#efa6a8','#edbc61','#ac97ca'][i%3]);
  }
}
// Western woods and a meandering river set the boundary of the cultivated land.
const riverX=z=>-17+1.85*Math.sin(z*.21);
// Keep the river tied to the full town footprint so future land grants can
// extend the same corridor without introducing a second water system.
for(let z=-30;z<22;z+=1){
  strip(riverX(z),z,riverX(z+1),z+1,3.1,.061,.035,water);

}
for(const z of [-14,2]){
  const x=riverX(z);
  for(let n=-6;n<=6;n++)put('box',x+n*.38,.23,z,.37,.25,1.72,timber);
  for(const side of [-.85,.85]){
    put('box',x,.87,z+side,5,.1,.11,'#bd926d');
    for(const dx of [-2.35,0,2.35])put('box',x+dx,.56,z+side,.13,.84,.15,'#977459');
  }
}
path([[-32,-5],[-28,-8],[-28,-14],[-23,-17],[-20,-14],[0,-14],[0,0]],1.25);
path([[-30,7],[-26,3],[-22,2],[-12,2],[-9,0],[0,0]],1.3);
path([[-28,-14],[-32,-18],[-31,-21]],.95);
for(const [x,z,w,h,d] of [[-29,-23,4.4,2.9,3.2],[-24,-23,4,1.9,2.7],[-31,0,2.5,1.85,3.3],[-24,9,3.3,1.55,2.3],[-9,-24,4,1.8,2.4]]){
  put('stone',x,0,z,w,h,d,'#92ad75');
  put('stone',x-.7,h*.78,z,.86,.6,.74,'#abb3a4');
}
// Orchard and vegetable beds, reached by the north market road.
path([[0,-14],[5,-17],[12,-17],[14,-12],[14,6],[0,6]],1.45);
path([[-11,-14],[-11,-20],[2,-20],[5,-17]],.85);
for(let row=0;row<2;row++)for(let i=0;i<5;i++){
  const x=-10+i*2.7,z=-22+row*4;
  put('round',x,.62,z,.17,1.15,.17,timber);
  put('stone',x,1.58,z,1.04,1.07,.94,'#85ae6a',i);
  for(let j=0;j<6;j++)put('stone',x+.82*Math.cos(j),1.5+(j%2)*.45,z+.78*Math.sin(j),.17,.18,.17,'#db7865');
}
for(let row=0;row<5;row++){
 const z=-24+row*1.2;
 put('box',9,.11,z,6,.14,.8,'#a77855');
 for(let i=0;i<13;i++)put('cone',6.2+i*.47,.32,z,.24,.4,.24,row%2?'#93b65f':'#d6bc62');
}
fence(5,-25,9);fence(-12,-24.1,10);
put('round',-10,.09,6,3,.08,2.1,water);
for(let i=0;i<9;i++)put('round',-10+Math.cos(i*2)*2,.15,6+Math.sin(i*2)*1.4,.25,.03,.21,'#82aa71');
path([[-12,2],[-13,5],[-12,9],[-8,9],[-6,7]],.85);
bench(-10,8.4);flowers(-12.5,7.2,14);
// The square centres on a tiered fountain beside the market arcade.
put('box',0,.11,0,5.8,.14,4.5,'#e1c7ad');
put('round',0,.28,0,1.12,.32,1.12,'#b9b0a5');
put('round',0,.47,0,.97,.07,.97,water);
put('round',0,.78,0,.21,.62,.21,'#e7d6ba');
put('round',0,1.09,0,.56,.13,.56,water);
bench(-2,1.45);bench(2,1.45);
for(let i=0;i<3;i++){
 const x=3+i*2.05,z=1.6;
 put('box',x,.61,z,1.48,.98,.65,'#c89a72');
 for(const side of [-.65,.65])put('box',x+side,1.15,z,.09,2.1,.1,timber);
 for(let j=0;j<5;j++)put('box',x-.72+j*.36,2.14,z,.36,.16,1.3,j%2?'#f6e3be':['#cf8279','#80aaa5','#d9a852'][i]);
 for(let j=0;j<5;j++)put('stone',x-.52+j*.26,1.21,z,.15,.17,.15,i%2?'#ebaf52':'#cc7970');
}
for(const [x,z] of [[-8,-2],[8,6],[1,-11],[12,-16]])flowers(x,z,18);
path([[0,0],[0,-9],[14,-9]],1.65);
path([[0,0],[-9,0],[-10,-4],[-10,-9],[0,-9]],1.2);
path([[14,6],[12,9]],1.2);
path([[4,9],[0,6],[0,2.25]],1.2);
path([[boulevard.west,boulevard.z],[boulevard.east,boulevard.z]],boulevard.width);
for(const x of [4,12])strip(x,9,x,10.75,1.15,.08,.06,asphalt);
put('round',12,.08,9,boulevard.width/2,.06,boulevard.width/2,asphalt);
put('round',4,.08,9,boulevard.width/2,.06,boulevard.width/2,asphalt);
// The orchard mill marks the upper end of the farm lane.
put('round',2.5,1.45,-23,1.06,2.85,1.06,'#e7cc9f');
put('cone',2.5,3.38,-23,1.38,1.25,1.38,'#b57e69');
put('stone',2.5,2.65,-21.82,.23,.23,.14,'#92694f');
path([[2.5,-21.9],[2.5,-20],[5,-17]],.85);
path([[-12,-4.9],[-12,-4],[-10,-4]],.8);
path([[-5,-9.6],[-5,-9]],.85);
path([[6,-10.8],[6,-9]],.85);
path([[11,-10.9],[11,-9]],.85);
path([[11,4],[11,6.45]],.85);
// Keep the existing town intact, then join its east road to two quiet residential lanes.
const {entryX,innerX,entryZ,northZ,southZ}=residentialLanes;
path([[20,entryZ],[entryX,entryZ],[entryX,southZ],[entryX,northZ],[innerX,northZ],[innerX,southZ],[entryX,southZ]],1.2);
for(const {x,z} of residentialPlots){
 const laneZ=z<0?northZ:southZ;
 put('box',x,.044,z,3.35,.03,2.3,'#a8ba85');
 for(const dx of [-1.62,1.62])for(const dz of [-1.05,1.05])
   put('box',x+dx,.14,z+dz,.1,.22,.1,'#d4c098');
 strip(x,z+Math.sign(laneZ-z)*1.1,x,laneZ,.38,.062,.025,'#d9c7a4');
}
for(const x of [39,47.4,55.8,64.2]){
 bench(x,-1);flowers(x,-.3,8);
}
function Batch({shape,items}){
 const ref=useRef(null);
 useLayoutEffect(()=>{
   const obj=new Object3D(),tint=new Color();
   items.forEach((p,i)=>{
     obj.position.set(p.x,p.y,p.z);obj.rotation.y=p.turn;obj.scale.set(p.w,p.h,p.d);obj.updateMatrix();
     ref.current.setMatrixAt(i,obj.matrix);ref.current.setColorAt(i,tint.set(p.color));
   });
   ref.current.instanceMatrix.needsUpdate=true;ref.current.instanceColor.needsUpdate=true;ref.current.computeBoundingSphere();
 },[items]);
 return <instancedMesh ref={ref} args={[undefined,undefined,items.length]}>
 {shape==='box'?<boxGeometry/>:shape==='stone'?<icosahedronGeometry args={[1,0]}/>:shape==='cone'?<coneGeometry args={[1,1,6]}/>:<cylinderGeometry args={[1,1,1,16]}/>}
 <meshLambertMaterial flatShading/></instancedMesh>;
}
export default function Districts(){return Object.entries(batches).map(([shape,items])=><Batch key={shape} shape={shape} items={items}/>);}
