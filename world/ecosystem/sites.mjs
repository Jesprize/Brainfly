export const sites=[
 [-5,-4,'Crumb Café','#da9275','café',1,0], [5,-4,'Sticky Exchange','#dfa958','market',1.08,0],
 [-5,4,'Puddle Post','#77a5a2','post',.79,Math.PI], [5,4,'Bunkhouse','#a097b8','shelter',.95,Math.PI],
 [-5,-11,'Seed Library','#88afa8','research',1,0], [6,-12,'Apricot House','#e6b29c','house',.83,0],
 [11,-12,'Mint Terrace','#a0baa4','house',.73,Math.PI/2], [11,3,'Rose Cottage','#c896a0','house',.69,Math.PI/2],
 [-12,-6,'River Shelter','#b6a27d','shelter',.72,Math.PI/2],
 [8,-6,'Mayor’s Hall','#748ba9','town hall',1.35,Math.PI]
];
export const hall=sites.findIndex(s=>s[4]==='town hall');
export const hallEntrance={x:sites[hall][0],z:sites[hall][1]-3};
export const hospital=sites.push([4,13,'Clover Hospital','#94c4b0','hospital',1,Math.PI])-1;
export const showroom=sites.push([12,13,'Amber Motors','#e1a050','showroom',1.15,Math.PI])-1;
export const boulevard={west:-7,east:20,z:9,width:2};
export const carPrice=600;

export const electricityOffice=sites.push([21,4,'Electricity Office','#839f99','utility',1,0])-1;
