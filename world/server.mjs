import next from 'next';
import {googleOptions,beginGoogle,finishGoogle,clearGoogle,loginCookie} from './ecosystem/google.mjs';
import {parseAppearance} from './ecosystem/appearance.mjs';
import {createServer} from 'node:http';
import {Worker} from 'node:worker_threads';
import {randomBytes,createHash} from 'node:crypto';
const dev=process.argv.includes('--dev');
const port=Number(process.env.PORT||3000);
const app=next({dev,hostname:'0.0.0.0',port});
await app.prepare();
const worker=new Worker(new URL('./ecosystem/worker.mjs',import.meta.url));
const pending=new Map();let sequence=0;
worker.on('message',({id,error,result})=>{const task=pending.get(id);if(task){pending.delete(id);error?task.reject(Error(error)):task.resolve(result)}});
worker.on('error',error=>{console.error(error);process.exit(1)});
const requestWorker=(method,token,name,extra={})=>new Promise((resolve,reject)=>{
 const id=++sequence;pending.set(id,{resolve,reject});worker.postMessage({id,method,token,name,...extra});
});
const handle=app.getRequestHandler();
const emailAttempts=new Map();
const google=googleOptions();
const server=createServer(async(req,res)=>{
 const path=req.url?.split('?')[0];
 if(!['/api/ecosystem','/api/email','/api/appearance','/api/diary','/api/google/start','/api/google/callback'].includes(path))return handle(req,res);
 res.setHeader('Cache-Control','private, no-store');res.setHeader('Content-Type','application/json');
 try{
 let token=/\bbf_owner=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
 const sessionCookie=/\bbf_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
 const session=sessionCookie?createHash('sha256').update(sessionCookie).digest('hex'):null;
 if(path==='/api/google/start'||path==='/api/google/callback'){
   if(!google||req.method!=='GET'){res.writeHead(404).end();return}
   if(path.endsWith('/start')){
     const started=beginGoogle(google);
     res.writeHead(302,{Location:started.location,'Set-Cookie':started.cookie,'Referrer-Policy':'no-referrer'}).end();return;
   }
   try{
     const query=new URL(req.url,google.redirect).searchParams;
     const subject=await finishGoogle(google,query,req.headers.cookie);
     const key=token?createHash('sha256').update(token).digest('hex'):null;
     const session=await requestWorker('google',key,null,{subject});
     res.writeHead(302,{Location:'/?flyLogin=ok','Set-Cookie':[clearGoogle(google),loginCookie(session,google.secure)],'Referrer-Policy':'no-referrer'}).end();
   }catch{
     res.writeHead(302,{Location:'/?flyLogin=error','Set-Cookie':clearGoogle(google),'Referrer-Policy':'no-referrer'}).end();
   }
   return;
 }
 if(path==='/api/diary'){
   if(req.headers['x-brainfly-diary']!=='1'){res.writeHead(403).end();return}
   if(!['GET','POST'].includes(req.method)){res.writeHead(405).end();return}
   const key=token?createHash('sha256').update(token).digest('hex'):null;
   if(!key&&!session){res.writeHead(401).end(JSON.stringify({error:'Your fly’s diary is private'}));return}
   let through;
   if(req.method==='POST'){
     const raw=req.headers['x-brainfly-through'];
     if(typeof raw!=='string'||!/^[0-9]{1,14}$/.test(raw)){res.writeHead(400).end(JSON.stringify({error:'Invalid diary position'}));return}
     through=Number(raw);
   }
   const result=await requestWorker('diary',key,null,{session,through});
   if(!result){res.writeHead(403).end(JSON.stringify({error:'This session does not own a fly'}));return}
   res.end(JSON.stringify(result));return;
 }
 if(path==='/api/appearance'){
   if(req.headers['x-brainfly-appearance']!=='1'){res.writeHead(403).end();return}
   if(!['POST','GET'].includes(req.method)){res.writeHead(405).end();return}
   const key=token?createHash('sha256').update(token).digest('hex'):null;
   if(!key&&!session){res.writeHead(401).end(JSON.stringify({error:'Sign in to edit your fly'}));return}
   let appearance;
   if(req.method==='POST'){
     try{
       if(!req.headers['content-type']?.startsWith('application/json'))throw Error('Send JSON');
       let raw='',size=0;
       for await(const chunk of req){size+=chunk.length;if(size>1024)throw Error('Only built-in fly presets are allowed');raw+=chunk}
       appearance=parseAppearance(JSON.parse(raw));
     }catch(error){res.writeHead(400).end(JSON.stringify({error:error.message}));return}
   }
   const result=await requestWorker('appearance',key,null,{session,appearance});
   if(!result){res.writeHead(403).end(JSON.stringify({error:'No fly belongs to this session'}));return}
   res.end(JSON.stringify(result));return;
 }
 if(path==='/api/email'){
   if(req.method!=='POST'||req.headers['x-brainfly-register']!=='1'){res.writeHead(403).end();return}
   if(!process.env.BRAINFLY_MAIL_KEY||!process.env.BRAINFLY_MAIL_FROM)throw Error('Email delivery is unconfigured');
   let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>2048)throw Error('Request too large')}
   const {email:input,code}=JSON.parse(raw);const email=String(input).trim().toLowerCase();
   if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))throw Error('Enter a valid email');
   const address=req.socket.remoteAddress;
   const now=Date.now();
   for(const [ip,bucket] of emailAttempts)if(bucket.expires<=now)emailAttempts.delete(ip);
   const bucket=emailAttempts.get(address)??{count:0,expires:now+600000};
   if(bucket.count>=20){res.writeHead(429).end(JSON.stringify({error:'Try again later'}));return}
   bucket.count++;emailAttempts.set(address,bucket);
   if(code){
     const legacy=token?createHash('sha256').update(token).digest('hex'):null;
     const value=await requestWorker('verify',legacy,null,{email,code:String(code)});
     res.setHeader('Set-Cookie','bf_session='+value+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000'+(req.headers['x-forwarded-proto']==='https'?'; Secure':''));
   }else{
     const value=await requestWorker('issue',null,null,{email});
     const sent=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+process.env.BRAINFLY_MAIL_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.BRAINFLY_MAIL_FROM,to:[email],subject:'Your BrainFly sign-in code',text:'Your code is '+value+'. It expires in ten minutes.'})});
     if(!sent.ok)throw Error('Email delivery failed');
   }
   res.end(JSON.stringify({ok:true}));return;
 }
 const registering=req.method==='POST';
 if(registering&&req.headers['x-brainfly-register']!=='1'){res.writeHead(403).end();return}
 if(!registering&&req.method!=='GET'){res.writeHead(405).end();return}
 if(!token&&registering)token=randomBytes(32).toString('hex');
 const key=token?createHash('sha256').update(token).digest('hex'):null;
 const requested=req.headers['x-fly-name'];
 const name=requested?decodeURIComponent(requested).trim().slice(0,36):'Resident '+(key?.slice(0,5)??'');
 let initialAppearance,avatarGender;
 if(registering){
   const incoming={color:req.headers['x-fly-color']??'classic',hair:req.headers['x-fly-hair']??'none',outfit:req.headers['x-fly-outfit']??'none'};
   try{initialAppearance=parseAppearance(incoming)}
   catch(error){res.writeHead(400).end(JSON.stringify({error:error.message}));return}
   avatarGender=req.headers['x-fly-gender'];
   if((google||avatarGender!==undefined)&&!['male','female'].includes(avatarGender)){
     res.writeHead(400).end(JSON.stringify({error:'Choose male or female for your fly'}));return;
   }
 }
 const result=await requestWorker(registering?'register':'read',key,name||'Resident',{session,personality:req.headers['x-fly-personality'],initialAppearance,avatarGender});
 if(registering)res.setHeader('Set-Cookie','bf_owner='+token+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000'+(req.headers['x-forwarded-proto']==='https'?'; Secure':''));
 res.end(JSON.stringify(result));
 }catch(error){res.writeHead(503).end(JSON.stringify({error:error.message}))}
});
server.listen(port,'0.0.0.0');
process.once('SIGTERM',async()=>{server.close();await requestWorker('close');await worker.terminate();process.exit(0)});
