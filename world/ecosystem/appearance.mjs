export const flyColors={
 classic:{label:'Classic',body:'#735037',wings:'#d4ebed'},
 orchard:{label:'Orchard green',body:'#64805a',wings:'#f3e4a7'},
 lilac:{label:'Lilac',body:'#876793',wings:'#e9d5f6'},
 sunset:{label:'Sunset orange',body:'#b76747',wings:'#f8d8af'},
 lagoon:{label:'Lagoon blue',body:'#537e8d',wings:'#c2f0ed'}
};
export const flyHair={none:{label:'No hairstyle'},tuft:{label:'Soft tuft'},quiff:{label:'Side quiff'},spikes:{label:'Little spikes'}};
export const flyOutfits={
 none:{label:'No outfit'},scarf:{label:'Berry scarf',color:'#b64963'},
 apron:{label:'Café apron',color:'#d39d60'},jacket:{label:'Meadow jacket',color:'#718b5d'},
};
export const appearancePresets={color:flyColors,hair:flyHair,outfit:flyOutfits};
export const defaultAppearance={color:'classic',hair:'none',outfit:'none'};
export function parseAppearance(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Choose a built-in fly preset');
 const keys=Object.keys(input);
 if(!keys.length)throw Error('Choose a built-in fly preset');
 const result={};
 for(const key of keys){
   if(!Object.hasOwn(appearancePresets,key)||typeof input[key]!=='string'||!Object.hasOwn(appearancePresets[key],input[key]))
     throw Error('Only built-in fly presets are allowed');
   result[key]=input[key];
 }
 return result;
}
export function ownsAppearance(fly){
 return Boolean(fly&&fly.health>0&&fly.privateOwner);
}
