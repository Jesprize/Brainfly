import {treasury,transfer} from './finance.mjs';
import {anatomy,neuralStep} from './neural.mjs';

export const mealPrice=2;
export function openCafe(world){
 return world.cafe??={name:'Pip',wallet:0,ingredients:8,sales:0,prepared:0,skill:.25,
   reward:0,serviceValue:0,energy:1,progress:0,activity:'Checking the pantry',
   neurons:anatomy.cells.map(()=>0)};
}
export function serveMeal(world,fly){
 const cafe=openCafe(world),counter=world.houses[0];
 cafe.id="cafe";
 if(!cafe.staffed||cafe.closed||fly.wallet<mealPrice||counter.stock<1)return false;
 if(!transfer(world,fly,cafe,mealPrice,'Fruit bowl'))return false;counter.stock--;counter.litres+=.002;
 cafe.sales++;
 cafe.reward+=.45*(1-cafe.reward);
 cafe.serviceValue+=.08*(1-cafe.serviceValue);
 return true;
}
export function runCafe(world,dt){
 const cafe=openCafe(world),counter=world.houses[0];
 cafe.id="cafe";
 cafe.reward*=Math.exp(-dt/7);
 cafe.level??=1;cafe.waterBill??=0;cafe.powerBill??=0;
 cafe.paid??=0;
 const due=Math.floor(cafe.waterBill)+Math.floor(cafe.powerBill);
 cafe.closed=due>cafe.wallet;
 if(due&&!cafe.closed){
   world.powerReceipts=(world.powerReceipts??0)+Math.floor(cafe.powerBill);transfer(world,cafe,treasury(world),due,'Utilities');cafe.paid+=due;cafe.waterBill%=1;cafe.powerBill%=1;
 }
 if(cafe.closed||!cafe.staffed){cafe.activity=cafe.closed?'Utilities suspended':'Off shift';return}
 counter.applianceWh=(counter.applianceWh??0)+dt*3.6/3600;
 if(cafe.wallet>=50&&cafe.level<3){transfer(world,cafe,treasury(world),40,'Kitchen expansion');cafe.level++}
 const capacity=12+4*(cafe.level-1);
 const demand=Math.max(0,1-counter.stock/capacity);
 cafe.neurons=neuralStep(cafe.neurons,[demand,cafe.ingredients/16,cafe.reward,1-cafe.energy,cafe.serviceValue,cafe.skill],dt);
 const cook=demand*(1+cafe.serviceValue*.35)+cafe.neurons[0]*.25;
 const rest=(1-cafe.energy)*.85+cafe.neurons[3]*.2;
 if(cafe.ingredients>=1&&counter.stock<capacity&&cook>rest){
   cafe.activity='Preparing fruit bowls';cafe.energy=Math.max(0,cafe.energy-dt*.008);
   cafe.progress+=dt*(1+cafe.skill*.5);
   if(cafe.progress>=5){cafe.progress=0;cafe.ingredients--;cafe.waterBill+=.12;counter.applianceWh+=.08;counter.litres+=.12;counter.stock++;cafe.prepared++;cafe.skill+=.015*(1-cafe.skill)}
 }else{
   cafe.activity=cafe.energy<.65?'Taking a counter break':cafe.ingredients<1?'Waiting for market fruit':'Tending the counter';
   cafe.energy=Math.min(1,cafe.energy+dt*.018);
 }
}
