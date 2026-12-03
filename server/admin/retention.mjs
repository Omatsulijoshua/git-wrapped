import {settings} from '../analytics/context.mjs';import {db,stmt,audit,now} from './common.mjs';
export async function cleanup(env,actor='system:retention'){const config=await settings(env),cutoff=days=>new Date(Date.now()-days*86400000).toISOString();const results=await db(env).batch([
 stmt(env,'DELETE FROM events WHERE created_at<?',cutoff(config.eventRetentionDays)),
 stmt(env,"UPDATE story_runs SET snapshot='{}' WHERE created_at<? AND snapshot<>'{}'",cutoff(config.snapshotRetentionDays)),
 stmt(env,'DELETE FROM sessions WHERE last_seen<?',cutoff(90)),
 stmt(env,'DELETE FROM rate_limits WHERE expires_at<?',now()),
 stmt(env,'DELETE FROM admin_audit WHERE created_at<?',cutoff(config.auditRetentionDays))
 ]);const changed=results.map(r=>r.meta?.changes||0);await audit(env,actor,'retention.executed','platform',{changed});return{removedEvents:changed[0],expiredSnapshots:changed[1],removedSessions:changed[2],dailyHistoryPreserved:true}}
