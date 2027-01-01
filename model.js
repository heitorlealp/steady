import {DAY,uid,validDate,validTime} from "./storage.js";
export const PRESETS=[
  {name:"Açúcar refinado",icon:"🍬",color:"#5BA8F2"},
  {name:"Refrigerante",icon:"🥤",color:"#52C891"},
  {name:"Fast food",icon:"🍔",color:"#E9AB57"}
];
export const COLORS=["#55BEC9","#5BA8F2","#AD8CE8","#E080A9","#EA8C77","#E9AB57","#52C891"];
export const elapsed=(h,now=Date.now())=>Math.max(0,now-h.startedAt);
const pad=v=>String(v).padStart(2,"0");
export function localDateKey(date=new Date()){
  return [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join("-");
}
export function localTimeKey(date=new Date()){return pad(date.getHours())+":"+pad(date.getMinutes());}
export function parseLocalDateTime(date,time){
  if(!validDate(date)||!validTime(time))throw new Error("Escolha uma data e hora válidas.");
  const d=new Date(date+"T"+time+":00");
  if(!Number.isFinite(d.getTime())||localDateKey(d)!==date||localTimeKey(d)!==time)throw new Error("Essa data ou hora não existe no seu fuso horário.");
  return d.getTime();
}
export function validateStart(at,{now=Date.now(),min=0}={}){
  if(!Number.isSafeInteger(at)||at<min)throw new Error("A data escolhida é anterior ao período permitido.");
  if(at>now)throw new Error("A data não pode estar no futuro.");
  return at;
}
export function newHabit(fields,now=Date.now()){
  const at=validateStart(fields.startedAt??now,{now});
  return {...fields,id:uid(),createdAt:now,startedAt:at,initialGoalDays:fields.goalDays,
    history:[],checkins:[],best_streak:0,recordNotified:false};
}
export function editHabit(h,fields,now=Date.now()){
  const at=validateStart(fields.startedAt??h.startedAt,{now,min:h.history.at(-1)?.end??0});
  return {...h,...fields,startedAt:at,checkins:h.checkins.filter(d=>d>=localDateKey(new Date(at))),
    recordNotified:at===h.startedAt?h.recordNotified:false};
}
export function splitDuration(ms){
  let s=Math.floor(Math.max(ms,0)/1000);
  const days=Math.floor(s/86400);s%=86400;
  const hours=Math.floor(s/3600);s%=3600;
  const minutes=Math.floor(s/60);
  return {days,hours,minutes,seconds:s%60};
}
// Um ano representa 365 dias completos de duração, não aniversário civil.
export function hybridDuration(ms,{detail=false}={}){
  const {days,hours,minutes,seconds}=splitDuration(ms);
  if(days>=365){
    const years=Math.floor(days/365),rest=days%365;
    const yearText=years+(years===1?" ano":" anos");
    const dayText=rest?(" e "+rest+(rest===1?" dia":" dias")):"";
    return yearText+dayText+" ("+days+"d)";
  }
  if(days)return days+(days===1?" dia":" dias")+(!detail&&hours?", "+hours+"h":"");
  if(hours)return hours+"h"+(minutes?", "+minutes+"min":"");
  if(minutes)return minutes+"min"+(seconds?", "+seconds+"s":"");
  return seconds+"s";
}
export function preciseDuration(ms,{omitDays=false}={}){
  const {days,hours,minutes,seconds}=splitDuration(ms);
  return (omitDays?"":days+"d ")+pad(hours)+"h "+pad(minutes)+"m "+pad(seconds)+"s";
}
export function shortDuration(ms){
  const {days,hours,minutes,seconds}=splitDuration(ms);
  if(days)return days+"d"+(hours?" "+hours+"h":"");
  if(hours)return hours+"h"+(minutes?" "+minutes+"min":"");
  if(minutes)return minutes+"min"+(seconds?" "+seconds+"s":"");
  return seconds+"s";
}
export function weekDays(now=new Date()){
  return Array.from({length:7},(_,i)=>{
    const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-6+i,12);
    return {key:localDateKey(d),day:d.getDate(),label:new Intl.DateTimeFormat("pt-BR",{weekday:"short"}).format(d).replace(".",""),today:i===6};
  });
}
export function markFirm(h,now=new Date()){
  const key=localDateKey(now);
  return h.checkins.includes(key)?h:{...h,checkins:[...h.checkins,key].sort()};
}
export function restartHabit(h,at=Date.now(),now=Date.now()){
  validateStart(at,{now,min:h.startedAt});
  const durationMs=at-h.startedAt;
  const date=localDateKey(new Date(at));
  // Dias anteriores ao reinício permanecem no ciclo encerrado; posteriores
  // passam ao novo ciclo. No dia do reinício o status volta a neutro (sem hora do check-in).
  const before=h.checkins.filter(d=>d<date);
  const after=h.checkins.filter(d=>d>date);
  return {...h,startedAt:at,checkins:after,goalDays:h.initialGoalDays,
    history:[...h.history,{start:h.startedAt,end:at,durationMs,checkins:before}],
    best_streak:Math.max(h.best_streak,durationMs),recordNotified:false};
}
export const isNewRecord=(h,now=Date.now())=>h.best_streak>0&&elapsed(h,now)>h.best_streak;
export function nextGoal(h,now=Date.now()){
  const ms=elapsed(h,now),days=h.goalDays,completed=ms>=days*DAY;
  return {days,completed,percent:Math.min(100,ms/(days*DAY)*100)};
}
export function minimumNextGoal(h,now=Date.now()){
  return Math.max(h.goalDays+1,Math.floor(elapsed(h,now)/DAY)+1);
}
export function setNextGoal(h,days,now=Date.now()){
  if(!nextGoal(h,now).completed)throw new Error("A meta atual ainda não foi atingida.");
  if(!Number.isInteger(days)||days<minimumNextGoal(h,now)||days>36500)throw new Error("Escolha uma meta futura maior que o total já alcançado.");
  return {...h,goalDays:days};
}
export function suggestedGoals(h,now=Date.now()){
  const min=minimumNextGoal(h,now);
  const options=[7,14,21,30,50,60,90,100,180,365,500,730,1000,1460,1825,3650,7300,10950,18250,36500].filter(d=>d>=min);
  return options.length?options.slice(0,5):min<=36500?[min]:[];
}
export function reminderDue(state,now=new Date()){
  const r=state.reminder;
  return r.enabled&&r.lastShown!==localDateKey(now)&&localTimeKey(now)>=r.time&&
    state.habits.some(h=>!h.checkins.includes(localDateKey(now))&&!h.history.some(c=>localDateKey(new Date(c.end))===localDateKey(now)));
}
export function calendarReminder(time,now=new Date(),url=""){
  if(!validTime(time))throw new Error("Escolha um horário válido.");
  const [hours,minutes]=time.split(":").map(Number);
  const start=new Date(now.getFullYear(),now.getMonth(),now.getDate(),hours,minutes);
  if(start<=now)start.setDate(start.getDate()+1);
  const end=new Date(start.getTime()+5*60000);
  const localStamp=d=>localDateKey(d).replace(/-/g,"")+"T"+localTimeKey(d).replace(":","")+"00";
  const safeURL=/^https:\/\//.test(url)?url.replace(/[\r\n]/g,"").replace(/[,;\\]/g,c=>"\\"+c):"";
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Steady//Daily Review//PT-BR","CALSCALE:GREGORIAN","BEGIN:VEVENT",
    "UID:"+uid()+"@steady.local","DTSTAMP:"+now.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z"),
    "DTSTART:"+localStamp(start),"DTEND:"+localStamp(end),"RRULE:FREQ=DAILY","SUMMARY:Steady - Revisão diária",
    "DESCRIPTION:Reserve um minuto para revisar seus hábitos."+(safeURL?"\\n"+safeURL:""),"BEGIN:VALARM","TRIGGER:PT0M","ACTION:DISPLAY",
    "DESCRIPTION:Hora da revisão diária no Steady","END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\r\n");
}
