'use client';
import {defaultAppearance,flyColors,flyOutfits} from '../ecosystem/appearance.mjs';
import {useRef,useLayoutEffect} from 'react';
import {useFrame} from '@react-three/fiber';
import {clear} from '../ecosystem/clearance.mjs';
import {Html} from '@react-three/drei';
export default function ConnectomeFly({fly,inspect,hideLabel=false}){
 const {color,hair,outfit}=fly.appearance??defaultAppearance;
 const palette=flyColors[color]??flyColors.classic;
 const fabric=flyOutfits[outfit]?.color;
 const body=useRef(),leftWing=useRef(),rightWing=useRef();
 const clock=useRef(null);
 useLayoutEffect(()=>{
   if(!fly.sampleTime)return;
   const offset=fly.sampleTime-performance.now();
   clock.current=clock.current===null?offset:clock.current+(offset-clock.current)*.1;
 },[fly.sampleTime]);
 const stride=useRef(0),phase=useRef(0),initialized=useRef(false),legs=useRef([]);
 useFrame((_,dt)=>{
   phase.current+=dt;
   const alpha=1-Math.exp(-dt*8);
   const p=body.current.position;
   if(!initialized.current){p.set(fly.x,fly.y,fly.z);initialized.current=true}
   const samples=fly.samples??[],time=performance.now()+(clock.current??0)-800;
   let end=samples.findIndex(sample=>sample.at>=time);
   if(end<0)end=samples.length-1;
   const next=samples[end]??fly,prev=samples[Math.max(0,end-1)]??next;
   const blend=prev===next?1:Math.max(0,Math.min(1,(time-prev.at)/(next.at-prev.at)));
   const x=prev.x+(next.x-prev.x)*blend,z=prev.z+(next.z-prev.z)*blend;
   const distance=Math.hypot(x-p.x,z-p.z);
   if(hideLabel||clear(x,z))p.set(x,prev.y+(next.y-prev.y)*blend,z);
   const turn=next.yaw-body.current.rotation.y;
   body.current.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*alpha;
   stride.current+=Math.min(.3,distance)*14;
   legs.current.forEach((leg,i)=>{if(leg)leg.rotation.x=next.movement==='Walking'?.48*Math.sin(stride.current+i*Math.PI):0;});
   const beat=next.movement==='Flying'?Math.sin(phase.current*34)*.55:.04;
   leftWing.current.rotation.z=.25+beat;rightWing.current.rotation.z=-.25-beat;
 });
 return <group ref={body} onClick={e=>{e.stopPropagation();inspect()}}>
 {fly.movement==='Driving'&&<group position={[0,-.18,0]}><mesh><boxGeometry args={[.56,.24,.98]}/><meshLambertMaterial color="#da9350"/></mesh>{[-.29,.29].flatMap(x=>[-.32,.32].map(z=><mesh key={x+','+z} position={[x,-.08,z]}><boxGeometry args={[.09,.2,.2]}/><meshLambertMaterial color="#37413e"/></mesh>))}</group>}
 {[-1,1].map((side,i)=><group key={side} ref={node=>{legs.current[i]=node}} position={[side*.09,-.07,0]}>
 <mesh position={[0,-.065,0]}><boxGeometry args={[.033,.14,.036]}/><meshLambertMaterial color="#463d35"/></mesh>
 <mesh position={[0,-.14,.037]}><boxGeometry args={[.055,.035,.11]}/><meshLambertMaterial color="#594533"/></mesh></group>)}
 <mesh scale={[.16,.15,.31]}><icosahedronGeometry args={[1,1]}/><meshLambertMaterial color={palette.body}/></mesh>
 {[-1,1].map(side=><group key={side}><mesh ref={side<0?leftWing:rightWing} position={[side*.19,.13,-.04]} scale={[.21,.035,.27]}><icosahedronGeometry args={[1,0]}/><meshLambertMaterial color={palette.wings}/></mesh><mesh position={[side*.09,.05,.2]}><sphereGeometry args={[.09,7,5]}/><meshLambertMaterial color="#ab493a"/></mesh></group>)}
 {hair==='tuft'&&<mesh position={[0,.164,.177]} scale={[.067,.071,.058]}><icosahedronGeometry args={[1,0]}/><meshLambertMaterial color="#50362f"/></mesh>}
 {hair==='quiff'&&<mesh position={[-.032,.167,.18]} rotation={[.18,0,-.45]} scale={[.09,.049,.061]}><icosahedronGeometry args={[1,0]}/><meshLambertMaterial color="#563933"/></mesh>}
 {hair==='spikes'&&[-.055,0,.055].map((x,i)=><mesh key={x} position={[x,.17+(i===1?.023:0),.18]} rotation={[.08,0,-x*5]}><coneGeometry args={[.033,.098,5]}/><meshLambertMaterial color="#563933"/></mesh>)}
 {outfit==='scarf'&&<group position={[0,.02,.118]}><mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.117,.021,5,14]}/><meshLambertMaterial color={fabric}/></mesh><mesh position={[.114,-.036,-.023]} rotation={[.15,.3,.45]}><boxGeometry args={[.036,.095,.031]}/><meshLambertMaterial color={fabric}/></mesh></group>}
 {outfit==='apron'&&<mesh position={[0,-.048,.264]} rotation={[.12,0,0]}><boxGeometry args={[.152,.121,.035]}/><meshLambertMaterial color={fabric}/></mesh>}
 {outfit==='jacket'&&<mesh position={[0,-.043,-.095]} scale={[.171,.115,.195]}><icosahedronGeometry args={[1,1]}/><meshLambertMaterial color={fabric}/></mesh>}
 {!hideLabel&&<Html position={[0,.52,0]} center zIndexRange={[9,8]}><button className="place" onClick={inspect}>{fly.name}</button></Html>}</group>;
}
