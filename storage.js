// Compatibilidade com o armazenamento da versão 1: a chave permanece igual.
export const STORAGE_KEY = "vou-parar:v1";
export const VERSION = 2;
export const DAY = 86400000;
export const uid = () => globalThis.crypto?.randomUUID?.() ??
  (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2));
export function emptyState() {
  return {version:VERSION,theme:"dark",habits:[],reminder:{enabled:false,time:"20:00",lastShown:null}};
}
const isObject=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const finiteTime=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000;
const validText=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
export const validDate=v=>{
  if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
  const d=new Date(v+"T00:00:00Z");
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
};
export const validTime=v=>typeof v==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const goalValid=v=>Number.isInteger(v)&&v>=1&&v<=36500;
function fail(msg){throw new Error("Backup inválido: "+msg);}
function dates(v){
  if(!Array.isArray(v)||!v.every(validDate))fail("datas de check-in inválidas");
  return [...new Set(v)].sort();
}
export function validateState(raw) {
  if(!isObject(raw)||![1,VERSION].includes(raw.version)||!Array.isArray(raw.habits))fail("versão ou estrutura não reconhecida");
  const ids=new Set();
  const habits=raw.habits.map(h=>{
    if(!isObject(h)||!validText(h.id,100)||ids.has(h.id))fail("identificador duplicado ou inválido");
    ids.add(h.id);
    if(!validText(h.name,80)||!validText(h.icon,32)||!validText(h.reason,1200))fail("nome, ícone ou motivo inválido");
    if(!["negative","positive"].includes(h.type))fail("tipo de hábito inválido");
    if(typeof h.color!=="string"||!/^#[0-9a-f]{6}$/i.test(h.color))fail("cor inválida");
    if(!goalValid(h.goalDays))fail("meta inválida");
    const initialGoalDays=raw.version===1?h.goalDays:h.initialGoalDays;
    if(!goalValid(initialGoalDays))fail("meta inicial inválida");
    // createdAt é o momento do CADASTRO, não o início informado pelo usuário.
    if(!finiteTime(h.startedAt)||!finiteTime(h.createdAt))fail("início inválido");
    if(!Array.isArray(h.history))fail("histórico inválido");
    const history=h.history.map(c=>{
      if(!isObject(c)||!finiteTime(c.start)||!finiteTime(c.end)||c.end<c.start||
        c.end>h.startedAt||c.durationMs!==c.end-c.start)fail("ciclo inválido");
      return {start:c.start,end:c.end,durationMs:c.durationMs,checkins:dates(c.checkins)};
    });
    for(let i=1;i<history.length;i++)if(history[i].start<history[i-1].end)fail("ciclos sobrepostos");
    const best=history.reduce((max,c)=>Math.max(max,c.durationMs),0);
    return {id:h.id,name:h.name.trim(),icon:h.icon.trim(),reason:h.reason.trim(),type:h.type,color:h.color,
      goalDays:h.goalDays,initialGoalDays,createdAt:h.createdAt,startedAt:h.startedAt,checkins:dates(h.checkins),
      history,best_streak:best,recordNotified:h.recordNotified===true};
  });
  const r=raw.version===1?emptyState().reminder:raw.reminder;
  if(!isObject(r)||typeof r.enabled!=="boolean"||!validTime(r.time)||!(r.lastShown===null||validDate(r.lastShown)))fail("lembrete inválido");
  return {version:VERSION,theme:"dark",habits,reminder:{enabled:r.enabled,time:r.time,lastShown:r.lastShown}};
}
export function loadState(storage=globalThis.localStorage){
  const value=storage.getItem(STORAGE_KEY);
  return value===null?emptyState():validateState(JSON.parse(value));
}
export function saveState(state,storage=globalThis.localStorage){
  const clean=validateState(state);
  storage.setItem(STORAGE_KEY,JSON.stringify(clean));
  return clean;
}
export function exportBackup(state){return JSON.stringify({...validateState(state),exportedAt:new Date().toISOString()},null,2);}
export function parseBackup(text){return validateState(JSON.parse(text));}
