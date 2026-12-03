import {derive} from './stats.mjs';

const DAY=86400000;
const keyOf=date=>date.slice(5);
const round=n=>Math.round(n*10)/10;

/** Deltas deliberately avoid infinity and invented percentages for zero baselines. */
export function metricChange(current,previous){
  const delta=current-previous;
  return {current,previous,delta,direction:delta>0?'up':delta<0?'down':'flat',percent:previous>0?round(delta/previous*100):current===0?0:null,newActivity:previous===0&&current>0};
}

/** Compare the same public calendar window, rather than a partial year against 365 days. */
export function compareYears(current,previous,mode='same-period'){
  if(previous.year!==current.year-1||current.username.toLowerCase()!==previous.username.toLowerCase())throw new Error('Choose adjacent years for the same GitHub account.');
  if(!['same-period','full-year'].includes(mode))throw new Error('Unknown comparison period.');
  const currentDays=[...current.calendar].filter(d=>d.date.startsWith(current.year+'-')).sort((a,b)=>a.date.localeCompare(b.date));
  const previousDays=[...previous.calendar].filter(d=>d.date.startsWith(previous.year+'-')).sort((a,b)=>a.date.localeCompare(b.date));
  // An empty calendar is unavailable, not evidence of a year with zero activity.
  if(!currentDays.length||!previousDays.length)throw new Error('A contribution calendar is unavailable for one of these years.');
  let cutoff=mode==='same-period'?[keyOf(currentDays.at(-1).date),keyOf(previousDays.at(-1).date)].sort()[0]:'12-31';
  if(mode==='same-period'&&cutoff==='02-29'&&(!currentDays.some(d=>keyOf(d.date)==='02-29')||!previousDays.some(d=>keyOf(d.date)==='02-29')))cutoff='02-28';
  const currentWindow=currentDays.filter(d=>keyOf(d.date)<=cutoff),previousWindow=previousDays.filter(d=>keyOf(d.date)<=cutoff);
  for(const days of [currentWindow,previousWindow]){if(!days.length||keyOf(days[0].date)!=='01-01'||days.some((d,i)=>i>0&&Date.parse(d.date)-Date.parse(days[i-1].date)!==DAY))throw new Error('A calendar has missing days. Growth totals would be misleading.');}
  const now=derive({...current,languages:current.languages.map(l=>({name:l.name,size:l.size??l.percent})),calendar:currentWindow});
  const before=derive({...previous,languages:previous.languages.map(l=>({name:l.name,size:l.size??l.percent})),calendar:previousWindow});
  const metrics=[
    {key:'totalCommits',label:'Contributions',unit:''},
    {key:'activeDays',label:'Active days',unit:'days'},
    {key:'longestStreak',label:'Longest streak',unit:'days'},
  ].map(metric=>({...metric,...metricChange(now[metric.key],before[metric.key])}));
  const nowRate=now.activeDays/now.calendar.length*100,beforeRate=before.activeDays/before.calendar.length*100;
  metrics.push({key:'activeRate',label:'Days you showed up',unit:'%',...metricChange(round(nowRate),round(beforeRate)),percentagePoints:round(nowRate-beforeRate)});
  const names=[...new Set([...current.languages,...previous.languages].map(l=>l.name))];
  const languageMix=names.map(name=>({name,current:current.languages.find(l=>l.name===name)?.percent||0,previous:previous.languages.find(l=>l.name===name)?.percent||0})).sort((a,b)=>b.current-a.current||b.previous-a.previous).slice(0,7);
  return {current:now,previous:before,mode,cutoff,metrics,languageMix,partialCurrent:keyOf(currentDays.at(-1).date)!=='12-31',currentEnd:now.calendar.at(-1)?.date,previousEnd:before.calendar.at(-1)?.date};
}

/** Highlights describe observed dates in this year, never a user's first-ever commit. */
export function milestones(data){
  const calendar=[...data.calendar].filter(d=>d.date.startsWith(data.year+'-')).sort((a,b)=>a.date.localeCompare(b.date));
  const active=calendar.filter(d=>d.count>0);if(!active.length)return [];
  const first=active[0];const busiest=active.reduce((best,d)=>d.count>best.count?d:best,first);
  const result=[{id:'first',title:'First active day',date:first.date,count:first.count,description:`Your first public contribution day in ${data.year}.`},{id:'busiest',title:'Your busiest day',date:busiest.date,count:busiest.count,description:'Your highest daily contribution count this year.'}];
  let bestWeek=null;
  for(let i=6;i<calendar.length;i++){
    const week=calendar.slice(i-6,i+1);
    if(week.some((d,j)=>j>0&&Date.parse(d.date)-Date.parse(week[j-1].date)!==DAY))continue;
    const total=week.reduce((sum,d)=>sum+d.count,0);
    if(!bestWeek||total>bestWeek.count)bestWeek={id:'week',title:'Your strongest week',date:week[0].date,end:week[6].date,count:total,description:'Your best seven consecutive calendar days.'};
  }
  if(bestWeek&&bestWeek.count>0)result.push(bestWeek);
  let comeback=null;
  for(let i=1;i<active.length;i++){
    const from=active[i-1],to=active[i],gap=Math.round((Date.parse(to.date)-Date.parse(from.date))/DAY)-1;
    if(gap<7||comeback&&gap<=comeback.days)continue;
    const known=calendar.filter(d=>d.date>from.date&&d.date<to.date);
    if(known.length!==gap||known.some(d=>d.count>0))continue;
    comeback={id:'comeback',title:'Your biggest comeback',date:to.date,count:to.count,days:gap,description:`Back to public contributions after ${gap} quiet days.`};
  }
  if(comeback)result.push(comeback);
  return result;
}
