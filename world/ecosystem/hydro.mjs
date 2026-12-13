// A miniature run-of-river plant. Q is in m³/s; head is in metres.
// Weather changes inflow and wind changes surface drift. Both are modelled.
export function hydroStep(world,dt,night,weather){
  const h=world.hydro??={flow:.029,head:1.25,generatedWh:0,suppliedWh:0,exportWh:0,importWh:0};
  const fresh=weather && Date.now()-weather.at<3*3600000;
  h.wind=fresh && Number.isFinite(weather.wind)?weather.wind:1.6;
  h.direction=fresh && Number.isFinite(weather.direction)?weather.direction:225;
  h.windSource=fresh && Number.isFinite(weather.wind)?'New Delhi weather':'Model breeze';
  const inflow=.029+(fresh?Math.min(.08,(weather.precipitation||0)*.004):0);
  h.flow+=(inflow-h.flow)*(1-Math.exp(-dt/60));
  h.watts=1000*9.81*h.flow*h.head*.62;
 
  const hours=dt/3600;
  let delivered=(night?32:0)*hours;
 world.streetWh+=delivered;
 for(const [index,building] of world.houses.entries()){
   const lighting=night&&(index!==0||!world.cafe?.closed)?12:0;
   const consumption=lighting*hours+(building.applianceWh??0);
   building.applianceWh=0;building.wh+=consumption;delivered+=consumption;
   if(index===0&&world.cafe)world.cafe.powerBill=(world.cafe.powerBill??0)+consumption*.4;
 }
 h.load=hours?delivered/hours:0;
 h.deliveredWh=(h.deliveredWh??0)+delivered;
 h.generatedWh+=h.watts*hours;
  h.suppliedWh+=Math.min(h.load,h.watts)*hours;
  h.exportWh+=Math.max(0,h.watts-h.load)*hours;
  h.importWh+=Math.max(0,h.load-h.watts)*hours;
  return h;
}
