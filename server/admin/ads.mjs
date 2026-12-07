import {HttpError,rows,one,execute,stmt,db,now,id,parse,text,changed,audit} from './common.mjs';
export const PLACEMENTS=['story_interstitial','landing_sponsors','card_credit','legacy_story_interstitial'];
export function validateCreative(input){
  const headline=text(input.headline,'headline',80),description=text(input.description,'description',220),advertiser=text(input.advertiser,'advertiser',60),ctaText=text(input.ctaText,'button text',30);
  let destination;try{destination=new URL(input.destinationUrl)}catch{throw new HttpError(400,'Enter a valid HTTPS destination.')}
  if(destination.protocol!=='https:'||destination.username||destination.password||!destination.hostname.includes('.')||/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(destination.hostname)||/\.(local|internal)$/.test(destination.hostname))throw new HttpError(400,'Use a public HTTPS destination without embedded credentials.');
  const placements=Array.isArray(input.placements)?[...new Set(input.placements)]:[];if(!placements.length||placements.some(p=>!PLACEMENTS.includes(p)))throw new HttpError(400,'Choose at least one supported placement.');
  const editions=Array.isArray(input.editions)?[...new Set(input.editions.map(Number))]:[2026];if(!editions.length||editions.some(y=>![2024,2025,2026].includes(y)))throw new HttpError(400,'Choose supported editions.');
  const backgroundColor=input.backgroundColor||'#0B0B0B',accentColor=input.accentColor||'#D4FF3F';if(!/^#[0-9a-fA-F]{6}$/.test(backgroundColor)||!/^#[0-9a-fA-F]{6}$/.test(accentColor))throw new HttpError(400,'Choose valid colors.');
  const number=(value,fallback,min,max,name)=>{const n=value===undefined?fallback:Number(value);if(!Number.isInteger(n)||n<min||n>max)throw new HttpError(400,`Invalid ${name}.`);return n};
  const durationSeconds=number(input.durationSeconds,10,5,20,'ad duration'),skipAfterSeconds=number(input.skipAfterSeconds,durationSeconds,0,durationSeconds,'skip time');
  const startsAt=input.startsAt?new Date(input.startsAt).toISOString():null,endsAt=input.endsAt?new Date(input.endsAt).toISOString():null;if(startsAt&&endsAt&&startsAt>=endsAt)throw new HttpError(400,'The end time must follow the start time.');
  return{headline,description,advertiser,ctaText,destinationUrl:destination.href,tagline:text(input.tagline||'','tagline',100,false),mediaId:input.mediaId?text(input.mediaId,'media ID',50):null,placements,editions,backgroundColor,accentColor,durationSeconds,skipAfterSeconds,priority:number(input.priority,0,0,100,'priority'),weight:number(input.weight,1,1,100,'rotation weight'),frequencyCap:number(input.frequencyCap,5,1,100,'24-hour delivery cap'),startsAt,endsAt};
}
export async function saveCampaign(env,actor,input,campaignId=null){
  const name=text(input.name,'campaign name',100),creative=validateCreative(input.creative);if(creative.mediaId&&!await one(env,'SELECT id FROM media WHERE id=?',creative.mediaId))throw new HttpError(400,'Choose an existing media asset.');const time=now();
  if(campaignId){const result=await execute(env,'UPDATE campaigns SET name=?,advertiser=?,draft=?,version=version+1,updated_at=? WHERE id=? AND version=?',name,creative.advertiser,JSON.stringify(creative),time,campaignId,input.version);if(!changed(result))throw new HttpError(409,'This campaign changed in another session. Reload before saving.');}
  else{campaignId=id();await execute(env,"INSERT INTO campaigns(id,name,advertiser,status,draft,version,created_at,updated_at) VALUES(?,?,?,'draft',?,1,?,?)",campaignId,name,creative.advertiser,JSON.stringify(creative),time,time)}
  await audit(env,actor.id,'campaign.draft_saved',campaignId,{name});return campaign(env,campaignId);
}
export async function campaign(env,campaignId){const c=await one(env,'SELECT * FROM campaigns WHERE id=?',campaignId);if(!c)throw new HttpError(404,'Campaign not found.');return{...c,draft:parse(c.draft,{}),revisions:(await rows(env,'SELECT id,payload,created_by,created_at FROM creative_revisions WHERE campaign_id=? ORDER BY created_at DESC',campaignId)).map(r=>({...r,payload:parse(r.payload,{})}))}}
export async function campaignAction(env,actor,campaignId,action,input){
  const current=await campaign(env,campaignId);if(input.version!==current.version)throw new HttpError(409,'This campaign changed. Reload to see its latest version.');
  if(action==='publish'||action==='rollback'){
    let creative=current.draft;if(action==='rollback'){const revision=current.revisions.find(r=>r.id===input.revisionId);if(!revision)throw new HttpError(404,'Creative revision not found.');creative=revision.payload}creative=validateCreative(creative);
    if(creative.mediaId&&!await one(env,'SELECT id FROM media WHERE id=?',creative.mediaId))throw new HttpError(400,'This revision references missing media.');
    const revisionId=id(),time=now();const results=await db(env).batch([
      stmt(env,'INSERT INTO creative_revisions(id,campaign_id,payload,created_by,created_at) SELECT ?,id,?,?,? FROM campaigns WHERE id=? AND version=?',revisionId,JSON.stringify(creative),actor.id,time,campaignId,current.version),
      stmt(env,"UPDATE campaigns SET published_revision=?,status='active',priority=?,weight=?,starts_at=?,ends_at=?,version=version+1,updated_at=? WHERE id=? AND version=?",revisionId,creative.priority,creative.weight,creative.startsAt,creative.endsAt,time,campaignId,current.version)
    ]);if(!changed(results[1]))throw new HttpError(409,'This campaign changed. Reload before publishing.');
    await audit(env,actor.id,'campaign.'+action,campaignId,{revisionId});
  }else{
    const status={pause:'paused',resume:'active',archive:'archived'}[action];if(!status)throw new HttpError(400,'Unknown campaign action.');if(action==='resume'&&!current.published_revision)throw new HttpError(400,'Publish a creative before resuming.');const result=await execute(env,'UPDATE campaigns SET status=?,version=version+1,updated_at=? WHERE id=? AND version=?',status,now(),campaignId,current.version);if(!changed(result))throw new HttpError(409,'This campaign changed. Reload before continuing.');await audit(env,actor.id,'campaign.'+action,campaignId,{status});
  }return campaign(env,campaignId);
}
export async function chooseAd(env,ctx,placement,edition,runId=null){
  if(!ctx.config.placements?.[placement])return null;const time=now(),candidates=await rows(env,"SELECT c.*,r.payload FROM campaigns c JOIN creative_revisions r ON r.id=c.published_revision WHERE c.status='active' AND (c.starts_at IS NULL OR c.starts_at<=?) AND (c.ends_at IS NULL OR c.ends_at>?) ORDER BY c.priority DESC,c.id",time,time),eligible=[];
  for(const candidate of candidates){const creative=parse(candidate.payload,{});if(!creative.placements?.includes(placement)||!creative.editions?.includes(edition))continue;const count=await one(env,'SELECT COUNT(*) AS count FROM ad_deliveries WHERE visitor_id=? AND campaign_id=? AND created_at>=?',ctx.visitorId,candidate.id,new Date(Date.now()-86400000).toISOString());if(count.count>=creative.frequencyCap)continue;eligible.push({...candidate,creative})}
  if(!eligible.length)return null;
  const priority=eligible[0].priority,pool=eligible.filter(c=>c.priority===priority),poolIds=new Set(pool.map(c=>c.id));

  // A visitor advances through the current pool only after an ad impression is recorded.
  // Reset the local cycle whenever every eligible campaign has been seen once.
  const history=await rows(env,"SELECT d.campaign_id FROM events e JOIN ad_deliveries d ON d.id=e.delivery_id WHERE e.kind='ad_impression' AND e.visitor_id=? AND d.placement=? ORDER BY e.created_at,e.id",ctx.visitorId,placement),seen=new Set();
  for(const item of history){if(!poolIds.has(item.campaign_id))continue;seen.add(item.campaign_id);if(seen.size===pool.length)seen.clear()}
  let poolForVisitor=pool.filter(c=>!seen.has(c.id));if(!poolForVisitor.length)poolForVisitor=pool;

  // Keep campaign shares close to their configured weights. The default weight of 1
  // gives equal rotation; weighting is applied only among ads still due for this visitor.
  const totals=await rows(env,"SELECT d.campaign_id,COUNT(*) AS impressions FROM ad_deliveries d JOIN events e ON e.delivery_id=d.id AND e.kind='ad_impression' WHERE d.placement=? GROUP BY d.campaign_id",placement),counts=new Map(totals.map(item=>[item.campaign_id,item.impressions]));
  const lowestShare=Math.min(...poolForVisitor.map(c=>(counts.get(c.id)||0)/Math.max(1,c.weight))),sharePool=poolForVisitor.filter(c=>(counts.get(c.id)||0)/Math.max(1,c.weight)===lowestShare);
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ctx.visitorId+':'+(runId||ctx.sessionId)+':'+placement))),ticket=((hash[0]*256+hash[1])/65536)*sharePool.length,selected=sharePool[Math.min(sharePool.length-1,Math.floor(ticket))];
  const deliveryId=id();await execute(env,'INSERT INTO ad_deliveries(id,campaign_id,revision_id,placement,visitor_id,run_id,created_at) VALUES(?,?,?,?,?,?,?)',deliveryId,selected.id,selected.published_revision,placement,ctx.visitorId,runId,time);
  return{...selected.creative,campaignId:selected.id,revisionId:selected.published_revision,deliveryId,placement,mediaUrl:selected.creative.mediaId?'/api/media/'+selected.creative.mediaId:null,clickUrl:'/api/ads/click/'+deliveryId};
}
export async function deliveryActive(env,deliveryId){const delivery=await one(env,'SELECT d.*,c.status,c.starts_at,c.ends_at FROM ad_deliveries d JOIN campaigns c ON c.id=d.campaign_id WHERE d.id=?',deliveryId);return delivery&&delivery.status==='active'&&(!delivery.starts_at||delivery.starts_at<=now())&&(!delivery.ends_at||delivery.ends_at>now())?delivery:null}
