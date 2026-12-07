import {HttpError,json,one,rows,execute,now,audit,parse} from './common.mjs';
import {limit} from './security.mjs';
import {settings} from '../analytics/context.mjs';

const TOKEN=/^[A-Za-z0-9_-]{40,50}$/;
const encoder=new TextEncoder();
async function tokenHash(token){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(token)))).map(x=>x.toString(16).padStart(2,'0')).join('')}
function newToken(){return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')}

export async function manageAdvertiserReport(request,env,actor,campaignId,method){
 const campaign=await one(env,'SELECT id,name,status,published_revision FROM campaigns WHERE id=?',campaignId);if(!campaign)throw new HttpError(404,'Campaign not found.');
 if(method==='GET'){const link=await one(env,'SELECT created_at FROM advertiser_report_links WHERE campaign_id=?',campaignId);return json({enabled:!!link,createdAt:link?.created_at||null})}
 if(method==='POST'){
  if(!campaign.published_revision)throw new HttpError(409,'Publish this ad before creating an advertiser report.');
  const token=newToken(),hash=await tokenHash(token),created=now();
  await execute(env,'INSERT INTO advertiser_report_links(campaign_id,token_hash,created_at,created_by) VALUES(?,?,?,?) ON CONFLICT(campaign_id) DO UPDATE SET token_hash=excluded.token_hash,created_at=excluded.created_at,created_by=excluded.created_by',campaignId,hash,created,actor.id);
  await audit(env,actor.id,'advertiser_report.created',campaignId,{});
  return json({token,createdAt:created});
 }
 if(method==='DELETE'){
  await execute(env,'DELETE FROM advertiser_report_links WHERE campaign_id=?',campaignId);
  await audit(env,actor.id,'advertiser_report.revoked',campaignId,{});
  return json({enabled:false});
 }
 throw new HttpError(405,'Method not allowed.');
}

export async function advertiserReportApi(request,env){
 const match=new URL(request.url).pathname.match(/^\/api\/advertiser-report\/([^/]+)$/);if(!match)return null;
 if(request.method!=='GET')throw new HttpError(405,'Method not allowed.');
 const token=match[1];if(!TOKEN.test(token))throw new HttpError(404,'This advertiser report is unavailable.');
 await limit(request,env,'advertiser-report',120);
 const link=await one(env,'SELECT c.id,c.name,c.advertiser,c.status,c.starts_at,c.ends_at,c.published_revision,r.payload FROM advertiser_report_links l JOIN campaigns c ON c.id=l.campaign_id LEFT JOIN creative_revisions r ON r.id=c.published_revision WHERE l.token_hash=?',await tokenHash(token));
 if(!link)throw new HttpError(404,'This advertiser report is unavailable.');
 const config=await settings(env),time=now(),cutoff=new Date(Date.now()-30*86400000).toISOString();
 const totals=await one(env,"SELECT COALESCE(SUM(CASE WHEN kind='ad_impression' THEN 1 ELSE 0 END),0) views,COALESCE(SUM(CASE WHEN kind='ad_clicked' THEN 1 ELSE 0 END),0) clicks FROM events WHERE campaign_id=? AND kind IN ('ad_impression','ad_clicked')",link.id);
 const daily=await rows(env,"SELECT substr(created_at,1,10) day,SUM(CASE WHEN kind='ad_impression' THEN 1 ELSE 0 END) views,SUM(CASE WHEN kind='ad_clicked' THEN 1 ELSE 0 END) clicks FROM events WHERE campaign_id=? AND kind IN ('ad_impression','ad_clicked') AND created_at>=? GROUP BY substr(created_at,1,10) ORDER BY day",link.id,cutoff);
 let status=link.status;if(status==='active'&&link.starts_at&&link.starts_at>time)status='scheduled';else if(status==='active'&&link.ends_at&&link.ends_at<=time)status='ended';
 const creative=parse(link.payload,{});
 return json({campaign:{name:link.name,advertiser:link.advertiser,headline:creative.headline||'',status},metrics:{views:totals?.views||0,clicks:totals?.clicks||0,ctr:totals?.views?Math.round(totals.clicks/totals.views*10000)/100:0},daily,retentionDays:config.eventRetentionDays,updatedAt:time});
}
