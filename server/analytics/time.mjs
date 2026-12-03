const DAY=86400000;
export function validTimezone(zone){try{new Intl.DateTimeFormat('en-US',{timeZone:zone}).format();return true}catch{return false}}
export function dayKey(instant,zone='Africa/Lagos'){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(instant));const get=type=>parts.find(p=>p.type===type).value;return `${get('year')}-${get('month')}-${get('day')}`}
export function addDay(day,n=1){return new Date(Date.parse(day+'T12:00:00Z')+n*DAY).toISOString().slice(0,10)}
export function localToUtc(day,time='00:00',zone='Africa/Lagos'){
  const [year,month,date]=day.split('-').map(Number),[hour,minute]=time.split(':').map(Number),target=Date.UTC(year,month-1,date,hour,minute);let candidate=target;
  for(let i=0;i<4;i++){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(candidate));const p=type=>Number(parts.find(x=>x.type===type)?.value||0);const rendered=Date.UTC(p('year'),p('month')-1,p('day'),p('hour'),p('minute'),p('second'));const diff=target-rendered;if(!diff)break;candidate+=diff}return new Date(candidate).toISOString();
}
export function range(url,zone='Africa/Lagos'){
  const today=dayKey(Date.now(),zone),from=url.searchParams.get('from')||addDay(today,-29),to=url.searchParams.get('to')||today;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||!Number.isFinite(Date.parse(from))||!Number.isFinite(Date.parse(to))||new Date(from).toISOString().slice(0,10)!==from||new Date(to).toISOString().slice(0,10)!==to||from>to||(Date.parse(to)-Date.parse(from))/DAY>365)throw Object.assign(new Error('Choose a valid date range of at most 366 days.'),{status:400});
  const days=[];for(let d=from;d<=to;d=addDay(d)){days.push({day:d,start:localToUtc(d,'00:00',zone),end:localToUtc(addDay(d),'00:00',zone)})}return{from,to,zone,start:days[0].start,end:days.at(-1).end,days};
}
