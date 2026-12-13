function plantForest(){
  let seed=418;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const trees=[];
  for(let row=0;row<17;row++){
    for(let col=0;col<23;col++){
      const x=-32+col*2.15+(random()-.5)*1.45;
      const z=-25+row*2.15+(random()-.5)*1.45;
      if(x > -21 || Math.abs(z-2)<1.6 || Math.abs(x+28)<1.4 || (x < -26 && z < -18) || (x < -28 && Math.abs(z)<4)) continue;
      if(Math.abs(z+14+2*Math.sin(x*.22))<1.9) continue;
      if(random()<.12) continue;
      trees.push({x,z,height:1.35+random()*2.35,width:.65+random()*.55,rotation:random()*6.28,conifer:random()<.55,tint:random()});
    }
  }
  return trees.filter(tree=>Math.abs(tree.x+25)>4.9 || Math.abs(tree.z+5)>4.9);
}
export const forest=plantForest();

