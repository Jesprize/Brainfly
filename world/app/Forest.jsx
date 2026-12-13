'use client';
import {useLayoutEffect,useRef} from 'react';
import {Color,Object3D} from 'three';

// Jittered planting leaves a clearing around the four occupied buildings.
import {forest} from '../ecosystem/forest.mjs';
function TreeBatch({part,trees}){
  const mesh=useRef(null);
  useLayoutEffect(()=>{
    const object=new Object3D();
    trees.forEach((tree,i)=>{
      const {x,z,height,width,rotation,tint}=tree;
      const trunk=part==='trunk';
      object.position.set(x,trunk?height*.25:height*.68,z);
      object.scale.set(trunk?.13:width,trunk?height*.5:height*(part==='pine'?1:.48),trunk?.13:width);
      object.rotation.y=rotation;
      object.updateMatrix();
      mesh.current.setMatrixAt(i,object.matrix);
      mesh.current.setColorAt(i,new Color().setHSL(trunk?.08:.24+tint*.14,trunk?.33:.28+tint*.12,trunk?.32:.28+tint*.22));
    });
    mesh.current.instanceMatrix.needsUpdate=true;
    mesh.current.instanceColor.needsUpdate=true;
    mesh.current.computeBoundingSphere();
  },[trees,part]);
  return <instancedMesh ref={mesh} args={[undefined,undefined,trees.length]}>
    {part==='trunk'?<cylinderGeometry args={[1,1,1,5]}/>:part==='pine'?<coneGeometry args={[1,1,6]}/>:<icosahedronGeometry args={[1,0]}/>}
    <meshLambertMaterial flatShading/>
  </instancedMesh>;
}
const pines=forest.filter(tree=>tree.conifer), broadleaf=forest.filter(tree=>!tree.conifer);
export default function Forest(){
  return <><TreeBatch part="trunk" trees={forest}/><TreeBatch part="pine" trees={pines}/><TreeBatch part="leaf" trees={broadleaf}/></>;
}
