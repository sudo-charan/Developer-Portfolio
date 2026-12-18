const dayKey = date => new Date(date).toISOString().slice(0,10)
export function contactTrend(messages, now = new Date(), days = 14) {
  const result = Array.from({length:days},(_,index)=>({date:dayKey(now.getTime()-(days-index-1)*86400000),count:0}))
  const byDay = new Map(result.map(entry=>[entry.date,entry]))
  for (const message of messages || []) {
    const timestamp=message.createdAt?.toDate?.() || (typeof message.createdAt?.seconds==='number'?new Date(message.createdAt.seconds*1000):null)
    if(timestamp && Number.isFinite(timestamp.getTime())) {const item=byDay.get(dayKey(timestamp));if(item)item.count++}
  }
  return result
}
const count = value => Number.isSafeInteger(value) && value >= 0
export function validateAnalyticsReport(report) {
  if (report?.version!==1 || !Array.isArray(report.days) || report.days.length<1 || report.days.length>365 || !Array.isArray(report.projects) || report.projects.length>200 || !count(report.resumeClicks)) throw new Error('Invalid aggregate analytics report.')
  const days=new Set(),projects=new Set()
  for(const item of report.days){
    if(typeof item?.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(item.date)||!Number.isFinite(Date.parse(item.date))||dayKey(Date.parse(item.date))!==item.date||!count(item.views)||days.has(item.date))throw new Error('Invalid or duplicate day in report.')
    days.add(item.date)
  }
  for(const item of report.projects){
    if(typeof item?.name!=='string'||!item.name.trim()||item.name.length>120||!count(item.clicks)||projects.has(item.name))throw new Error('Invalid or duplicate project in report.')
    projects.add(item.name)
  }
  return {days:report.days.map(({date,views})=>({date,views})).sort((a,b)=>a.date.localeCompare(b.date)),projects:report.projects.map(({name,clicks})=>({name,clicks})).sort((a,b)=>b.clicks-a.clicks),resumeClicks:report.resumeClicks}
}
