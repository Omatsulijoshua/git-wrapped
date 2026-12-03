import {db,stmt,now} from '../admin/common.mjs';import {dayKey} from './time.mjs';
export async function recordEvent(env,event,timezone='Africa/Lagos'){
 const time=event.createdAt||now(),properties=JSON.stringify(event.properties||{}),day=dayKey(time,timezone),pid=event.profileId||'',dailyId=[timezone,day,event.visitorId,pid].join('|');
 const statements=[];
 if(event.visitorId)statements.push(stmt(env,`INSERT INTO daily_activity(id,day,timezone,visitor_id,user_id,profile_id,stories,completions,downloads,shares,first_at,last_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM events WHERE id=?) ON CONFLICT(id) DO UPDATE SET user_id=COALESCE(excluded.user_id,daily_activity.user_id),stories=daily_activity.stories+excluded.stories,completions=daily_activity.completions+excluded.completions,downloads=daily_activity.downloads+excluded.downloads,shares=daily_activity.shares+excluded.shares,last_at=excluded.last_at`,dailyId,day,timezone,event.visitorId,event.userId,pid,event.kind==='story_created'?1:0,event.kind==='story_completed'?1:0,event.kind==='card_downloaded'?1:0,['share_link_copied','share_destination_opened'].includes(event.kind)?1:0,time,time,event.id));
 statements.push(stmt(env,'INSERT OR IGNORE INTO events(id,kind,visitor_id,session_id,user_id,profile_id,run_id,campaign_id,delivery_id,properties,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',event.id,event.kind,event.visitorId,event.sessionId,event.userId,event.profileId,event.runId,event.campaignId,event.deliveryId,properties,time));
 return db(env).batch(statements);
}
