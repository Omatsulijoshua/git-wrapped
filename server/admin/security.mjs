import {HttpError,identity,one,execute,stmt,db,changed,now,id,sameOrigin,audit} from './common.mjs';
const encoder=new TextEncoder();
async function key(env){if(!env.APP_SESSION_SECRET||env.APP_SESSION_SECRET.length<32)throw new HttpError(503,'Session signing is not configured.');return crypto.subtle.importKey('raw',encoder.encode(env.APP_SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
const base64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
function unbase64(value){try{return Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))}catch{return new Uint8Array()}}
export async function sign(env,value){return base64(await crypto.subtle.sign('HMAC',await key(env),encoder.encode(value)))}
export async function verify(env,value,signature){return crypto.subtle.verify('HMAC',await key(env),unbase64(signature),encoder.encode(value))}
export function cookies(request){return Object.fromEntries((request.headers.get('cookie')||'').split(';').map(x=>{const p=x.indexOf('=');return p<0?[]:[x.slice(0,p).trim(),x.slice(p+1)]}).filter(x=>x.length===2))}
export async function readCookie(env,raw){if(!raw)return null;const [value,expiry,signature,...rest]=raw.split('.');if(rest.length||!/^[a-f0-9-]{36}$/.test(value)||!/^\d+$/.test(expiry)||Number(expiry)<Date.now()/1000)return null;if(!await verify(env,value+'.'+expiry,signature||''))return null;return value}
export async function makeCookie(env,request,name,value,age){const expiry=Math.floor(Date.now()/1000)+age,signature=await sign(env,value+'.'+expiry);return `${name}=${value}.${expiry}.${signature}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${new URL(request.url).protocol==='https:'?'; Secure':''}`}
export async function csrf(env,userId){const timestamp=String(Date.now());return timestamp+'.'+await sign(env,'csrf:'+userId+':'+timestamp)}
export async function authorize(request,env,permission='read'){
  const person=identity(request);if(!person)throw new HttpError(401,'Sign in to access administration.');
  let member=await one(env,'SELECT * FROM admin_members WHERE id=?',person.id);
  if(!member&&env.ADMIN_OWNER_EMAIL?.toLowerCase()===person.email)member=await one(env,"SELECT * FROM admin_members WHERE email=? AND role='owner' AND status='active'",person.email);
  if(!member){const invited=await one(env,"SELECT * FROM admin_members WHERE email=? AND status='invited'",person.email);if(invited){await execute(env,"UPDATE admin_members SET id=?,name=?,status='active',updated_at=? WHERE id=? AND status='invited'",person.id,person.name,now(),invited.id);member=await one(env,'SELECT * FROM admin_members WHERE id=?',person.id)}}
  if(!member&&env.ADMIN_OWNER_EMAIL?.toLowerCase()===person.email){
    await db(env).batch([
      stmt(env,"INSERT OR IGNORE INTO admin_members(id,email,name,role,status,version,created_at,updated_at) SELECT ?,?,?,'owner','active',1,?,? WHERE NOT EXISTS(SELECT 1 FROM settings WHERE key='owner_bootstrapped') AND NOT EXISTS(SELECT 1 FROM admin_members WHERE role='owner' AND status='active')",person.id,person.email,person.name,now(),now()),
      stmt(env,"INSERT OR IGNORE INTO settings(key,value,updated_at) SELECT 'owner_bootstrapped','true',? WHERE EXISTS(SELECT 1 FROM admin_members WHERE role='owner' AND status='active')",now())
    ]);member=await one(env,'SELECT * FROM admin_members WHERE id=?',person.id);
  }
  if(!member||member.status!=='active')throw new HttpError(403,'This account does not have admin access.');
  const permissions={owner:['read','analytics','stories','ads','export','settings','team','inquiries','audit'],analyst:['read','analytics','stories','export'],ads:['read','ads'],viewer:['read']};
  if(!(permissions[member.role]||[]).includes(permission))throw new HttpError(403,'Your role cannot perform this action.');
  if(!['GET','HEAD'].includes(request.method)){
    sameOrigin(request);const token=request.headers.get('x-csrf-token')||'',parts=token.split('.');if(parts.length!==2||!/^\d+$/.test(parts[0])||Date.now()-Number(parts[0])>7200000||Number(parts[0])>Date.now()+60000||!await verify(env,'csrf:'+person.id+':'+parts[0],parts[1]))throw new HttpError(403,'Your session needs refreshing. Reload the dashboard.');
  }
  return {...person,role:member.role,member};
}
export async function limit(request,env,bucket,max=60){const raw=request.headers.get('cf-connecting-ip')||request.headers.get('cookie')||'local';const minute=Math.floor(Date.now()/60000),key='rate:'+bucket+':'+minute+':'+await sign(env,raw.slice(0,2000));await execute(env,'INSERT INTO rate_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1',key,new Date(Date.now()+120000).toISOString());const current=await one(env,'SELECT count FROM rate_limits WHERE key=?',key);if(current.count>max)throw new HttpError(429,'Too many requests. Please try again shortly.')}
