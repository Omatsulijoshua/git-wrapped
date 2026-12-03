export class HttpError extends Error{constructor(status,message){super(message);this.status=status}}
export const now=()=>new Date().toISOString();
export const id=()=>crypto.randomUUID();
export function db(env){if(!env.DB?.prepare)throw new HttpError(503,'Persistent storage is not configured.');return env.DB}
const args=values=>values.map(v=>v===undefined?null:v);
export const stmt=(env,sql,...values)=>db(env).prepare(sql).bind(...args(values));
export async function rows(env,sql,...values){const result=await stmt(env,sql,...values).all();return result.results||[]}
export const one=(env,sql,...values)=>stmt(env,sql,...values).first();
export const execute=(env,sql,...values)=>stmt(env,sql,...values).run();
export const changed=result=>result.meta?.changes??result.changes??0;
export const parse=(value,fallback=null)=>{try{return JSON.parse(value)}catch{return fallback}};
export function json(value,status=200,headers={}){return new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers}})}
export function withCookies(response,cookies=[]){for(const cookie of cookies)response.headers.append('set-cookie',cookie);return response}
export async function body(request,max=12000){const buffer=await boundedBytes(request,max);try{return JSON.parse(new TextDecoder().decode(buffer))}catch{throw new HttpError(400,'Send a valid JSON body.')}}
export async function boundedBytes(request,max){if(Number(request.headers.get('content-length'))>max)throw new HttpError(413,'This upload is too large.');const reader=request.body?.getReader();if(!reader)return new Uint8Array();const parts=[];let length=0;while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>max){await reader.cancel();throw new HttpError(413,'This upload is too large.')}parts.push(value)}const result=new Uint8Array(length);let offset=0;for(const part of parts){result.set(part,offset);offset+=part.length}return result}
export function text(value,name,max=200,required=true){if(typeof value!=='string'||value.length>max||required&&!value.trim())throw new HttpError(400,`Enter a valid ${name}.`);return value.trim()}
export function sameOrigin(request){const origin=request.headers.get('origin');if(origin!==new URL(request.url).origin)throw new HttpError(403,'This action must originate from this site.')}
export function identity(request){const userId=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email');if(!userId||!email)return null;let name=request.headers.get('oai-authenticated-user-full-name')||email;try{if(request.headers.get('oai-authenticated-user-full-name-encoding')==='percent-encoded-utf-8')name=decodeURIComponent(name)}catch{}return {id:userId.slice(0,200),email:email.toLowerCase().slice(0,320),name:name.slice(0,200)}}
export async function audit(env,actor,action,target,detail={}){await execute(env,'INSERT INTO admin_audit(id,actor_id,action,target,detail,created_at) VALUES(?,?,?,?,?,?)',id(),actor,action,target,JSON.stringify(detail).slice(0,5000),now())}
export function escapeHtml(value){return String(value).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))}
export function pagination(url){const page=Math.max(1,Math.min(100000,Number(url.searchParams.get('page'))||1)),limit=Math.max(10,Math.min(100,Number(url.searchParams.get('limit'))||25));return{page,limit,offset:(page-1)*limit,q:(url.searchParams.get('q')||'').trim().slice(0,100)}}
export function csvCell(value){let s=String(value??'');if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
export function csv(headers,data){return [headers,...data].map(row=>row.map(csvCell).join(',')).join('\r\n')}
