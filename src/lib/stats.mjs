export const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export const COLORS=['#D4FF3F','#39D353','#FF4FB0','#C9B3FF','#FF6A1F','#2E3BFF'];
export const POWER_LEVELS=[
 {name:'God Mode',min:9000},
 {name:'Super Saiyan',min:4000},
 {name:'Sage Mode',min:2000},
 {name:'Elite Class',min:1000},
 {name:'Ninja',min:500},
 {name:'Adventurer',min:100},
 {name:'Rookie',min:0},
];
export const getPowerLevel=total=>POWER_LEVELS.find(level=>total>=level.min)?.name||'Rookie';
export function languages(list=[]){const sorted=[...list].filter(x=>x.size>0).sort((a,b)=>b.size-a.size).slice(0,5);let sum=sorted.reduce((s,x)=>s+x.size,0);if(!sum)return[];const a=sorted.filter((x,i)=>i===0||x.size/sum>=.01);sum=a.reduce((s,x)=>s+x.size,0);const exact=a.map(x=>x.size/sum*100),percent=exact.map(Math.floor);let remain=100-percent.reduce((s,x)=>s+x,0);for(const {i} of exact.map((x,i)=>({i,r:x-Math.floor(x)})).sort((a,b)=>b.r-a.r)){if(remain-->0)percent[i]++}return a.map((x,i)=>({name:x.name,percent:percent[i]}))}
export function derive(raw){const calendar=[...raw.calendar].sort((a,b)=>a.date.localeCompare(b.date));const monthly=Array(12).fill(0),weekday=Array(7).fill(0);let total=0,activeDays=0,run=0,best=0,first=null,start=null,end=null,prev=null;for(const d of calendar){total+=d.count;monthly[Number(d.date.slice(5,7))-1]+=d.count;weekday[d.weekday]+=d.count;if(d.count>0){activeDays++;if(prev&&Date.parse(d.date)-Date.parse(prev)!==86400000)run=0;if(!run)first=d.date;run++;if(run>best){best=run;start=first;end=d.date}}else run=0;prev=d.date}const month=monthly.indexOf(Math.max(...monthly)),day=weekday.indexOf(Math.max(...weekday));const rank=total>=5000?.5:total>=2000?1:total>=1000?2:total>=500?5:total>=200?20:total>=50?50:80;return {...raw,firstName:(raw.name||raw.username).trim().split(/\s+/)[0],totalCommits:total,activeDays,longestStreak:best,streakStart:start,streakEnd:end,monthly,weekday,bestMonth:{index:month,name:MONTHS[month],commits:monthly[month]},bestDay:{index:day,name:DAYS[day],commits:weekday[day]},commitsPerDay:Math.round(total/Math.max(1,calendar.length)*10)/10,languages:languages(raw.languages),rank:`Top ${rank}%`,rankPercent:rank,power:getPowerLevel(total)}}
export function score(a,b){let left=0,right=0;for(const key of ['totalCommits','longestStreak','activeDays','stars']){if(a[key]>b[key])left++;if(b[key]>a[key])right++}return{left,right,winner:left>right?a.username:right>left?b.username:null}}
export const fmt=n=>Number(n||0).toLocaleString('en-US');
export const shortDate=d=>d?new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'—';
