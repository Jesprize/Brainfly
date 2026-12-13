'use client';
import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
function Snow(){
 const points=useRef();
 const positions=useMemo(()=>Float32Array.from({length:1800},(_,i)=>i%3===1?Math.random()*16:i%3===0?Math.random()*52-34:Math.random()*39-27),[]);
 useFrame((_,dt)=>{for(let i=1;i<positions.length;i+=3){positions[i]-=dt*(.55+i%5*.12);if(positions[i]<0)positions[i]=16}points.current.geometry.attributes.position.needsUpdate=true});
 return <points ref={points}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry><pointsMaterial color="#fff" size={.09}/></points>
}
export default function DelhiSky({env}){
 const sun=env?.sun??[0,1,0],moon=env?.moon??[0,-1,0],light=env?.light??1;
 const position=d=>d.map(v=>v*48);
 return <><hemisphereLight intensity={.48+light*.85} args={['#e7f4ff','#c4a67a']}/>
 {sun[1]>-.015&&<><directionalLight position={position(sun)} intensity={.4+1.8*light}/><mesh position={position(sun)}><sphereGeometry args={[2,16,10]}/><meshBasicMaterial color="#ffdb86"/></mesh></>}
 {moon[1]>0&&<><directionalLight position={position(moon)} color="#adc7f6" intensity={.09+.2*(env?.moonLit??0)}/><mesh position={position(moon)}><sphereGeometry args={[1.4,14,8]}/><meshBasicMaterial color="#d2dded"/></mesh></>}
 {env?.weather&&Date.now()-env.weather.at<10800000&&[71,73,75,77,85,86].includes(env.weather.code)&&<Snow/>}</>
}
