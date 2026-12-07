import {appearance,DESIGNS} from '../design.mjs';
import {HttpError,body,json,one,rows,execute,stmt,db,now,id,parse,changed,audit,identity,csv,pagination,text,sameOrigin} from './common.mjs';import {authorize,csrf,limit} from './security.mjs';import {overview,directory,storyList,campaigns} from './queries.mjs';import {campaign,saveCampaign,campaignAction,PLACEMENTS} from './ads.mjs';import {uploadMedia,deleteMedia} from './media.mjs';import {settings} from '../analytics/context.mjs';import {validTimezone} from '../analytics/time.mjs';import {cleanup} from './retention.mjs';
import {manageAdvertiserReport} from './advertiser-report.mjs';
export async function adminApi(request,env,rendererVersion){
 const url=new URL(request.url),parts=url.pathname.split('/').filter(Boolean),section=parts[2],target=parts[3]?decodeURIComponent(parts[3]):null,action=parts[4],method=request.method;
 if(section==='session'&&method==='GET'){
  try{const actor=await authorize(request,env);return json({authenticated:true,actor:{id:actor.id,name:actor.name,email:actor.email,role:actor.role},csrfToken:await csrf(env,actor.id),storageReady:true,rendererVersion})}catch(e){if([401,403,503].includes(e.status))return json({authenticated:false,identityPresent:!!identity(request),storageReady:e.status!==503,error:e.message,signInUrl:'/signin-with-chatgpt?return_to=%2Fadmin',signOutUrl:'/signout-with-chatgpt?return_to=%2Fadmin'});throw e}
 }
 const permission=['users','profiles','analytics'].includes(section)?'analytics':section==='stories'?'stories':['ads','placements','media'].includes(section)?'ads':['settings','appearance'].includes(section)?'settings':section==='team'?'team':section==='inquiries'?'inquiries':section==='audit'?'audit':section==='reports'?(url.searchParams.get('type')==='ads'?'ads':'export'):'read';
 const actor=await authorize(request,env,permission);if(!['GET','HEAD'].includes(method))await limit(request,env,'admin:'+actor.id,90);
 if(['overview','analytics'].includes(section)&&method==='GET')return json(await overview(env,url));
 if(['users','profiles'].includes(section)&&method==='GET'){
  if(!target)return json(await directory(env,url,section));const row=await one(env,`SELECT * FROM ${section==='users'?'users':'profiles'} WHERE id=?`,target);if(!row)throw new HttpError(404,'Record not found.');return json({record:row,stories:await storyList(env,url,section==='profiles'?target:null,section==='users'?target:null),activity:await rows(env,`SELECT day,COUNT(DISTINCT visitor_id) visitors,SUM(stories) stories,SUM(completions) completions,SUM(downloads) downloads FROM daily_activity WHERE ${section==='users'?'user_id':'profile_id'}=? GROUP BY day ORDER BY day DESC LIMIT 90`,target),aliases:section==='profiles'?await rows(env,'SELECT login,seen_at FROM profile_aliases WHERE profile_id=? ORDER BY seen_at DESC',target):[]});
 }
 if(section==='stories'&&method==='GET'){
  if(!target)return json(await storyList(env,url));const run=await one(env,'SELECT r.*,p.login,p.avatar_url FROM story_runs r JOIN profiles p ON p.id=r.profile_id WHERE r.id=?',target);if(!run)throw new HttpError(404,'Story not found.');
  if(action==='preview'){const snapshot=parse(run.snapshot,{});if(!snapshot.current)throw new HttpError(410,'This snapshot has expired under the retention policy.');await audit(env,actor.id,'story.previewed',run.id);return json({snapshot,preferences:parse(run.preferences,{}),lastScreen:run.last_screen,fidelity:run.renderer_version===rendererVersion?'Matching renderer':'Original data, current renderer',capturedAt:run.created_at,runId:run.id})}
  const {snapshot,...metadata}=run;return json({run:{...metadata,snapshotAvailable:!!parse(snapshot,{})?.current,preferences:parse(run.preferences,{})},events:(await rows(env,'SELECT kind,properties,created_at FROM events WHERE run_id=? ORDER BY created_at LIMIT 250',target)).map(e=>({...e,properties:parse(e.properties,{})}))});
 }
 if(section==='ads'){
  if(target&&action==='report'&&['GET','POST','DELETE'].includes(method))return await manageAdvertiserReport(request,env,actor,target,method);
  if(method==='GET')return json(target?await campaign(env,target):{data:await campaigns(env)});
  if(method==='POST'&&!target)return json(await saveCampaign(env,actor,await body(request,18000)),201);
  if(method==='PUT'&&target&&!action)return json(await saveCampaign(env,actor,await body(request,18000),target));
  if(method==='POST'&&target&&action)return json(await campaignAction(env,actor,target,action,await body(request)));
 }
 if(section==='media'){
  if(method==='GET')return json({data:await rows(env,'SELECT id,name,mime,width,height,size,created_at FROM media ORDER BY created_at DESC LIMIT 250')});
  if(method==='POST')return json(await uploadMedia(request,env,actor),201);if(method==='DELETE'&&target){await deleteMedia(env,actor,target);return json({ok:true})}
 }
 if(section==='placements'){
  const config=await settings(env);if(method==='GET')return json({placements:config.placements});if(method==='PUT'){const input=await body(request);if(!input.placements||Object.keys(input.placements).some(k=>!PLACEMENTS.includes(k)||typeof input.placements[k]!=='boolean'))throw new HttpError(400,'Invalid placement settings.');const placements={...config.placements,...input.placements};await execute(env,"INSERT INTO settings(key,value,updated_at) VALUES('placements',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at",JSON.stringify(placements),now());await audit(env,actor.id,'placements.updated','placements',{placements});return json({placements})}
 }
 if(section==='appearance'){
  if(method==='GET')return json(await appearance(env));
  if(method==='PUT'){
   const input=await body(request),current=await appearance(env);
   if(!DESIGNS.includes(input.design)||!Object.hasOwn(input,'revision')||Object.keys(input).some(k=>!['design','revision'].includes(k)))throw new HttpError(400,'Choose Classic or Rewind and reload the current configuration.');
   if(input.revision!==current.revision)throw new HttpError(409,'Another admin changed the design. Reload before saving.');
   const timestamp=new Date(Math.max(Date.now(),current.revision?Date.parse(current.revision)+1:0)).toISOString(),result=current.revision?await execute(env,"UPDATE settings SET value=?,updated_at=? WHERE key='landingDesign' AND updated_at=?",JSON.stringify(input.design),timestamp,current.revision):await execute(env,"INSERT OR IGNORE INTO settings(key,value,updated_at) VALUES('landingDesign',?,?)",JSON.stringify(input.design),timestamp);
   if(!changed(result))throw new HttpError(409,'Another admin changed the design. Reload before saving.');
   await audit(env,actor.id,'appearance.published','landingDesign',{from:current.design,to:input.design});
   return json(await appearance(env));
  }
 }
 if(section==='settings'){
  if(method==='GET')return json(await settings(env));
  if(method==='POST'&&target==='cleanup')return json(await cleanup(env,actor.id));
  if(method==='PUT'){const input=await body(request),current=await settings(env),allowed=['timezone','eventRetentionDays','snapshotRetentionDays','auditRetentionDays','publicRecent'];if(Object.keys(input).some(k=>!allowed.includes(k)))throw new HttpError(400,'Unknown setting.');if(input.timezone!==undefined){if(!validTimezone(input.timezone))throw new HttpError(400,'Choose a valid IANA timezone.');if(input.timezone!==current.timezone&&(await one(env,'SELECT COUNT(*) count FROM daily_activity')).count)throw new HttpError(409,'Reporting timezone is locked once tracking starts, so historical day boundaries stay consistent.');}if(input.publicRecent!==undefined&&typeof input.publicRecent!=='boolean')throw new HttpError(400,'Invalid public recent-profile setting.');for(const key of allowed.filter(k=>!['timezone','publicRecent'].includes(k)))if(input[key]!==undefined&&(!Number.isInteger(input[key])||input[key]<7||input[key]>730))throw new HttpError(400,'Retention must be between 7 and 730 days.');await db(env).batch(Object.entries(input).map(([key,value])=>stmt(env,'INSERT INTO settings(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at',key,JSON.stringify(value),now())));await audit(env,actor.id,'settings.updated','platform',input);return json(await settings(env))}
 }
 if(section==='team'){
  if(method==='GET')return json({data:await rows(env,'SELECT id,email,name,role,status,version,created_at,updated_at FROM admin_members ORDER BY created_at')});
  if(method==='POST'&&!target){const input=await body(request),email=text(input.email,'email',320).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!['analyst','ads','viewer','owner'].includes(input.role))throw new HttpError(400,'Enter a valid email and role.');if(await one(env,'SELECT id FROM admin_members WHERE email=?',email))throw new HttpError(409,'This account is already listed.');const memberId=id();await execute(env,"INSERT INTO admin_members(id,email,role,status,version,created_at,updated_at) VALUES(?,?,?,'invited',1,?,?)",memberId,email,input.role,now(),now());await audit(env,actor.id,'team.invited',memberId,{email,role:input.role});return json({ok:true})}
  if(method==='PUT'&&target){const input=await body(request);if(!['owner','analyst','ads','viewer'].includes(input.role)||!['active','disabled','invited'].includes(input.status))throw new HttpError(400,'Choose a valid role and status.');const result=await execute(env,"UPDATE admin_members SET role=?,status=?,version=version+1,updated_at=? WHERE id=? AND version=? AND (role<>'owner' OR (role=? AND ?='active') OR (SELECT COUNT(*) FROM admin_members WHERE role='owner' AND status='active')>1)",input.role,input.status,now(),target,input.version,input.role,input.status);if(!changed(result))throw new HttpError(409,'The record changed, or this would remove the last active owner.');await audit(env,actor.id,'team.updated',target,{role:input.role,status:input.status});return json({ok:true})}
 }
 if(section==='inquiries'){
  if(method==='GET')return json({data:(await rows(env,'SELECT * FROM sponsor_inquiries ORDER BY created_at DESC LIMIT 250')).map(i=>({...i,payload:parse(i.payload,{})}))});
  if(method==='PUT'&&target){const input=await body(request);if(!['new','reviewing','contacted','closed'].includes(input.status))throw new HttpError(400,'Choose a valid inquiry status.');const notes=text(input.notes||'','notes',3000,false),result=await execute(env,'UPDATE sponsor_inquiries SET status=?,notes=?,version=version+1,updated_at=? WHERE id=? AND version=?',input.status,notes,now(),target,input.version);if(!changed(result))throw new HttpError(409,'This inquiry changed. Reload before saving.');await audit(env,actor.id,'inquiry.updated',target,{status:input.status});return json({ok:true})}
 }
 if(section==='audit'&&method==='GET'){const p=pagination(url),query='%'+p.q+'%';return json({data:(await rows(env,'SELECT * FROM admin_audit WHERE action LIKE ? OR target LIKE ? ORDER BY created_at DESC LIMIT ? OFFSET ?',query,query,p.limit,p.offset)).map(r=>({...r,detail:parse(r.detail,{})})),total:(await one(env,'SELECT COUNT(*) count FROM admin_audit WHERE action LIKE ? OR target LIKE ?',query,query)).count,...p})}
 if(section==='health'&&method==='GET'){const config=await settings(env);return json({database:'connected',sessionSigning:!!env.APP_SESSION_SECRET,ownerConfigured:!!env.ADMIN_OWNER_EMAIL,rendererVersion,trackingSince:config.trackingSince,automaticRetention:!!env.RETENTION_CRON_ENABLED,storage:'Cloudflare D1 (media limited to 512 KB)',counts:await one(env,'SELECT (SELECT COUNT(*) FROM story_runs) stories,(SELECT COUNT(*) FROM events) events,(SELECT COUNT(*) FROM daily_activity) dailyRecords,(SELECT COUNT(*) FROM media) media'),notes:['Daily aggregates survive raw-event cleanup.','Recorded data and ad revisions are immutable; old renderer versions are identified in preview.']})}
 if(section==='reports'&&method==='GET'){
  const type=url.searchParams.get('type')||'profiles';let data,headers;
  if(type==='profiles'||type==='users'){const u=new URL(url);u.searchParams.set('limit','100');const result=await directory(env,u,type);data=result.data;headers=type==='profiles'?['login','first_seen','last_seen','stories','completions','active_days']:['name','email','first_seen','last_seen','stories','github_names']}
  else if(type==='stories'){const u=new URL(url);u.searchParams.set('limit','100');data=(await storyList(env,u)).data;headers=['id','login','edition','created_at','started_at','completed_at']}
  else if(type==='ads'){const p=pagination(url);data=(await campaigns(env)).slice(p.offset,p.offset+100);headers=['name','advertiser','status','impressions','clicks','starts_at','ends_at']}
  else throw new HttpError(400,'Unknown report.');await audit(env,actor.id,'report.exported',type,{rows:data.length,from:url.searchParams.get('from'),to:url.searchParams.get('to'),page:url.searchParams.get('page')||1});return new Response(csv(headers,data.map(row=>headers.map(k=>row[k]))),{headers:{'content-type':'text/csv; charset=utf-8','content-disposition':`attachment; filename="git-wrapped-${type}.csv"`,'cache-control':'no-store','x-report-limit':'100'}});
 }
 throw new HttpError(404,'Admin endpoint not found.');
}
