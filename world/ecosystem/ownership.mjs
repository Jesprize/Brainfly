import {randomInt,randomBytes,createHash,timingSafeEqual} from 'node:crypto';
const hash=value=>createHash('sha256').update(value).digest();
export function ownership(db){
 db.exec('CREATE TABLE IF NOT EXISTS challenges(email TEXT PRIMARY KEY,digest BLOB,expires INTEGER,attempts INTEGER);CREATE TABLE IF NOT EXISTS accounts(email TEXT PRIMARY KEY,owner TEXT UNIQUE);CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY,owner TEXT,expires INTEGER);CREATE TABLE IF NOT EXISTS memorial(owner TEXT,fly TEXT,PRIMARY KEY(owner,fly))');
 function issue(email){
   const now=Date.now(),code=String(randomInt(100000,1000000));
   if(db.prepare('SELECT 1 FROM challenges WHERE email=? AND expires>?').get(email,now+540000))throw Error('Please wait before requesting another code');
   db.prepare('DELETE FROM challenges WHERE expires<?').run(now);
   db.prepare('INSERT OR REPLACE INTO challenges VALUES(?,?,?,0)').run(email,hash(email+code),now+600000);
   return code;
 }
 function verify(email,code,legacy){
   const row=db.prepare('SELECT * FROM challenges WHERE email=?').get(email);
   if(!row||row.expires<Date.now()||row.attempts>=5)throw Error('Code unavailable');
   db.prepare('UPDATE challenges SET attempts=attempts+1 WHERE email=?').run(email);
   if(!timingSafeEqual(hash(email+code),row.digest))throw Error('Code unavailable');
   const existing=db.prepare('SELECT owner FROM accounts WHERE email=?').get(email);
   const claimed=legacy&&db.prepare('SELECT 1 FROM accounts WHERE owner=?').get(legacy);
   const owner=existing?.owner??((legacy&&!claimed)?legacy:randomBytes(32).toString('hex'));
   const session=randomBytes(32).toString('hex');
   db.exec('BEGIN');
   try{
     db.prepare('INSERT OR IGNORE INTO accounts VALUES(?,?)').run(email,owner);
     db.prepare('DELETE FROM challenges WHERE email=?').run(email);
     db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
     db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(session).toString('hex'),owner,Date.now()+30*86400000);
     db.exec('COMMIT');
   }catch(error){db.exec('ROLLBACK');throw error}
   return session;
 }
 function google(subject,legacy){
   const account='google:'+subject;
   const existing=db.prepare('SELECT owner FROM accounts WHERE email=?').get(account);
   const claimed=legacy&&db.prepare('SELECT 1 FROM accounts WHERE owner=?').get(legacy);
   const priorFly=legacy&&db.prepare('SELECT 1 FROM owners WHERE token=?').get(legacy);
   const owner=existing?.owner??((legacy&&!claimed&&priorFly)?legacy:randomBytes(32).toString('hex'));
   const session=randomBytes(32).toString('hex');
   db.exec('BEGIN');
   try{
     db.prepare('INSERT OR IGNORE INTO accounts VALUES(?,?)').run(account,owner);
     db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
     db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(session).toString('hex'),owner,Date.now()+30*86400000);
     db.exec('COMMIT');
   }catch(error){db.exec('ROLLBACK');throw error}
   return session;
 }
 return {issue,verify,google,resolve:digest=>db.prepare('SELECT owner FROM sessions WHERE digest=? AND expires>?').get(digest,Date.now())?.owner};
}
