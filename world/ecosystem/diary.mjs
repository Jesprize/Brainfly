const highlights={
 arrival:'Arrival',work:'First wage',food:'First meal or forage',craft:'First build',shelter:'First overnight rest',
 encounter:'First encounter',cooperation:'First shared meal',land:'First request to the mayor',
 purchase:'First purchase',family:'First offspring',migration:'First move'
};
export function recordDiary(f,kind,text,now=Date.now()){
 if(!f.privateOwner||!Object.hasOwn(highlights,kind))return;
 const diary=f.diary??={lastRead:0,sequence:0,entries:[],firsts:{}};
 if(diary.entries.at(-1)?.text===text&&now-diary.entries.at(-1).at<60000)return;
 const event={id:++diary.sequence,kind,text,at:now};
 diary.entries.push(event);
 diary.firsts[kind]??=event;
 if(diary.entries.length>120)diary.entries.shift();
}
export function readDiary(f){
 const diary=f.diary??{lastRead:0,sequence:0,entries:[],firsts:{}};
 const recent=diary.entries.filter(e=>e.id>diary.lastRead);
 const clue=f.wantsCar&&!f.car?{
   text:`Your fly has ${Math.floor(f.wallet??0)} coins. A car at Amber Motors costs 600.`
 }:null;
 return {entries:diary.entries.slice(-24).reverse(),newEntries:recent.slice(-6).reverse(),
   unseen:recent.length,through:diary.sequence,clue,firsts:Object.values(diary.firsts).map(e=>({...e,label:highlights[e.kind]}))};
}
export function markDiary(f,through){
 if(f.diary&&Number.isSafeInteger(through)&&through>=0)
   f.diary.lastRead=Math.max(f.diary.lastRead,Math.min(through,f.diary.sequence));
}
