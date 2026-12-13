import next from 'next';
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
const server=createServer(async(req,res)=>{
 const path=req.url?.split('?')[0];
 if(!['/api/ecosystem','/api/email'].includes(path))return handle(req,res);
 res.setHeader('Cache-Control','private, no-store');res.setHeader('Content-Type','application/json');
 try{
 let token=/\bbf_owner=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
 const sessionCookie=/\bbf_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
 const session=sessionCookie?createHash('sha256').update(sessionCookie).digest('hex'):null;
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
 const result=await requestWorker(registering?'register':'read',key,name||'Resident',{session});
 if(registering)res.setHeader('Set-Cookie','bf_owner='+token+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000'+(req.headers['x-forwarded-proto']==='https'?'; Secure':''));
 res.end(JSON.stringify(result));
 }catch(error){res.writeHead(503).end(JSON.stringify({error:error.message}))}
});
server.listen(port,'0.0.0.0');
process.once('SIGTERM',async()=>{server.close();await requestWorker('close');await worker.terminate();process.exit(0)});
