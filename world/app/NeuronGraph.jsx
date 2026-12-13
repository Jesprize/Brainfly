'use client';
import {useState} from 'react';
import data from '../ecosystem/flywire.json';
const coords=data.cells.map((id,i)=>{
 const angle=i*2.39996,r=13+Math.sqrt(i/data.cells.length)*78;
 return [115+r*Math.cos(angle),100+r*Math.sin(angle)];
});
export default function NeuronGraph({fly}){
 const [picked,set]=useState(0);
 return <figure style={{margin:0}}><svg viewBox="0 0 230 200" aria-label="FlyWire directed connectivity with live modeled activity" style={{background:'#233633',width:'100%',borderRadius:8}}>
 {data.edges.map(([a,b,count],i)=><line key={i} x1={coords[a][0]} y1={coords[a][1]} x2={coords[b][0]} y2={coords[b][1]} stroke={a===picked?'#f8b965':b===picked?'#8bd7d6':'#9aafa2'} strokeOpacity={a===picked||b===picked?.95:.23} strokeWidth={Math.min(3,.5+Math.log1p(count)*.24)}/>)}
 {coords.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={3+fly.neurons[i]*3} fill={'hsl(48 90% '+(20+fly.neurons[i]*65)+'%)'} stroke={i===picked?'white':'#294135'} onClick={()=>set(i)}><title>{data.cells[i]} · {fly.neurons[i].toFixed(2)}</title></circle>)}
 </svg><figcaption>Brighter nodes have higher simulated activity. Tap a node for its inputs (blue) and outputs (gold).</figcaption><p>Cell {data.cells[picked]} · {fly.neurons[picked].toFixed(2)} / 1</p></figure>
}
