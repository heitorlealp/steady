import {loadState,saveState,emptyState,exportBackup,parseBackup,STORAGE_KEY,validTime} from "./storage.js";
import {PRESETS,COLORS,newHabit,editHabit,elapsed,splitDuration,hybridDuration,preciseDuration,shortDuration,localDateKey,localTimeKey,parseLocalDateTime,weekDays,markFirm,restartHabit,isNewRecord,nextGoal,minimumNextGoal,setNextGoal,suggestedGoals,reminderDue,calendarReminder,validateStart} from "./model.js";
import {quoteFor,quoteHistory} from "./motivation.js";

const $=s=>document.querySelector(s);
const main=$("#main"),modal=$("#modal"),modalBody=$("#modalBody"),modalTitle=$("#modalTitle"),toastEl=$("#toast");
const esc=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=v=>String(v).padStart(2,"0");
const dateText=v=>new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"short",year:"numeric"}).format(new Date(v));
const fullDate=v=>new Intl.DateTimeFormat("pt-BR",{day:"numeric",month:"long",year:"numeric"}).format(new Date(v));
const dateTimeText=v=>new Intl.DateTimeFormat("pt-BR",{dateStyle:"short",timeStyle:"short"}).format(new Date(v));
const clone=v=>JSON.parse(JSON.stringify(v));
let state,loadError=false,toastTimer,lastFocus,importCandidate,lastDate=localDateKey(),quoteCount=14,reminderBusy=false;
try{state=loadState();}catch(e){state=emptyState();loadError=true;console.warn(e);}

function toast(message){
  const mt=$("#modalToast"),target=modal.open?mt:toastEl;
  mt.hidden=true;toastEl.hidden=true;target.textContent=message;target.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>target.hidden=true,5000);
}
function persist(next,{replace=false,quiet=false}={}){
  if(loadError&&!replace){if(!quiet)toast("Dados indisponíveis. Importe um backup primeiro.");return false;}
  try{state=saveState(next);loadError=false;return true;}
  catch(e){console.warn(e);if(!quiet)toast("Não foi possível salvar os dados.");return false;}
}
function modifyHabit(id,change){
  const next=clone(state),i=next.habits.findIndex(h=>h.id===id);
  if(i===-1){toast("Hábito não encontrado.");return false;}
  try{next.habits[i]=change(next.habits[i]);return persist(next);}catch(e){toast(e.message);return false;}
}
const selectHabit=id=>state.habits.find(h=>h.id===id);
function currentId(){
  if(!location.hash.startsWith("#habito/"))return null;
  try{return decodeURIComponent(location.hash.slice(8));}catch{return null;}
}
const isMotivation=()=>location.hash==="#motivacao";
const isCheckin=()=>["#checkin","#revisao"].includes(location.hash);
function navigate(id){
  const hash=id?"#habito/"+encodeURIComponent(id):"#";
  if(location.hash===hash||(!id&&!location.hash))render();else location.hash=hash;
}
function showModal(title,html){
  if(!modal.open)lastFocus=document.activeElement;
  modalTitle.textContent=title;modalBody.innerHTML=html;$("#modalToast").hidden=true;
  if(!modal.open){modal.showModal();document.body.style.overflow="hidden";}modal.scrollTop=0;
}
function closeModal(){if(modal.open)modal.close();}
modal.addEventListener("close",()=>{document.body.style.overflow="";if(lastFocus?.isConnected)lastFocus.focus();});
$("#closeModal").addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal();});
$("#settingsBtn").addEventListener("click",openSettings);
window.addEventListener("hashchange",()=>{closeModal();quoteCount=14;render();main.focus({preventScroll:true});window.scrollTo(0,0);});
window.addEventListener("storage",e=>{
  if(e.key!==STORAGE_KEY&&e.key!==null)return;
  try{state=loadState();loadError=false;render();}catch{loadError=true;render();toast("Não foi possível ler os dados atualizados.");}
});
const formatPercent=n=>n<1&&n>0?"<1":String(Math.floor(n));
const accent=h=>{
  const hex=h.color.slice(1),rgb=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const lin=rgb.map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
  const l=.2126*lin[0]+.7152*lin[1]+.0722*lin[2];
  return 'style="--habit-color:'+h.color+';--habit-ink:'+(l>.16?"#10151b":"#ffffff")+'"';
};
function durationHTML(h){
  const ms=elapsed(h);
  return '<div class="duration-main" data-duration="'+esc(h.id)+'">'+esc(hybridDuration(ms))+'</div><div class="duration-exact" data-precise="'+esc(h.id)+'">'+esc(preciseDuration(ms,{omitDays:splitDuration(ms).days>=365}))+'</div>';
}
function recordHTML(h){
  return '<span class="record-label" data-record="'+esc(h.id)+'" '+(isNewRecord(h)?"hidden":"")+'>'+(h.best_streak?"Recorde: "+shortDuration(h.best_streak):"Desde "+dateText(h.startedAt))+'</span>';
}
function recordBadge(h){return '<span class="record-new" data-new-record="'+esc(h.id)+'" '+(isNewRecord(h)?"":"hidden")+'>✦ Novo recorde</span>';}
function goalLabel(g){return g.completed?"Meta concluída!":"Meta: "+g.days+" dias";}
function cardHTML(h){
  const g=nextGoal(h);
  return '<button class="habit-card" type="button" data-open="'+esc(h.id)+'" '+accent(h)+'>'+
    '<div class="card-top"><div class="habit-icon" aria-hidden="true">'+esc(h.icon)+'</div><div class="card-title"><div class="habit-name">'+esc(h.name)+'</div>'+durationHTML(h)+'</div></div>'+
    '<div class="progress-track" role="progressbar" aria-label="Progresso da meta" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.floor(g.percent)+'" data-progress="'+esc(h.id)+'"><div class="progress-fill" style="width:'+g.percent+'%"></div></div>'+
    '<div class="progress-caption"><span data-goal="'+esc(h.id)+'">'+esc(goalLabel(g))+'</span><span data-percent="'+esc(h.id)+'">'+esc(formatPercent(g.percent))+'%</span></div>'+
    '<div class="card-footer">'+recordHTML(h)+recordBadge(h)+'</div></button>';
}
function reviewStatus(h,date=localDateKey()){
  return h.checkins.includes(date)?"Firme hoje":h.history.some(c=>localDateKey(new Date(c.end))===date)?"Recomeço hoje":"Pendente";
}
function renderHome(){
  const groups=[["negative","Deixar"],["positive","Manter"]];
  main.innerHTML='<div class="page-head"><h1>Progresso</h1><button class="new-button" id="newHabit" type="button" aria-label="Novo hábito"><span aria-hidden="true">＋</span></button></div>'+
    (loadError?'<div class="panel error">Não foi possível carregar seus dados. Importe um backup nas configurações.</div>':'')+
    (state.habits.length?groups.map(([type,label])=>{
      const hs=state.habits.filter(h=>h.type===type);
      return hs.length?'<div class="section-title">'+label+'</div><div class="habit-list">'+hs.map(cardHTML).join("")+'</div>':"";
    }).join(""):'<div class="empty"><div class="empty-mark" aria-hidden="true">↗</div><h2>Comece por você.</h2><p>Adicione seu primeiro hábito, inclusive um que já começou há algum tempo.</p><button class="primary" id="emptyCreate" type="button">Adicionar hábito</button></div>');
  $("#newHabit").addEventListener("click",()=>openHabitForm());
  $("#emptyCreate")?.addEventListener("click",()=>openHabitForm());
  main.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.open)));
}
function renderReview(){
  const reviewed=state.habits.filter(h=>reviewStatus(h)!=="Pendente").length,total=state.habits.length;
  main.innerHTML='<div class="page-head"><h1>Check-in</h1></div>'+
    '<section class="review-summary panel"><div><h2>Revisão diária</h2><p class="muted">'+esc(fullDate(new Date()))+'</p></div><span class="review-count" id="reviewCount">'+reviewed+'/'+total+'</span><div class="review-meter"><div style="width:'+(total?reviewed/total*100:0)+'%"></div></div><p class="modal-note">'+(total&&reviewed===total?"Todos os hábitos revisados hoje.":"Toque em um hábito para registrar como foi seu dia.")+'</p></section>'+
    (loadError?'<div class="panel error">Não foi possível carregar seus dados. Importe um backup nas configurações.</div>':'')+
    (total?'<div class="section-title">Seus hábitos</div><div class="review-list">'+state.habits.map(h=>{
      const status=reviewStatus(h);
      return '<button class="review-item" type="button" data-review="'+esc(h.id)+'" '+accent(h)+'><span class="habit-icon" aria-hidden="true">'+esc(h.icon)+'</span><span class="review-item-copy"><strong>'+esc(h.name)+'</strong><small>'+esc(status)+'</small></span><span class="review-status '+(status==="Pendente"?"pending":"checked")+'">'+(status==="Pendente"?"Revisar":"✓")+'</span><span class="chevron" aria-hidden="true">›</span></button>';
    }).join("")+'</div>':'<div class="empty"><h2>Nenhum hábito ainda</h2><p>Adicione seus hábitos no Progresso para fazer a revisão diária.</p><a class="secondary" href="#">Ir ao progresso</a></div>');
  main.querySelectorAll("[data-review]").forEach(b=>b.addEventListener("click",()=>openCheckin(b.dataset.review)));
}
function calendarHTML(h){
  return weekDays().map(d=>{
    const restartedToday=h.history.some(c=>localDateKey(new Date(c.end))===d.key);
    const firm=h.checkins.includes(d.key)||(!restartedToday&&h.history.some(c=>c.checkins.includes(d.key)));
    return '<div class="day '+(firm?"firm ":"")+(d.today?"today":"")+'" aria-label="'+esc(d.key+(firm?", confirmado":", neutro"))+'"><div class="day-circle">'+(firm?"✓":d.today?"":"•")+'</div><span>'+esc(d.label)+'</span></div>';
  }).join("");
}
function renderDetail(h){
  const g=nextGoal(h),ms=elapsed(h),today=h.checkins.includes(localDateKey());
  main.innerHTML='<header class="detail-header"><button class="detail-icon-button" id="backHome" type="button" aria-label="Voltar ao progresso"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button><h1><span aria-hidden="true">'+esc(h.icon)+'</span> '+esc(h.name)+'</h1><button class="detail-icon-button" id="editHabit" type="button" aria-label="Editar hábito"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg></button></header>'+
    '<section class="detail-hero" '+accent(h)+'><div class="ring" role="progressbar" aria-label="Progresso da meta" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.floor(g.percent)+'" data-ring="'+esc(h.id)+'">'+
    '<svg viewBox="0 0 204 204" aria-hidden="true"><defs><linearGradient id="ringGradient" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="'+h.color+'" stop-opacity=".68"/><stop offset="100%" stop-color="'+h.color+'"/></linearGradient></defs><circle class="ring-track" cx="102" cy="102" r="89" fill="none" stroke-width="10"/><circle class="ring-fill" cx="102" cy="102" r="89" fill="none" stroke="url(#ringGradient)" stroke-width="10" stroke-linecap="round" stroke-dasharray="559.2" stroke-dashoffset="559.2"/></svg>'+
    '<div class="ring-inner"><div class="ring-number"><span data-percent="'+esc(h.id)+'">'+esc(formatPercent(g.percent))+'</span>%</div><div class="ring-duration '+(splitDuration(ms).days>=365?"long-duration":"")+'" data-detail-duration="'+esc(h.id)+'">'+esc(hybridDuration(ms,{detail:true}))+'</div><div class="ring-status">'+(h.type==="negative"?"limpo":"mantido")+'</div><div class="duration-exact ring-exact" data-precise="'+esc(h.id)+'" data-full-clock>'+esc(preciseDuration(ms))+'</div></div></div>'+
    '<button class="primary habit-action" id="nextGoalBtn" type="button" '+(g.completed?"":"hidden")+'>Definir próxima meta</button></section>'+
    '<div class="detail-grid"><section class="panel reason-panel" '+accent(h)+'><h3>Por que eu comecei:</h3><p class="reason">“'+esc(h.reason)+'”</p></section>'+
    '<section class="panel stat-card"><div class="stat-label">Recorde anterior</div><div class="stat-value">'+(h.best_streak?shortDuration(h.best_streak):"—")+'</div>'+recordBadge(h)+'</section><section class="panel stat-card" '+accent(h)+'><div class="stat-label">Meta atual</div><div class="stat-value">'+g.days+' dias</div><small class="stat-note" data-ring-goal="'+esc(h.id)+'">'+(g.completed?"Meta concluída":"")+'</small></section>'+
    '<section class="panel calendar-panel" '+accent(h)+'><div class="calendar-heading"><div><h3>Check-in semanal</h3><span>Últimos 7 dias</span></div></div><div class="week" id="week">'+calendarHTML(h)+'</div></section>'+
    '<details class="panel history"><summary>Histórico de tentativas ('+h.history.length+')</summary>'+
    (h.history.length?'<ul class="history-list">'+[...h.history].reverse().map(c=>'<li><div><strong>'+esc(hybridDuration(c.durationMs))+'</strong><small>'+dateTimeText(c.start)+' – '+dateTimeText(c.end)+'</small></div><small>'+c.checkins.length+' check-in'+(c.checkins.length===1?"":"s")+'</small></li>').join("")+'</ul>':'<p class="modal-note">Nenhuma tentativa encerrada.</p>')+'</details></div>'+
    '<div class="detail-actions" '+accent(h)+'><button class="firm-action" id="checkinBtn" type="button">'+(today?"✓ Check-in de hoje":"✓ Tô firme")+'</button><button class="relapse-action" id="detailRelapse" type="button">'+(h.type==="positive"?"Interrompi":"Recaída")+'</button></div>';
  $("#backHome").addEventListener("click",()=>navigate());
  $("#editHabit").addEventListener("click",()=>openHabitForm(h.id));
  $("#checkinBtn").addEventListener("click",()=>recordFirm(h.id));
  $("#detailRelapse").addEventListener("click",()=>confirmRelapse(h.id,1));
  $("#nextGoalBtn").addEventListener("click",()=>openNextGoal(h.id));
}
function renderMotivation(){
  const now=new Date();
  main.innerHTML='<div class="page-head"><h1>Motivação</h1></div><section class="quote-hero"><div class="quote-date">'+esc(fullDate(now))+'</div><div class="quote-mark" aria-hidden="true">“</div><blockquote>'+esc(quoteFor(now))+'</blockquote></section>'+
    '<div class="section-title">Dias anteriores</div><div class="quote-list" id="quoteList">'+quoteHistory(now,quoteCount).map(q=>'<article class="quote-row"><time datetime="'+q.key+'">'+esc(dateText(q.date))+'</time><p>'+esc(q.quote)+'</p></article>').join("")+'</div>'+
    (quoteCount<365?'<button class="secondary load-more" id="moreQuotes" type="button">Ver mais frases</button>':"");
  $("#moreQuotes")?.addEventListener("click",()=>{quoteCount=Math.min(365,quoteCount+14);renderMotivation();});
}
function render(){
  const h=selectHabit(currentId()),mot=isMotivation(),check=isCheckin();
  document.body.dataset.screen=h?"detail":mot?"motivation":check?"checkin":"progress";
  for(const [el,active] of [[$("#progressTab"),!mot&&!check],[$("#checkinTab"),check],[$("#motivationTab"),mot]]){
    el.classList.toggle("active",active);if(active)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current");
  }
  if(mot)renderMotivation();else if(check)renderReview();else if(h)renderDetail(h);else renderHome();
  updateClocks(false);
}
function updateClocks(notify=true){
  const now=Date.now(),map=new Map(state.habits.map(h=>[h.id,h]));
  for(const el of main.querySelectorAll("[data-duration],[data-detail-duration],[data-precise]")){
    const h=map.get(el.dataset.duration??el.dataset.detailDuration??el.dataset.precise);if(!h)continue;
    const ms=elapsed(h,now);
    if(el.hasAttribute("data-duration"))el.textContent=hybridDuration(ms);
    if(el.hasAttribute("data-detail-duration")){el.textContent=hybridDuration(ms,{detail:true});el.classList.toggle("long-duration",splitDuration(ms).days>=365);}
    if(el.hasAttribute("data-precise"))el.textContent=preciseDuration(ms,{omitDays:!el.hasAttribute("data-full-clock")&&splitDuration(ms).days>=365});
  }
  for(const el of main.querySelectorAll("[data-progress],[data-ring]")){
    const h=map.get(el.dataset.progress??el.dataset.ring);if(!h)continue;const g=nextGoal(h,now);
    if(el.hasAttribute("data-progress"))el.querySelector(".progress-fill").style.width=g.percent+"%";
    else el.querySelector(".ring-fill").setAttribute("stroke-dashoffset",559.2*(1-g.percent/100));
    el.setAttribute("aria-valuenow",Math.floor(g.percent));
  }
  for(const el of main.querySelectorAll("[data-goal],[data-percent],[data-ring-goal],[data-new-record],[data-record]")){
    if(el.hasAttribute("data-goal")){const h=map.get(el.dataset.goal);if(h){const g=nextGoal(h,now);el.textContent=goalLabel(g);el.classList.toggle("goal-done",g.completed);}}
    if(el.hasAttribute("data-percent")){const h=map.get(el.dataset.percent);if(h)el.textContent=formatPercent(nextGoal(h,now).percent)+(el.closest(".progress-caption")?"%":"");}
    if(el.hasAttribute("data-ring-goal")){const h=map.get(el.dataset.ringGoal);if(h){const g=nextGoal(h,now);el.textContent=g.completed?"Meta concluída":"";}}
    if(el.hasAttribute("data-record")){const h=map.get(el.dataset.record);if(h)el.hidden=isNewRecord(h,now);}
    if(el.hasAttribute("data-new-record")){const h=map.get(el.dataset.newRecord);if(h)el.hidden=!isNewRecord(h,now);}
  }
  const detail=selectHabit(currentId());if(detail&&$("#nextGoalBtn"))$("#nextGoalBtn").hidden=!nextGoal(detail,now).completed;
  const date=localDateKey(new Date(now));
  if(date!==lastDate){lastDate=date;if(isMotivation())renderMotivation();else if(isCheckin())renderReview();else if(detail&&$("#week")){$("#week").innerHTML=calendarHTML(detail);$("#checkinBtn").textContent=detail.checkins.includes(date)?"✓ Check-in de hoje":"✓ Tô firme";}}

  if(notify&&!document.hidden&&!loadError){
    const records=state.habits.filter(h=>isNewRecord(h,now)&&!h.recordNotified);
    if(records.length){const ids=new Set(records.map(h=>h.id)),next=clone(state);for(const h of next.habits)if(ids.has(h.id))h.recordNotified=true;
      if(persist(next,{quiet:true}))toast(records.length===1?"✦ Novo recorde em "+records[0].name+"!":"✦ Você superou "+records.length+" recordes!");}
    maybeReminder(new Date(now));
  }
}

function dateFields(at,{min=0,label="Quando você começou?"}={}){
  const d=new Date(at),today=localDateKey();
  return '<div class="field"><span class="field-label">'+esc(label)+'</span><div class="date-fields"><div><label class="sr-only" for="cycleDate">Data</label><input id="cycleDate" type="date" name="cycleDate" min="'+localDateKey(new Date(min))+'" max="'+today+'" required value="'+localDateKey(d)+'"></div><div><label class="sr-only" for="cycleTime">Hora</label><input id="cycleTime" type="time" name="cycleTime" required value="'+localTimeKey(d)+'"></div></div><small class="modal-note">Use a data e a hora reais, mesmo se forem de outro dia.</small></div>';
}
function readDate(at,{min=0}={}){
  const date=$("#cycleDate").value,time=$("#cycleTime").value,original=new Date(at);
  const same=date===localDateKey(original)&&time===localTimeKey(original);
  const chosen=same?at:parseLocalDateTime(date,time);
  return validateStart(chosen,{min});
}
function openHabitForm(id=null){
  const h=id?selectHabit(id):null;
  if(loadError){toast("Restaure o armazenamento nas configurações primeiro.");return;}
  let color=h?.color||COLORS[0];
  const anchor=h?.startedAt??Date.now(),min=h?.history.at(-1)?.end??0;
  showModal(h?"Editar hábito":"Novo hábito",
    (!h?'<div class="field-label preset-label">Sugestões</div><div class="presets">'+PRESETS.map((p,i)=>'<button type="button" class="preset" data-preset="'+i+'"><span aria-hidden="true">'+p.icon+'</span>'+esc(p.name)+'</button>').join("")+'<button type="button" class="preset" data-preset="custom"><span aria-hidden="true">＋</span>Criar do zero</button></div>':'')+
    '<form id="habitForm"><div class="field"><span class="field-label">Tipo de hábito</span><div class="segmented"><label><input type="radio" name="type" value="negative" '+(h?.type!=="positive"?"checked":"")+'> Parar</label><label><input type="radio" name="type" value="positive" '+(h?.type==="positive"?"checked":"")+'> Manter</label></div></div>'+
    '<div class="field"><label for="habitName">Nome</label><input id="habitName" name="name" required maxlength="80" placeholder="Ex.: Refrigerante" value="'+esc(h?.name||"")+'"></div>'+
    '<div class="field-pair"><div class="field"><label for="habitIcon">Ícone (emoji)</label><input id="habitIcon" name="icon" required maxlength="32" value="'+esc(h?.icon||"✨")+'"></div><div class="field"><label for="habitGoal">'+(h?"Meta atual (dias)":"Meta inicial (dias)")+'</label><input id="habitGoal" name="goalDays" type="number" min="1" max="36500" step="1" required value="'+(h?.goalDays||7)+'"></div></div>'+
    dateFields(anchor,{min})+
    '<div class="field"><label for="reason" id="reasonLabel">'+(h?.type==="positive"?"Por que eu quero manter?":"Por que eu quero parar?")+'</label><textarea id="reason" name="reason" required maxlength="1200" placeholder="O que realmente importa para você?">'+esc(h?.reason||"")+'</textarea></div>'+
    '<div class="field"><span class="field-label">Cor de destaque</span><div class="color-row">'+COLORS.map((c,i)=>'<button type="button" class="swatch" style="--swatch:'+c+'" data-color="'+c+'" aria-label="Cor '+(i+1)+'" aria-pressed="'+(color.toLowerCase()===c.toLowerCase())+'"></button>').join("")+'<input class="custom-color" id="customColor" type="color" value="'+color+'" aria-label="Cor personalizada"></div></div>'+
    '<p class="error" id="formError" role="alert" hidden></p><div class="form-actions"><button type="submit" class="primary create-submit">'+(h?"Salvar alterações":"Criar hábito")+'</button></div>'+(h?'<button type="button" id="deleteHabit" class="text-button delete-link">Excluir hábito</button>':'')+'</form>');
  const form=$("#habitForm");
  const setColor=c=>{color=c;$("#customColor").value=c;form.querySelectorAll("[data-color]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.color.toLowerCase()===c.toLowerCase())));};
  modalBody.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>{
    const p=PRESETS[Number(b.dataset.preset)];$("#habitName").value=p?.name||"";$("#habitIcon").value=p?.icon||"✨";setColor(p?.color||COLORS[0]);
    if(p){form.querySelector('[value="negative"]').checked=true;$("#reasonLabel").textContent="Por que eu quero parar?";}
    $("#habitName").focus();
  }));
  form.querySelectorAll("[data-color]").forEach(b=>b.addEventListener("click",()=>setColor(b.dataset.color)));
  $("#customColor").addEventListener("input",e=>setColor(e.target.value));
  form.querySelectorAll('[name="type"]').forEach(r=>r.addEventListener("change",()=>$("#reasonLabel").textContent=r.value==="positive"?"Por que eu quero manter?":"Por que eu quero parar?"));
  
  $("#deleteHabit")?.addEventListener("click",()=>confirmDelete(h.id));
  form.addEventListener("submit",e=>{
    e.preventDefault();const f=new FormData(form),error=$("#formError");
    try{
      const latest=id?selectHabit(id):null;if(id&&!latest)throw new Error("Hábito não encontrado.");
      const fields={name:String(f.get("name")).trim(),icon:String(f.get("icon")).trim(),type:f.get("type"),reason:String(f.get("reason")).trim(),goalDays:Number(f.get("goalDays")),color,startedAt:readDate(anchor,{min:latest?.history.at(-1)?.end??0})};
      if(!fields.name||!fields.icon||!fields.reason)throw new Error("Preencha o nome, o ícone e seu motivo.");
      const next=clone(state),updated=latest?editHabit(latest,fields):newHabit(fields);
      if(latest)next.habits=next.habits.map(x=>x.id===id?updated:x);else next.habits.push(updated);
      if(persist(next)){closeModal();render();toast(latest?"Alterações salvas.":"Hábito adicionado.");}
    }catch(err){error.textContent=err.message;error.hidden=false;}
  });
}
function confirmDelete(id){
  const h=selectHabit(id);if(!h)return;
  showModal("Excluir hábito?",'<p>Seu histórico de <strong>'+esc(h.name)+'</strong> será removido deste dispositivo.</p><p class="modal-note" style="margin-top:10px">Exporte um backup se quiser manter esses dados.</p><div class="form-actions"><button class="secondary" id="cancelDelete">Cancelar</button><button class="danger-button" id="doDelete">Excluir</button></div>');
  $("#cancelDelete").addEventListener("click",()=>openHabitForm(id));
  $("#doDelete").addEventListener("click",()=>{const next=clone(state);next.habits=next.habits.filter(x=>x.id!==id);if(persist(next)){closeModal();navigate();toast("Hábito excluído.");}});
}
function openNextGoal(id){
  const h=selectHabit(id);if(!h||!nextGoal(h).completed)return;
  const min=minimumNextGoal(h),suggestions=suggestedGoals(h);
  if(min>36500){toast("Você já alcançou o limite de metas configuráveis.");return;}
  showModal("Meta alcançada!",'<p class="modal-note">Você completou '+h.goalDays+' dias. Escolha o próximo objetivo sem reiniciar seu contador.</p><form id="nextGoalForm"><div class="goal-options">'+suggestions.map(d=>'<button class="secondary goal-option" type="button" data-days="'+d+'">'+d+' dias</button>').join("")+'</div><div class="field"><label for="nextDays">Próxima meta total (dias)</label><input type="number" id="nextDays" min="'+min+'" max="36500" value="'+(suggestions[0]??min)+'" required></div><p class="modal-note">O número é o total desde que você começou, não dias adicionais.</p><div class="form-actions"><button class="secondary" type="button" id="laterGoal">Depois</button><button class="primary" type="submit">Definir meta</button></div></form>');
  modalBody.querySelectorAll("[data-days]").forEach(b=>b.addEventListener("click",()=>{$("#nextDays").value=b.dataset.days;}));
  $("#laterGoal").addEventListener("click",closeModal);
  $("#nextGoalForm").addEventListener("submit",e=>{e.preventDefault();if(modifyHabit(id,x=>setNextGoal(x,Number($("#nextDays").value)))){closeModal();render();toast("Próxima meta definida.");}});
}
function openReview(){
  closeModal();
  if(location.hash==="#checkin")render();else location.hash="#checkin";
}
function recordFirm(id){
  if(modifyHabit(id,x=>markFirm(x))){
    render();
    showModal("Check-in registrado",'<div class="message-panel">'+esc(quoteFor())+'</div><div class="form-actions"><button class="primary" id="firmDone">Concluir</button></div>');
    $("#firmDone").addEventListener("click",closeModal);
  }
}
function openCheckin(id){
  const h=selectHabit(id);if(!h)return;
  showModal("Como foi seu dia?",'<p class="modal-note">'+(h.type==="negative"?"Por que eu quero parar?":"Por que eu quero manter?")+'</p><div class="message-panel" '+accent(h)+'>'+esc(h.reason)+'</div><p class="modal-note">Você pode deixar a revisão em branco. O contador não será afetado.</p><div class="form-actions" '+accent(h)+'><button class="firm-action" id="firm" type="button">Tô firme</button><button class="relapse-action" id="relapse" type="button">'+(h.type==="positive"?"Interrompi":"Tive recaída")+'</button></div>');
  $("#firm").addEventListener("click",()=>recordFirm(id));
  $("#relapse").addEventListener("click",()=>confirmRelapse(id,1));
}
function confirmRelapse(id,step,chosen=null){
  const h=selectHabit(id);if(!h)return;
  const positive=h.type==="positive";
  if(step===1){
    const anchor=chosen??Date.now();
    showModal("Quando aconteceu?",'<p class="modal-note">O contador reinicia a partir da data real que você selecionar, não do momento do registro.</p><form id="relapseForm">'+dateFields(anchor,{min:h.startedAt,label:positive?"Data da interrupção":"Data da recaída"})+'<p class="error" id="relapseError" role="alert" hidden></p><div class="form-actions"><button type="button" class="secondary" id="stay">Voltar</button><button type="submit" class="danger-button">Continuar</button></div></form>');
    $("#stay").addEventListener("click",()=>openCheckin(id));
    $("#relapseForm").addEventListener("submit",e=>{e.preventDefault();try{const at=readDate(anchor,{min:h.startedAt});confirmRelapse(id,2,at);}catch(err){$("#relapseError").textContent=err.message;$("#relapseError").hidden=false;}});
  }else{
    showModal("Confirmar recomeço?",'<p>Seu ciclo de <strong>'+esc(h.name)+'</strong> terminará em <strong>'+esc(dateTimeText(chosen))+'</strong>.</p><div class="restart-comparison"><div><small>Tentativa encerrada</small><strong>'+shortDuration(chosen-h.startedAt)+'</strong></div><div><small>Novo tempo atual</small><strong>'+shortDuration(Date.now()-chosen)+'</strong></div></div><p class="modal-note">O recorde será preservado e a meta voltará à inicial. O dia da recaída ficará neutro; check-ins dos dias seguintes serão mantidos no novo ciclo.</p><div class="form-actions"><button class="secondary" id="backRelapse">Alterar data</button><button class="danger-button" id="doRelapse">Confirmar</button></div>');
    $("#backRelapse").addEventListener("click",()=>confirmRelapse(id,1,chosen));
    $("#doRelapse").addEventListener("click",()=>{if(modifyHabit(id,x=>restartHabit(x,chosen))){render();closeModal();toast("Novo ciclo registrado.");}});
  }
}
function downloadFile(content,type,name){
  const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function systemNotify(title,body){
  if(!("Notification" in window)||Notification.permission!=="granted"||!("serviceWorker" in navigator))return false;
  const reg=await navigator.serviceWorker.getRegistration();
  if(!reg?.active)return false;
  await reg.showNotification(title,{body,tag:"steady-daily-review",icon:"./icons/icon-192.png",data:{type:"review"}});
  return true;
}
async function maybeReminder(now){
  if(reminderBusy||!reminderDue(state,now))return;
  reminderBusy=true;
  try{
    const next=clone(state);next.reminder.lastShown=localDateKey(now);
    if(persist(next,{quiet:true})){
      toast("Sua revisão diária está disponível.");
      try{await systemNotify("Steady","Reserve um minuto para sua revisão diária.");}catch(e){console.warn(e);}
    }
  }finally{reminderBusy=false;}
}
function openSettings(){
  const r=state.reminder;
  showModal("Configurações",'<section class="settings-group"><h3>Revisão diária</h3><label class="setting-switch"><span>Lembrete no app</span><input type="checkbox" id="reminderEnabled" '+(r.enabled?"checked":"")+'></label><div class="field"><label for="reminderTime">Horário</label><input type="time" id="reminderTime" value="'+r.time+'" required></div><p class="modal-note">O lembrete interno funciona quando o app está aberto. Para receber um aviso com o app fechado, adicione o evento diário ao Calendário ou aos Lembretes do celular.</p><div class="settings-actions"><button class="primary" id="saveReminder">Salvar lembrete</button><button class="secondary" id="testNotification">Autorizar / testar notificação</button><button class="secondary" id="calendarBtn">Baixar lembrete diário (.ics)</button></div><p class="modal-note" style="margin-top:10px">No iPhone, instale o PWA na tela de início. A entrega em segundo plano exige um serviço Web Push externo; não está incluído.</p></section>'+
    '<section class="settings-group"><h3>Dados e backup</h3><p class="modal-note">Seus dados ficam neste navegador. O backup não é criptografado.</p><div class="settings-actions"><button class="secondary" id="exportBtn" '+(loadError?"disabled":"")+'>Exportar backup JSON</button><button class="secondary" id="importBtn">Importar backup JSON</button>'+(loadError?'<button class="danger-button" id="resetStorage">Iniciar do zero</button>':'')+'</div></section>'+
    '<section class="settings-group"><h3>Instalação</h3><p class="modal-note">iPhone: Safari → Compartilhar → Adicionar à Tela de Início.<br>PC: Chrome/Edge → Instalar aplicativo. Use HTTPS ou localhost.</p></section>');
  $("#saveReminder").addEventListener("click",()=>{
    const time=$("#reminderTime").value;if(!validTime(time)){toast("Escolha um horário válido.");return;}
    const next=clone(state);next.reminder={...next.reminder,enabled:$("#reminderEnabled").checked,time};if(persist(next))toast("Preferências salvas.");
  });
  $("#testNotification").addEventListener("click",async()=>{
    if(!("Notification" in window)||!("serviceWorker" in navigator)){toast("Notificações indisponíveis neste navegador. Use o lembrete de calendário.");return;}
    try{
      const permission=await Notification.requestPermission();
      if(permission!=="granted"){toast("Permissão não concedida. Você pode usar o calendário.");return;}
      if(await systemNotify("Steady","Notificação de teste da revisão diária."))toast("Notificação de teste solicitada.");else toast("Instale ou reabra o app online para ativar o Service Worker.");
    }catch(e){toast("Não foi possível testar neste dispositivo. Use o calendário.");}
  });
  $("#calendarBtn").addEventListener("click",()=>{
    const time=$("#reminderTime").value;
    try{downloadFile(calendarReminder(time,new Date(),location.origin+location.pathname),"text/calendar;charset=utf-8","steady-revisao-diaria.ics");toast("Abra o arquivo no Calendário e confirme o alerta diário.");}catch(e){toast(e.message);}
  });
  $("#exportBtn").addEventListener("click",()=>{try{downloadFile(exportBackup(state),"application/json","steady-backup-"+localDateKey()+".json");toast("Backup gerado.");}catch{toast("Não foi possível gerar o backup.");}});
  $("#importBtn").addEventListener("click",()=>{$("#importFile").value="";$("#importFile").click();});
  $("#resetStorage")?.addEventListener("click",()=>{
    showModal("Iniciar do zero?",'<p>Os dados locais ilegíveis serão substituídos. Esta ação é irreversível sem um backup.</p><div class="form-actions"><button id="resetCancel" class="secondary">Cancelar</button><button id="resetYes" class="danger-button">Confirmar reinício</button></div>');
    $("#resetCancel").addEventListener("click",openSettings);$("#resetYes").addEventListener("click",()=>{if(persist(emptyState(),{replace:true})){closeModal();navigate();render();toast("Armazenamento reiniciado.");}});
  });
}
$("#importFile").addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
    if(file.size>10*1024*1024)throw new Error("O backup excede 10 MB.");
    importCandidate=parseBackup(await file.text());
    showModal("Importar backup?",'<p>'+importCandidate.habits.length+' hábito(s) encontrado(s). A importação <strong>substitui</strong> todos os dados locais.</p><p class="modal-note" style="margin-top:12px">Exporte o estado atual antes, se quiser preservá-lo.</p><div class="form-actions"><button class="secondary" id="cancelImport">Cancelar</button><button class="primary" id="confirmImport">Importar</button></div>');
    $("#cancelImport").addEventListener("click",()=>{importCandidate=null;openSettings();});
    $("#confirmImport").addEventListener("click",()=>{if(persist(importCandidate,{replace:true})){importCandidate=null;closeModal();navigate();render();toast("Backup restaurado.");}});
  }catch(err){toast("Não foi possível importar: "+err.message);}
});
render();updateClocks();setInterval(updateClocks,1000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)updateClocks();});
window.addEventListener("pageshow",()=>updateClocks());
if("serviceWorker" in navigator){
  navigator.serviceWorker.addEventListener("message",e=>{if(e.data?.type==="OPEN_REVIEW")openReview();});
  if(location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1"){
    window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(err=>console.warn("PWA:",err)));
  }
}
if(location.hash==="#revisao"){history.replaceState(null,"",location.pathname+location.search+"#checkin");render();}
