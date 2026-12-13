export const flyColors={
 classic:{label:'Classic',body:'#735037',wings:'#d4ebed'},
 orchard:{label:'Orchard green',body:'#64805a',wings:'#f3e4a7'},
 lilac:{label:'Lilac',body:'#876793',wings:'#e9d5f6'},
 sunset:{label:'Sunset orange',body:'#b76747',wings:'#f8d8af'},
 lagoon:{label:'Lagoon blue',body:'#537e8d',wings:'#c2f0ed'}
};
export function parseAppearance(input){
 if(!input||typeof input!=='object')throw Error('Missing appearance');
 const result={};
 if(Object.hasOwn(input,'color')){
   if(typeof input.color!=='string'||!Object.hasOwn(flyColors,input.color))throw Error('Choose a fly color');
   result.color=input.color;
 }
 if(Object.hasOwn(input,'portrait')){
   if(input.portrait===null)result.portrait=null;
   else{
     const encoded=typeof input.portrait==='string'&&/^data:image\/png;base64,([A-Za-z0-9+/=]{1,210000})$/.exec(input.portrait)?.[1];
     if(!encoded||encoded.length%4!==0)throw Error('Choose a small PNG profile picture');
     const png=Buffer.from(encoded,'base64');
     if(png.length<57||png.toString('base64')!==encoded||png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||
        png.readUInt32BE(8)!==13||png.toString('ascii',12,16)!=='IHDR'||png.readUInt32BE(16)!==192||png.readUInt32BE(20)!==192||
        png.subarray(-12).toString('hex')!=='0000000049454e44ae426082')
       throw Error('Choose a valid 192 × 192 PNG portrait');
     result.portrait=encoded;
   }
 }
 if(!Object.keys(result).length)throw Error('Nothing to update');
 return result;
}
export function ownsAppearance(fly){
 return Boolean(fly&&fly.health>0&&fly.privateOwner);
}
