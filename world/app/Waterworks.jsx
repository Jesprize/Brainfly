'use client';
import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {Object3D} from 'three';

const riverX=z=>-17+1.85*Math.sin(z*.21);
export const damSite=[riverX(-6),-6];
function Beam({position,size,color,tilt=0}){
 return <mesh position={position} rotation={[tilt,0,0]}><boxGeometry args={size}/><meshLambertMaterial color={color}/></mesh>;
}
function Rotor({wheel,rotor}){
 const count=wheel?8:4;
 return <group ref={rotor}>{Array.from({length:count},(_,i)=>
 <group key={i} rotation={[0,0,i*2*Math.PI/count]}>
 <Beam position={[0,wheel?.29:.73,0]} size={[wheel?.12:.085,wheel?.58:1.46,.09]} color="#805f46"/>
 <Beam position={[wheel?0:.1,wheel?.48:1.02,0]} size={wheel?[.22,.22,.52]:[.34,.8,.09]} color={wheel?'#bc9061':'#f4deaa'}/>
 </group>)}</group>;
}
export default function Waterworks({hydro,inspect}){
 const sail=useRef(),wheel=useRef(),ripples=useRef(),phase=useRef(0),drift=useRef(0),dummy=useRef(new Object3D());
 useFrame((_,dt)=>{
   if(!hydro)return;
   const wind=hydro.wind,angle=(hydro.direction+180)*Math.PI/180;
   sail.current.rotation.z+=dt*Math.min(3.8,wind*.38);
   wheel.current.rotation.z-=dt*hydro.flow*48;
   phase.current+=dt*(hydro.flow*16+.065*wind*Math.cos(angle));
   drift.current+=dt*wind*.17;
   for(let i=0;i<60;i++){
     const pond=i>=44,obj=dummy.current;
     if(pond){
       const radius=.45+(i%5)*.36;
       const along=((drift.current+i*.79)%3.4)-1.7;
       const across=Math.sin(i*2.4)*radius;
       obj.position.set(-10+along*Math.sin(angle)+across*Math.cos(angle),.154,6+along*Math.cos(angle)-across*Math.sin(angle));
     }else{
       const z=-25+((phase.current+i*.83)%36+36)%36;
       obj.position.set(riverX(z)+.94*Math.sin(i*2.3)+.12*Math.sin(drift.current+i)*Math.sin(angle),.099,z);
     }
     obj.rotation.y=pond?angle:.15*Math.sin(i+drift.current);
     obj.scale.set(.17+(i%4)*.09,.014,.035+Math.min(.04,wind*.003));obj.updateMatrix();ripples.current.setMatrixAt(i,obj.matrix);
   }
   ripples.current.instanceMatrix.needsUpdate=true;
 });
 return <>
 <group position={[2.5,2.65,-21.85]}><Rotor rotor={sail}/></group>
 <instancedMesh ref={ripples} args={[undefined,undefined,60]} frustumCulled={false}><boxGeometry/><meshLambertMaterial color="#b9e6df"/></instancedMesh>
 <group position={[damSite[0],0,damSite[1]]} onClick={e=>{if(e.delta<5){e.stopPropagation();inspect()}}}>
 <Beam position={[0,.68,0]} size={[4.15,1.34,.52]} color="#a6afa7"/>
 <Beam position={[0,1.39,0]} size={[4.35,.14,.72]} color="#d4cbb6"/>
 <Beam position={[-.15,.73,.54]} size={[1.48,.1,1.62]} tilt={.96} color="#8fd4d3"/>
 <Beam position={[1.68,.62,.57]} size={[1.1,1.2,1.52]} color="#d1ad91"/>
 <Beam position={[1.68,1.28,.57]} size={[1.25,.16,1.65]} color="#778985"/>
 <group position={[.64,.65,.96]} rotation={[0,Math.PI/2,0]}><Rotor rotor={wheel} wheel/></group>
 <Html position={[0,2.15,0]} center zIndexRange={[8,1]}><button className="place" onClick={inspect}>River dam</button></Html>
 </group></>;
}
