import {serveMeal} from './cafe.mjs';
export function counterVisit(world,f,dt){
 const c=world.cafe;
 if(c.order&&c.order.owner!==f.id)return 'Waiting in line';
 const order=c.order??={owner:f.id,elapsed:0,stage:'How much is a bowl?'};
 order.elapsed+=dt;
 if(order.elapsed<1.5)return order.stage;
 if(order.elapsed<3)return order.stage='Two coins, please';
 if(order.paid===undefined)order.paid=serveMeal(world,f);
 if(!order.paid){
   order.stage=f.wallet<2?'I need to earn more coins':'I’ll come back later';
   if(order.elapsed>=5){delete c.order;f.leaveCafe=true}
 }else{
   order.stage=order.elapsed<4.5?'Paying two coins':order.elapsed<6?'Serving a bowl':'Collecting lunch';
   if(order.elapsed>=7.5){f.hunger=Math.max(0,f.hunger-.4);delete c.order;f.leaveCafe=true;return 'Ate lunch'}
 }
 return order.stage;
}
