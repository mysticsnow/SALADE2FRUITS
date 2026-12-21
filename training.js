
const plan=()=>db.plan;
const reps=(m,n=m.n)=>n+(m.seconds||E(m.id).sec?' s':'')+(E(m.id).one?' / côté':'');
const loadText=m=>E(m.id).db?(m.kg?`${E(m.id).eq.includes('D')?'2 × ':''}${kg(m.kg)}`:'Charge libre'):equipment(E(m.id));
const isTimed=b=>['Tabata','Intervals'].includes(b.title);
const signature=p=>JSON.stringify(p.blocks);
function renderPlan(){
 const p=plan();if(!p)return go('home');
 const fav=db.saved.some(x=>signature(x)===signature(p));
 shell(`<div class="line"><div class="flex">${I('clock',20)}<b>${total(p)} min</b> · ${p.c.mode==='auto'?'Hybride':modes[p.c.mode]}</div>${btn('favorite',I('heart',25,fav),'flat '+(fav?'orange':''),fav?'Retirer des favoris':'Ajouter aux favoris')}</div>
 <details><summary>Échauffement <small>Hors chrono</small></summary><p>Commence par 2 min de marche active et de mobilité douce. Répète les premiers gestes de la séance sans charge, puis avec une charge légère à ton rythme.</p>${btn('warm','Lancer 5 minutes','secondary')}</details>
 ${p.blocks.map((b,i)=>`<section class="block"><div class="bar"><span class="num orange">${pad(i+1)}</span><h2 class="grow">${esc(b.title)}</h2><strong>${b.mins} min</strong>${b.moves.length?icon('lock:'+i,b.lock?'lock':'unlock',b.lock?'Déverrouiller':'Verrouiller',b.lock?'flat orange':'flat')+(!b.lock?icon('refresh:'+i,'shuffle','Changer les exercices'):''):''}</div>
 <small>${esc(details(b))}</small>${b.kind==='s'?`<small>${esc(b.note)}</small>`:''}
 ${b.moves.map((m,j)=>`<div class="row"><button type="button" class="grow" data-act="edit:${i}:${j}" style="text-align:left;justify-content:start"><strong>${isTimed(b)?(b.title==='Tabata'?'20 s':[30,40,45][b.level]+' s'):reps(m)}</strong><span>${E(m.id).name}<small>${loadText(m)}${m.why?' · '+esc(m.why):''}</small></span></button>${icon('edit:'+i+':'+j,'edit','Ajuster ou remplacer','flat',17)}${video(m.id)}</div>`).join('')}</section>`).join('')}
 <details><summary>Retour au calme <small>Hors chrono</small></summary><p>Marche doucement pendant 2 minutes, puis relâche les épaules et ralentis ta respiration. Ajoute des mouvements doux selon ton ressenti.</p>${btn('cool','Lancer 3 minutes','secondary')}</details>
 <div class="actions">${btn('start',I('play',19)+'Démarrer la séance','primary')}</div>
 <div class="grid gap">${btn('go:setup','Personnaliser','secondary')}${btn('regen','Régénérer','secondary')}</div><small class="gap">Le chrono fixe la limite de chaque bloc. Ajuste tes répétitions et tes charges pour garder un geste maîtrisé. Arrête-toi en cas de douleur.</small>`,p.title)
}
function editMove(i,j){
 const b=plan().blocks[i],m=b.moves[j],e=E(m.id);
 const alt=list.filter(x=>x.use!==(b.kind==='s'?'m':'s')&&enabled(x,plan().c)&&!plan().c.sore.some(g=>involved(x).includes(g))&&!plan().blocks.some(a=>a.moves.some(v=>v.id===x.id))&&!(plan().c.mode==='cardio'&&(x.db||x.eq.includes('K')))).sort((a,z)=>(z.g===e.g)-(a.g===e.g));
 show(e.name,`<p>${equipment(e)} · ${groups[e.g]}</p>${video(e.id,'Voir la démo')}<form id="edit" data-i="${i}" data-j="${j}" class="stack gap">
 ${isTimed(b)?'':inp('n',e.sec?'Durée en secondes':'Répétitions'+(e.one?' par côté':''),m.n,'min="1" max="300" required')}
 ${e.db?inp('kg','Charge par haltère (kg)',m.kg||'','min="0.1" max="25" step="any" placeholder="Libre"')+'<small>Jusqu’à 10 kg, puis 12,5 / 15 / 17,5 / 20 / 25 kg.</small>':''}
 ${submit('Appliquer')} </form><h3>Remplacer par</h3>${e.eq.includes('R')&&alt.some(a=>a.id===157)?btn(`replace:${i}:${j}:157`,'Jumping Jacks · même durée','secondary'):''}<input id="findAlt" placeholder="Rechercher un mouvement" aria-label="Rechercher un mouvement">${alt.map(a=>btn(`replace:${i}:${j}:${a.id}`,`<span>${a.name}<small>${equipment(a)} · ${groups[a.g]}</small></span>${I('right',18)}`,'row choice')).join('')}`)
}
function newDraft(){return {sets:{},rounds:0,log:[],used:[],wodTime:null}}
function persistTimer(){
 if(!timer||timer.free)return;
 db.active={...timer,stored:elapsed(),draft};save()
}
function elapsed(){return timer?Math.max(0,timer.spent+(timer.since?(Date.now()-timer.since)/1000:0)):0}
const nowBlock=()=>timer.free||plan().blocks[timer.i];
let soundCtx,awake,beat,lastTick='',countdown=0;
function audioReady(){try{soundCtx??=new (window.AudioContext||window.webkitAudioContext)();soundCtx.resume()}catch{}}
function beep(high=false){
 if(!db.sound||plan()?.c.quiet||!soundCtx)return;
 try{const o=soundCtx.createOscillator(),g=soundCtx.createGain(),t=soundCtx.currentTime;o.frequency.value=high?960:630;g.gain.setValueAtTime(.14,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);o.connect(g);g.connect(soundCtx.destination);o.start();o.stop(t+.3)}catch{}
}
async function wake(){try{if(!awake||awake.released)awake=await navigator.wakeLock?.request("screen")}catch{}}
function release(){awake?.release().catch(()=>{});awake=null;clearInterval(beat)}
function begin(free=null,restart=false){
 audioReady();wake();
 if(restart){timer={...db.active,spent:db.active.stored,since:0};draft=timer.draft;delete timer.draft;countdown=0}
 else{
  draft=newDraft();timer={i:0,spent:0,since:0,free,restUntil:0,stamp:day()};countdown=Date.now()+3000
 }
 screen='timer';window.scrollTo(0,0);lastTick='';persistTimer();drawTimer();beat=setInterval(tick,180)
}
function drawTimer(){
 const b=nowBlock(),free=timer.free;
 root.innerHTML=`<main class="shell clock"><div class="bar">${icon('exit','close','Quitter')}<b class="big">${esc(b.title)} · ${b.mins}′</b>${icon('sound',db.sound&&!plan()?.c.quiet?'sound':'mute','Son')}</div>
 <div class="ring"><div><div class="digits num" id="digits"></div><strong id="phase" class="tiny"></strong></div></div><div id="work"></div>
 <div class="actions">${btn('pause','Pause','primary')}${icon('next','next','Terminer ce bloc','icon',27)}</div>
 ${!free?`<div class="line gap">${btn('exit','Terminer la séance','plain')}${btn('wide','Plein écran','plain')}</div>`:''}</main>`;
 tick(true)
}
function tick(force=false){
 if(!timer||screen!=='timer')return;
 if(countdown){
  const n=Math.ceil((countdown-Date.now())/1000);
  if(n>0){if(lastTick!==n){lastTick=n;$('#digits').textContent=n;$('#phase').textContent='PRÉPARE-TOI';$('#work').innerHTML=`<h2>${esc(nowBlock().title)}</h2>`;$('[data-act="pause"]').textContent='Démarrer maintenant';beep()}return}
  countdown=0;timer.since=Date.now();beep(true);persistTimer()
 }
 let t=Math.floor(elapsed()),b=nowBlock();
 while(t>=b.mins*60){
  if(!advance(true))return;
  b=nowBlock();t=Math.floor(elapsed())
 }
 const p=phase(b,t,draft.rounds),rest=Math.ceil(timer.restUntil-t),isRest=rest>0&&b.kind==='s',time=isRest?Math.min(rest,p.left):p.sec;
 const key=[timer.i,t,timer.since,draft.rounds,rest].join(':');
 if(key===lastTick&&!force)return;
 lastTick=key;
 if(timer.since&&!force){if(time<=3)beep();else if(t>0&&(p.pause!==timer.wasPause||t%60===0||rest===0))beep(true)}
 timer.wasPause=p.pause;
 if(t%10===0)persistTimer();
 $('#digits').textContent=mm(time);
 $('#phase').textContent=isRest?'REPOS':p.pause?'RÉCUPÉRATION':p.all?'TEMPS RESTANT':p.labels.toUpperCase();
 const ring=$('.ring');
 let span=p.all?b.mins*60:60;
 if(b.title==='E2MOM')span=120;
 if(b.title==='E3MOM')span=180;
 if(b.title==='Tabata')span=p.pause?(t%300>=240?60:10):20;
 if(b.title==='Intervals'){span=[30,40,45][b.level];if(p.pause)span=60-span}
 ring.style.setProperty('--angle',360*time/(isRest?b.rest:span)+'deg');
 ring.style.setProperty('--orange',p.pause||isRest?'#30688a':'#ff5515');
 $('[data-act="pause"]').innerHTML=timer.since?I('pause')+'Pause':I('play')+'Reprendre';
 let html='';
 if(!p.all&&b.moves.length){
  const m=b.moves[p.idx],e=E(m.id),next=b.moves[(p.idx+1)%b.moves.length],delta=p.delta*(e.sec?5:1);
  html=`<h2>${p.pause?'Ensuite · ':''}${isTimed(b)?'':reps(m,m.n+delta)+' '}${e.name}</h2><b>${loadText(m)}</b><div>${video(m.id,'Voir la démo')}</div>
   <div class="panel gap"><div class="line"><span><small>${p.pause?'BLOC RESTANT':'À SUIVRE'}</small><b>${p.pause?mm(p.left):b.title==='Death By'?'Une étape de plus':(isTimed(b)?'':reps(next)+' ')+E(next.id).name}</b></span><b>${p.labels}</b></div></div>`
 }else{
  html=`<div class="small">${esc(details(b))}</div>`+b.moves.map((m,j)=>`<div class="row"><span class="grow"><b>${reps(m,Math.max(E(m.id).sec?5:2,m.n+p.delta*(E(m.id).sec?2.5:1)))} ${E(m.id).name}</b><small>${loadText(m)}</small></span>${b.kind==='s'?btn('sets:'+j,draft.sets[m.id]?.rows?.length?'Saisi ✓':'Saisir','chip'):''}${video(m.id)}</div>`).join('')
 }
 if(b.kind==='s'){
  if(!p.all)html+=btn('sets:'+p.idx,'Saisir mes séries','plain');
  if(b.rest)html+=btn('rest',isRest?'Reprendre le travail':'Repos · '+b.rest+' s','secondary gap')
 }
 if(b.kind==='m'&&p.all)html+=`<div class="line gap">${icon('round-','minus','Annuler le dernier tour','icon')}<b>${draft.rounds} tour(s)</b>${btn('round+',I('plus',17)+'Tour','chip active')}</div>`;
 const work=$('#work');if(work.dataset.last!==html){work.innerHTML=html;work.dataset.last=html}
}


function pauseTime(){if(timer?.since){timer.spent=elapsed();timer.since=0;persistTimer();tick(true)}}
function stopTime(){release();timer=null;countdown=0;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
function markBlock(t){
 const b=nowBlock();draft.log.push({i:timer.i,seconds:t});
 if(t>0){let moves=b.moves;if(b.title==='EMOM'||b.method==='EMOM force')moves=moves.slice(0,Math.ceil(t/60));
 draft.used=uniq([...draft.used,...moves.map(m=>m.id)])}
 if(b.kind==='m')draft.wodTime=t
}
function advance(auto){
 const b=nowBlock(),limit=b.mins*60,n=auto?limit:Math.min(limit,Math.round(elapsed())),running=timer.since>0,over=auto?Math.max(0,elapsed()-limit):0;
 if(timer.free){beep(true);stopTime();go('plan',{},true);return false}
 markBlock(n);beep(true);countdown=0;
 if(timer.i===plan().blocks.length-1){endTraining(false);return false}
 timer.i++;timer.since=running?Date.now():0;timer.spent=over;timer.restUntil=0;lastTick='';persistTimer();
 if(!auto)drawTimer();else{document.querySelector('.clock .bar b').textContent=nowBlock().title+' · '+nowBlock().mins+'′';window.scrollTo(0,0)}
 return true
}
function endTraining(partial){
 if(partial)markBlock(Math.floor(elapsed()));
 draft.partial=partial;draft.date=timer.stamp;stopTime();db.active={review:true,draft};save();go('finish',{},true)
}
function setsUI(j){
 const b=plan().blocks.find(b=>b.kind==='s'),m=b.moves[j],e=E(m.id),log=draft.sets[m.id];
 if(timer)pauseTime();
 const count=log?.rows?.length||(b.method==='EMOM force'?Math.ceil((b.mins-j)/b.moves.length):b.rounds);
 show('Mes séries',`<div class="panel"><b>${e.name}</b><small>${details(b)} · ${reps(m)}</small></div>
 <form id="sets" data-j="${j}"><div class="logrow tiny"><b>N°</b><b>${e.db?'Kg par haltère':'Matériel'}</b><b>${e.sec?'Secondes':'Reps'}</b>${I('check',17)}</div>
 <div id="setrows">${Array.from({length:count},(_,r)=>setRow(b,m,r,log?.rows?.[r])).join('')}</div>
 <small>${e.one?'Saisie par côté. ':''}Décoche les séries non réalisées.${e.db?' Jusqu’à 10 kg ou 12,5 / 15 / 17,5 / 20 / 25 kg.':''}</small>
 ${btn('extraSet:'+j,I('add',19)+'Ajouter une série','plain')}
 <b>Répétitions en réserve</b><small>Sur la dernière série, si applicable</small>${seg('rir',['0','1','2','3','4+'],log?.rir??-1)}
 ${submit('Enregistrer','check')}</form>`)
}
function setRow(b,m,r,v){
 const e=E(m.id);
 return `<div class="logrow"><strong>${r+1}</strong>${e.db?`<input type="number" step="any" min="0.1" max="25" inputmode="decimal" name="kg" value="${v?.kg||m.kg||''}" placeholder="kg" aria-label="Charge ${r+1}">`:`<small>${e.eq.includes('K')?'20 kg':'—'}</small>`}<input type="number" min="1" max="600" name="reps" value="${v?.reps||Math.max(1,m.n-(b.method==='Pyramide'?r:0))}" aria-label="Répétitions ${r+1}"><input type="checkbox" checked name="done" aria-label="Série ${r+1} terminée"></div>`
}
function storeSets(form,fd){
 const b=plan().blocks.find(b=>b.kind==='s'),m=b.moves[form.dataset.j],rows=[];
 for(const r of form.querySelectorAll('#setrows .logrow')){
  if(!r.querySelector('[name=done]').checked)continue;
  const kg=Number(r.querySelector('[name=kg]')?.value)||null,reps=Number(r.querySelector('[name=reps]').value);
  if(E(m.id).db&&!validKg(kg))throw Error('Indique une charge disponible pour chaque série cochée.');
  if(!reps)throw Error('Indique les répétitions ou la durée.');
  rows.push({kg,reps})
 }
 draft.sets[m.id]={rows,rir:fd.has('rir')?+fd.get('rir'):null,complete:rows.length>=b.rounds};
 closeModal();if(timer){persistTimer();tick(true);toast('Séries enregistrées. Chrono en pause.')}else{db.active.draft=draft;save();renderFinish()}
}
function renderFinish(){
 const b=plan().blocks.find(b=>b.kind==='s'),w=plan().blocks.find(b=>b.kind==='m'),done=draft.log.reduce((n,x)=>n+x.seconds,0);
 shell(`<div class="panel"><b>${esc(plan().title)}</b><p>${mm(done)} d’effort et de récupération ${w&&draft.wodTime!=null?' · WOD '+mm(draft.wodTime):''}</p></div>
 ${b?'<h2>Mes séries</h2>'+b.moves.map((m,j)=>linkRow('sets:'+j,E(m.id).name,draft.sets[m.id]?.rows?.length?draft.sets[m.id].rows.length+' série(s) enregistrée(s)':'Saisir les résultats')).join(''):''}
 <form id="finish" class="stack gap">${sel('status',{full:'Terminée',part:'Partiellement réalisée'},draft.partial?'part':'full','Séance')}
 ${w?`<div class="grid">${inp('rounds','Tours complets',draft.rounds,'min="0" max="999"')}${inp('reps','Reps en plus',draft.reps||0,'min="0" max="9999"')}</div>`:''}
 ${effort(draft.rpe||7)}<label>Notes<textarea name="notes" maxlength="1600" placeholder="Sensations, adaptations…">${esc(draft.notes)}</textarea></label>
 ${submit('Enregistrer la séance','check')}${btn('abandon','Quitter sans enregistrer','plain')}</form>`,'Bilan de séance')
}
function finishHome(fd){
 const p=plan(),parts=draft.log.reduce((n,x)=>n+x.seconds,0),used=uniq([...draft.used,...Object.keys(draft.sets).filter(i=>draft.sets[i].rows.length).map(Number)]);
 const groups=uniq([...used.flatMap(i=>involved(E(i))),...(draft.log.some(x=>x.seconds&&p.blocks[x.i].kind==='r')?['qu','ca','en']:[])]);
 const h={id:Date.now(),date:draft.date,title:p.title,partial:fd.get('status')==='part',seconds:parts,min:Math.ceil(parts/60),plan:clone(p),used,groups,sets:draft.sets,rounds:+fd.get('rounds'),reps:+fd.get('reps'),rpe:+fd.get('rpe'),notes:fd.get('notes'),wodTime:draft.wodTime};
 delete db.active;draft={};record(h)
}

