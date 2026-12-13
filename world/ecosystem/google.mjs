import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
export function googleOptions(env=process.env){
 const id=env.BRAINFLY_GOOGLE_CLIENT_ID,secret=env.BRAINFLY_GOOGLE_CLIENT_SECRET,redirect=env.BRAINFLY_GOOGLE_REDIRECT_URI;
 if(!id||!secret||!redirect)return null;
 try{
   const url=new URL(redirect);
   if(url.pathname!=='/api/google/callback'||url.search||url.hash||url.username||url.password)return null;
   if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))return null;
   return {id,secret,redirect,secure:url.protocol==='https:'};
 }catch{return null}
}
const cookie=(name,value,age,secure,path='/')=>`${name}=${value}; HttpOnly; Path=${path}; SameSite=Lax; Max-Age=${age}${secure?'; Secure':''}`;
export const loginCookie=(session,secure)=>cookie('bf_session',session,2592000,secure);
const token=()=>randomBytes(32).toString('base64url');
function matches(a,b){
 return typeof a==='string'&&typeof b==='string'&&a.length===43&&b.length===43&&
   /^[A-Za-z0-9_-]{43}$/.test(a)&&/^[A-Za-z0-9_-]{43}$/.test(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
}
export function beginGoogle(config){
 const state=token(),verifier=token();
 const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
 url.search=new URLSearchParams({client_id:config.id,redirect_uri:config.redirect,response_type:'code',scope:'openid',state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'}).toString();
 return {location:url.href,cookie:cookie('bf_google',state+'.'+verifier,600,config.secure,'/api/google')};
}
export const clearGoogle=config=>cookie('bf_google','',0,config.secure,'/api/google');
export async function finishGoogle(config,search,cookies){
 const values=/(?:^|;\s*)bf_google=([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{43})(?:;|$)/.exec(cookies??'');
 const state=search.get('state'),code=search.get('code');
 if(!values||!matches(state,values[1])||!code||search.has('error'))throw Error('Google sign-in was not completed');
 const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',signal:AbortSignal.timeout(10000),
   body:new URLSearchParams({client_id:config.id,client_secret:config.secret,redirect_uri:config.redirect,grant_type:'authorization_code',code,code_verifier:values[2]})});
 if(!tokenResponse.ok)throw Error('Google sign-in failed');
 const access=(await tokenResponse.json()).access_token;
 if(typeof access!=='string'||!access)throw Error('Google did not authorize this session');
 const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+access}});
 if(!profile.ok)throw Error('Could not verify Google account');
 const {sub}=await profile.json();
 if(typeof sub!=='string'||!/^[0-9]{1,64}$/.test(sub))throw Error('Missing Google account identity');
 return sub;
}
