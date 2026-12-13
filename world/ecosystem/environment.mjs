import SunCalc from 'suncalc';
const latitude=28.6139, longitude=77.209;
const local=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'});
export function delhi(now=new Date()){
  const times=SunCalc.getTimes(now,latitude,longitude);
  const solar=SunCalc.getPosition(now,latitude,longitude), lunar=SunCalc.getMoonPosition(now,latitude,longitude);
  const altitude=solar.altitude;
  const direction=p=>[-Math.sin(p.azimuth)*Math.cos(p.altitude),Math.sin(p.altitude),Math.cos(p.azimuth)*Math.cos(p.altitude)];
  const month=new Date(now.getTime()+19800000).getUTCMonth();
  return {sun:direction(solar),moon:direction(lunar),moonLit:SunCalc.getMoonIllumination(now).fraction,sunPower:Math.max(0,Math.sin(altitude)),clock:local.format(now),sunrise:local.format(times.sunrise),sunset:local.format(times.sunset),
    night:altitude < -.0145,light:Math.max(0,Math.min(1,(altitude+.11)/.4)),
    season:['Winter','Winter','Spring','Spring','Summer','Summer','Monsoon','Monsoon','Monsoon','Autumn','Autumn','Winter'][month]};
}
export async function weather(){
  const url='https://api.open-meteo.com/v1/forecast?latitude=28.6139&longitude=77.209&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,precipitation&wind_speed_unit=ms&timeformat=unixtime';
  const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Weather service unavailable');
  const {current}=await response.json();
  if(!Number.isFinite(current?.temperature_2m)||!Number.isFinite(current?.time))throw Error('Missing weather reading');
  return {wind:current.wind_speed_10m,direction:current.wind_direction_10m,precipitation:current.precipitation,temperature:current.temperature_2m,code:current.weather_code,at:current.time*1000};
}
