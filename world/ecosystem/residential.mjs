export const terrainBounds={minX:-34,maxX:68,minZ:-27,maxZ:21};
export const residentialLanes={entryX:37,innerX:66,entryZ:9,northZ:-9.5,southZ:7.5};
export const residentialPlots=Array.from({length:24},(_,i)=>({
 id:'meadow-'+(i+1),
 x:41+(i%6)*4.2,
 z:[-13,-6,4,11][Math.floor(i/6)]
}));
export function nextResidentialPlot(existing){
 return residentialPlots.find(p=>!existing.some(q=>q.id===p.id||(q.x===p.x&&q.z===p.z)));
}
