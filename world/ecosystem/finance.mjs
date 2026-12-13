export function treasury(w){
 // One opening reserve per world, including worlds migrated from the older economy.
 return w.treasury??={id:'town',wallet:12000};
}
export function transfer(w,from,to,amount,purpose){
 if(!Number.isSafeInteger(amount)||amount<=0||from===to||!Number.isSafeInteger(from.wallet)||!Number.isSafeInteger(to.wallet??0)||!(from.wallet>=amount))return false;
 from.wallet-=amount;to.wallet=(to.wallet??0)+amount;
 (w.entries??=[]).push({tick:w.ticks,source:from.id,destination:to.id,amount,purpose});
 return true;
}
