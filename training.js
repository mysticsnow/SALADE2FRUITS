
const plan=()=>db.plan;
const reps=(m,n=m.n)=>n+(m.seconds||E(m.id).sec?' s':'')+(E(m.id).one&&!m.seconds?' / côté':'');
const loadText=m=>E(m.id).db?(m.kg?`${E(m.id).eq.includes('D')?'2 × ':''}${kg(m.kg)}`:'Charge libre'):equipment(E(m.id));
const isTimed=b=>b.guided||b.kind==='f'||['Tabata','Intervals'].includes(b.title);
const signature=p=>JSON.stringify(p.blocks,(k,v)=>['uid','lock'].includes(k)?undefined:v);
const rollTime=b=>b.guided||b.kind==='f'?b.on:b.title==='Tabata'?20:[30,40,45][b.level];
const timeLabel=p=>total(p)===coreTime(p)?`${total(p)} min`:`${coreTime(p)} + ${total(p)-coreTime(p)} min`;
const blockName=b=>b.kind==='m'?'Metcon · '+b.title:b.kind==='f'?'Finisher · '+b.title:b.title;
const labelFor=(b,m,delta=0)=>isTimed(b)?rollTime(b)+' s':reps(m,Math.max(b.title==='Ladder ↓'?(m.seconds||E(m.id).sec?5:2):1,m.n+delta*((m.seconds||E(m.id).sec)?(b.title==='Death By'?5:2.5):1)));
const shortTime=p=>`<div class="durationInfo"><b>${timeLabel(p)}</b>${total(p)!==coreTime(p)?`<small>${total(p)} min au total</small>`:''}</div>`;
function renderPlan(){
 const p=plan();if(!p)return go('home');
 const fav=db.saved.some(x=>signature(x)===signature(p));
 shell(`<div class="line intro">${shortTime(p)}<small>${specialPlan(p)?'Séance guidée':modes[p.c.mode]}</small>${btn('favorite',I('heart',24,fav),'flat '+(fav?'orange':''),fav?'Retirer des favoris':'Ajouter aux favoris')}</div>
 ${goalCard(p.c)}${specialPlan(p)?`<p class="small gap">${esc(p.reason)}</p>${btn('week-open:'+p.routine,p.routine==='cardio'?'Choisir le cardio et la durée':'Choisir la durée','outline gap')}`:''}
 ${p.timingNote?`<p class="small">${esc(p.timingNote)}</p>`:''}
 ${summaryStrip(p)}${prepList(p)}
 ${btn('start',I('play',18)+'Démarrer la séance','primary gap')}
 ${specialPlan(p)?'':`<details><summary>Échauffement <small>Hors chrono</small></summary><p>Commence par 2 min de marche active et de mobilité douce. Répète les premiers gestes sans charge, puis avec une charge légère à ton rythme.</p>${btn('warm','Lancer 5 minutes','secondary')}</details>`}
 <div id="timeline">${timeline(p)}</div>
 ${specialPlan(p)?'':`<details><summary>Retour au calme <small>Hors chrono</small></summary><p>Marche doucement pendant 2 minutes, puis relâche les épaules et ralentis ta respiration.</p>${btn('cool','Lancer 3 minutes','secondary')}</details>`}
 <div class="actions">${btn('start',I('play',18)+'Démarrer la séance','primary')}</div>
 ${specialPlan(p)?btn('go:program','Ma semaine','secondary gap'):`<div class="grid gap">${btn('go:setup' ,'Personnaliser','secondary')}${btn('v-regen','Régénérer','secondary')}</div>`}`,esc(p.title))
}
function summaryStrip(p){
 return `<div class="strip ${specialPlan(p)?'guided52':''}">${p.blocks.map((b,i)=>b.kind==='t'?'':btn('v-jump:'+i,`<span>${esc(b.kind==='m'?'Metcon':b.kind==='f'?'Finisher':b.title)}</span><b>${b.kind==='f'?'+':''}${b.mins}′</b>`,timer?.i===i?'currentTab':'')).join('')}</div>`
}
function stimulusUI(b){
 return `<div class="stimulus" lang="${b.guided?'fr':'en'}"><b>Stimulus</b> ${esc(stimulus(b,plan().c))}</div>`
}
function moveRow(b,i,m,j,editable,live){
 const e=E(m.id),old=resistance(b)?lastSets(m.id)[0]?.rows.at(-1):null;
 const sub=[loadText(m),m.why,m.tempo?'Tempo '+m.tempo:'',m.memo].filter(Boolean).map(esc).join(' · ');
 const history=old?`<small>Dernière fois · ${old.reps}${e.sec?' s':' reps'}${old.kg?' à '+kg(old.kg):''}</small>`:'';
 const body=`<span class="rep" data-rep="${j}">${labelFor(b,m)}</span><span class="grow"><b>${e.name}</b><small>${sub}</small>${history}</span>`;
 const logged=draft.perBlock?.[b.uid]?.[m.id]?.rows?.length;
 return `<div class="exercise" data-move="${j}">${editable?btn(`v-move:${i}:${j}`,body,'movement','Modifier '+e.name):`<div class="movement">${body}</div>`}<div class="exerciseTools">${editable?icon(`v-move:${i}:${j}`,'edit','Ajuster ou remplacer '+e.name,'flat',17):''}${video(m.id)}</div>
 ${!live&&gearOptions(b,m).length?btn('plan-tools:'+i+':'+j,'Variante','toolChoice','Variante de '+e.name):''}
 ${live&&resistance(b)&&i<=timer.i?'<div class="seriesActions">'+btn(`sets:${i}:${j}`,logged?`${logged} ${logged===1?'série':'séries'} ✓`:'Saisir mes séries','logbutton')+(i===timer.i&&!b.lock&&!e.sec&&b.focus!=='skill'&&b.focus!=='complex'?btn('plan-rate:'+i+':'+j,'Ajuster · RIR','rateBtn','Ajuster le RIR de '+e.name):'')+'</div>':''}</div>`
}
function timeline(p,live=false){
 const idx=live?timer.i:-1,fin=p.blocks.find(b=>b.kind==='f');
 const html=p.blocks.map((b,i)=>{
  const current=i===idx,done=live&&i<idx,modifiable=!done&&!b.lock&&!b.guided,number=p.blocks.slice(0,i+1).filter(x=>x.kind!=='t').length;
  const log=done?draft.log.find(x=>x.i===i):null;
  const status=done?(log?.outcome==='skip'?'Interrompu':log?.outcome==='unknown'?'Limite atteinte':log?.seconds===0?'Passé':'Terminé'):current?'En cours':live?'À venir':'';
  if(b.kind==='t')return `<div class="transition ${current?'now':''}" id="block${i}"><span>${done?'✓ ':''}Transition · ${b.mins} min</span>${current?'<b>En cours</b>':''}</div>`;
  const actions=done||b.guided?'':b.kind==='f'?(!current?btn('v-fin','Modifier','chip'):''):icon('v-block:'+i,'more','Options du bloc '+blockName(b),'icon');
  return `<section id="block${i}" class="workblock ${current?'now':done?'completed':''}"><div class="bar"><div class="grow"><span class="eyebrow">${status?status+' · ':''}Bloc ${pad(number)} ${b.lock?' · Verrouillé':''}</span><h2>${esc(blockName(b))}</h2></div><b class="minutes">${b.kind==='f'?'+':''}${b.mins} min</b>${actions}</div>
  <div class="instruction">${esc(details(b))}${resistance(b)&&b.note&&b.method!=='EMOM force'?`<small>${esc(b.note)}</small>`:''}${b.memo?`<p>${esc(b.memo)}</p>`:''}</div>
  ${log?.outcome==='finished'?`<small class="doneRace52">Temps ${mm(log.seconds)} · Marge ${mm(log.remaining)}</small>`:''}
  ${setupGuide(b,i,live,done)}
  ${current&&!b.lock&&b.kind==='m'?'<div class="v5fast">'+btn('plan-scale:'+i+':-1','Trop difficile','outline')+btn('plan-scale:'+i+':1','Trop facile','outline')+'</div>':''}
  ${b.cadence?'<p class="cadNote">'+esc(b.cadence)+'</p>':''}
  ${intervalNote(b)}
  ${stimulusUI(b)}
  ${b.moves.map((m,j)=>moveRow(b,i,m,j,modifiable,live)).join('')}
  <div class="toolrow">${modifiable&&b.moves.length&&b.title!=='Death By'?btn('v-addmove:'+i,I('plus',15)+'Exercice','subtle'):''}
  ${!done&&coreBlock(b)?btn('v-block:'+i,I(b.lock?'lock':'config',16)+'Bloc','subtle'):''}</div>
  ${current&&resistance(b)&&b.rest?btn('rest','Repos · '+b.rest+' s','secondary gap'):''}
  ${current&&againstClock(b)?btn('next','Passer sans valider le temps','plain gap'):''}
  ${current&&countLaps(b)?`<div class="line gap">${icon('round-','minus','Annuler le dernier tour','icon')}<b id="tour">${draft.rounds} ${draft.rounds===1?'tour':'tours'}</b>${btn('round+',I('plus',17)+'Tour','chip active')}</div>`:''}</section>`
 }).join('');
 if(live&&p.blocks[idx]?.kind==='f')return html;
 const goal=p.acceptedMins??p.c.mins,diff=coreTime(p)-goal;
 const adjust=diff?`<div class="info"><strong>${coreTime(p)} min de séance · objectif ${goal} min</strong><p>Écart de ${diff>0?'+':''}${diff} min, hors suppléments. Les blocs verrouillés ou déjà lancés restent inchangés.</p><div class="toolrow">${btn('v-balance','Rééquilibrer','chip active')}${btn('v-accept','Garder cette durée','chip')}</div></div>`:'';
 return html+`<div class="adjust">${!fin?`<section class="bonus"><div class="kicker">En supplément</div><h2>Un finisher ?</h2><p class="small">Choisis maintenant ou décide après le dernier bloc.</p>${btn('v-fin',I('plus',18)+'Choisir un finisher','outline gap')}</section>`:''}
 ${adjust}${specialPlan(p)?'':btn('v-addblock',I('add',19)+'Ajouter un bloc','plain gap')}</div>`
}

function newDraft(){return {splits:{},feedback:{},sets:{},perBlock:{},rounds:0,log:[],used:[],wodTime:null}}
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
 if(db.voice)window.speechSynthesis?.getVoices();
 if(restart){
  timer={...db.active,spent:db.active.stored,since:0};draft=timer.draft;delete timer.draft;countdown=0;
  if(timer.waiting){showDecision();return}
 }else{
  draft=newDraft();draft.initialWods={};timer={i:0,spent:0,since:0,free,restUntil:0,stamp:day()};countdown=Date.now()+(db.delay||3)*1000
 }
 screen='timer';window.scrollTo(0,0);lastTick='';audioReady();wake();persistTimer();drawTimer();
 if(!timer||timer.waiting)return;
 if(restart&&timer.i>0)jumpTo(timer.i);
 beat=setInterval(tick,180)
}
function jumpTo(i){
 const el=$('#block'+i);
 if(el?.getBoundingClientRect)window.scrollTo(0,Math.max(0,window.scrollY+el.getBoundingClientRect().top-($('.timerTop')?.offsetHeight||0)-10))
}
function drawTimer(){
 const b=nowBlock(),free=timer.free;
 if(!free&&b.kind==='m'){
  draft.initialWods??={};
  if(draft.initialWods[timer.i]==null)draft.initialWods[timer.i]=benchKey(b);
  else if(draft.initialWods[timer.i]!==benchKey(b))draft.editedWod=true
 }
 root.innerHTML=`<main class="shell session">
 <section class="timerTop">
 <div class="bar">${icon('exit','close','Quitter ou mettre en pause')}${btn('v-current',esc(blockName(b))+' · '+b.mins+'′','liveTitle grow')}${icon('sound',db.sound&&!plan()?.c.quiet?'sound':'mute','Son')}</div>
 <div class="clockface"><div><div class="digits num" id="digits" role="timer"></div><b id="phase" class="eyebrow"></b></div>
 <div class="timeLeft"><small>${againstClock(b)?'Reste':'Bloc'} <b id="blockLeft"></b></small><small>Séance <b id="totalLeft"></b></small></div></div>
 <div id="effortNow"></div><small id="nextUp"></small>
 ${intervalLength(b)?btn('markInterval','Effort terminé · mesurer le repos','capture')+'<button type="button" class="coachTip" id="coachTip" data-act="plan-tip" hidden></button>':''}
 <div class="grid controls">${btn('pause','Pause','primary')}${againstClock(b)?btn('race-stop','J’ai terminé','raceStop52'):btn('next',(free?'Terminer':b.kind==='f'?'Bilan':'Suivant')+I('next',17),'secondary','Terminer ce bloc')}</div></section>
 ${free?`<h2>${esc(b.title)}</h2><p>${esc(b.note)}</p>${stimulusUI(b)}`:`
 <div class="subnav">${btn('v-current','Bloc en cours','subtle')}${btn('wide','Plein écran','subtle')}</div>
 ${summaryStrip(plan())}<div id="timeline">${timeline(plan(),true)}</div>
 ${btn('exit','Terminer la séance','plain gap')}`}</main>`;
 lastTick='';tick(true)
}
function freezeRace(){
 if(!timer||timer.free||timer.waiting||countdown||!againstClock(nowBlock()))return;
 const b=nowBlock(),t=elapsed();
 if(t>=b.mins*60)return tick(true);
 if(t<1)return toast('Attends le départ du chrono.');
 timer.spent=t;timer.since=0;persistTimer();tick(true);
 const time=Math.floor(t),left=b.mins*60-time;
 show('Chrono arrêté',`<div class="stack"><div class="race52"><strong>${esc(b.title)}</strong><div class="raceTime52"><span><small>Temps</small><b>${mm(time)}</b></span><span><small>Limite</small><b>${mm(b.mins*60)}</b></span><span><small>Marge</small><b>${mm(left)}</b></span></div></div>
 <p>As-tu terminé tout le travail prévu ?</p>${btn('race-confirm:'+timer.i,'Valider et continuer','primary')}${btn('continue','Reprendre le chrono','outline')}${btn('next','Arrêter sans valider','plain')}</div>`)
}
function updateDigits(sec,caption,left){
 $('#digits').textContent=sec;$('#phase').textContent=caption;
 $('#blockLeft').textContent=mm(left);
 const remain=timer.free?0:plan().blocks.slice(timer.i+1).reduce((a,b)=>a+b.mins*60,0);
 $('#totalLeft').textContent=mm(left+remain);
 const mt=$('#modalTime');if(mt)mt.textContent=sec+' · '+(countdown?'Départ':timer.since?'Chrono en cours':'En pause')
}
function tick(force=false){
 if(!timer||screen!=='timer'||timer.waiting)return;
 const stop=$('[data-act="race-stop"]');if(stop)stop.disabled=!!countdown||elapsed()<1;
 if(countdown){
  const n=Math.ceil((countdown-Date.now())/1000);
  if(n>0){if($('[data-act="markInterval"]'))$('[data-act="markInterval"]').disabled=true;if(lastTick!==n||force){lastTick=n;updateDigits('00:'+pad(n),'Prépare-toi',nowBlock().mins*60);$('[data-act="pause"]').textContent='Démarrer';if(!force)beep()}return}
  timer.since=countdown;countdown=0;beep(true);persistTimer()
 }
 let t=Math.floor(elapsed()),b=nowBlock();
 if(t>=b.mins*60){advance(true);return}
 const p=phase(b,t,draft.rounds),rest=Math.ceil(timer.restUntil-t),isRest=rest>0&&resistance(b),time=isRest?Math.min(rest,p.left):p.sec;
 const key=[timer.i,t,timer.since,draft.rounds,rest].join(':');
 if(key===lastTick&&!force)return;
 lastTick=key;
 if(timer.since&&!force){if(time<=3)beep();else if(t>0&&(p.pause!==timer.wasPause||(b.paced?timer.slot!==strengthAt(b,t).slot:t%(intervalLength(b)||60)===0)||rest===0))beep(true)}
 if(b.paced)timer.slot=strengthAt(b,t).slot;
 timer.wasPause=p.pause;
 if(t%10===0||force)persistTimer();
 const caption=!timer.since?'En pause':againstClock(b)?'Temps écoulé':isRest?'Repos':p.pause?'Récupération':b.paced||!p.all||['E2MOM','E3MOM'].includes(b.title)?p.labels:'Temps restant';
 updateDigits(mm(againstClock(b)?t:time),caption,p.left);updateCue(b,t,p);
 const pause=$('[data-act="pause"]');
 if(pause.dataset.run!==String(!!timer.since)){pause.dataset.run=!!timer.since;pause.innerHTML=timer.since?I('pause',18)+'Pause':I('play',18)+'Reprendre'}
 const r=$('[data-act="rest"]');if(r)r.textContent=isRest?'Écourter le repos':'Repos · '+b.rest+' s';
 if($('#tour'))$('#tour').textContent=draft.rounds+(draft.rounds===1?' tour':' tours');
 progressInterval(b,t);if(intervalLength(b))coachButton(b);
 const m=b.moves[p.idx];
 const finalRest=p.pause&&p.left===p.sec;
 const cue=nextCue(b,t);
 $('#effortNow').textContent=b.pairPace?cue+b.moves.map(a=>labelFor(b,a)+' '+E(a.id).name.replace('Dumbbell ','')).join(' + '):finalRest?'Fin du bloc après cette récupération.':!p.all&&m?(p.pause?'Ensuite · ':cue&&b.paced?'Série suivante · ':cue)+labelFor(b,m,p.delta)+' '+E(m.id).name+(m.kg?' · '+loadText(m):''):b.kind==='t'||b.guided&&!b.moves.length?b.note:'';
 document.querySelectorAll('.workblock.now .exercise').forEach((el,j)=>{
  el.classList.toggle('highlight',!p.all&&p.idx===j&&!p.pause);
  const label=labelFor(b,b.moves[j],p.delta);
  if(el.querySelector('.rep').textContent!==label)el.querySelector('.rep').textContent=label
 })
}
function pauseTime(){if(timer?.since){timer.spent=elapsed();timer.since=0;persistTimer();tick(true)}}
function stopTime(){window.speechSynthesis?.cancel();release();timer=null;countdown=0;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
function markBlock(t,outcome='skip'){
 const b=nowBlock();
 // Mesurer le repos est facultatif. Un relevé partiel ne donne pas le score.
 if(b.kind==='m'&&draft.initialWods?.[timer.i]&&draft.initialWods[timer.i]!==benchKey(b))draft.editedWod=true;
 if(intervalLength(b)){
  const expected=b.mins*60/intervalLength(b);
  draft.rounds=Object.keys(draft.splits?.[b.uid]||{}).length===expected?expected:null
 }
 if(b.kind==='m'&&!countLaps(b)&&!intervalLength(b))draft.rounds=null;
 const result=againstClock(b)?{outcome,remaining:Math.max(0,b.mins*60-t)}:{};
 if(b.kind==='m'&&t>0){
  draft.wodScores??={};
  draft.wodScores[timer.i]={rounds:draft.rounds??null,reps:0,...result}
 }
 draft.log.push({i:timer.i,seconds:t,rounds:b.kind==='m'?draft.rounds:null,...result});
 if(t>0){let moves=b.moves;if(b.paced&&!b.pairPace)moves=moves.slice(0,strengthAt(b,t-1).slot+1);if(b.guided||b.title==='EMOM'||b.method==='EMOM force'||b.kind==='f'||b.title==='Intervals')moves=moves.slice(0,Math.ceil(t/60));
 draft.used=uniq([...draft.used,...moves.filter(m=>E(m.id).use!=='f').map(m=>m.id)])}
 if(b.kind==='m'&&t>0)draft.wodTime=t
}
function advance(auto,finished=false){
 const b=nowBlock(),limit=b.mins*60,n=auto?limit:Math.min(limit,finished?Math.floor(elapsed()):Math.round(elapsed())),running=finished||timer.since>0,over=auto?Math.max(0,elapsed()-limit):0;
 if(timer.free){beep(true);stopTime();go('plan',{},true);return}
 // Suivre la transition uniquement si le bloc courant est encore à l'écran.
 const rect=auto?$('#block'+timer.i)?.getBoundingClientRect?.():null;
 const follow=!auto||window.scrollY<50||rect&&rect.bottom>($('.timerTop')?.offsetHeight||0)&&rect.top<window.innerHeight;
 const keepForm=modal.open&&auto&&b.kind!=='f'&&plan().blocks[timer.i+1]&&plan().blocks[timer.i+1].kind!=='f'&&(
  !!modal.querySelector('#sets, #finisher')||[...modal.querySelectorAll('form[data-i]')].some(f=>+f.dataset.i>timer.i+1));
 const editing=modal.open&&!keepForm;if(editing)closeModal();
 markBlock(n,finished?'finished':auto?'unknown':'skip');beep(true);countdown=0;
 if(b.kind==='f'){endTraining(false);return}
 timer.i++;timer.since=0;timer.spent=0;timer.restUntil=0;lastTick='';
 if(!nowBlock()||nowBlock().kind==='f'){timer.waiting=true;showDecision();return}
 if(nowBlock().kind==='m')draft.rounds=0;
 timer.since=running?Date.now():0;timer.spent=over;persistTimer();drawTimer();
 if(!timer||timer.waiting)return;
 if(!keepForm&&follow)jumpTo(timer.i);
 if(editing)toast('Bloc terminé. Les modifications non validées ont été annulées.')
}
function showDecision(){
 release();screen='decision';persistTimer();const b=nowBlock();
 const done=draft.log.reduce((n,x)=>n+x.seconds,0);
 root.innerHTML=`<main class="shell decision"><div class="kicker">Séance terminée · ${mm(done)}</div><h1>Un dernier bloc ?</h1>
 <p class="muted">Le chrono est arrêté. Le finisher s’ajoute à ta séance.</p>
 ${b?`<section class="workblock"><div class="bar"><h2>${esc(b.title)}</h2><b>+${b.mins} min</b></div><p>${esc(details(b))}</p>${stimulusUI(b)}
 ${b.moves.map((m,j)=>moveRow(b,timer.i,m,j,false,false)).join('')}</section>
 ${btn('v-launch',I('play',17)+'Lancer le finisher','primary gap')}${btn('v-fin','Changer de finisher','secondary gap')}`:finForm(null,true)}
 ${btn('v-skip','Passer au bilan sans finisher','outline gap')}</main>`;window.scrollTo(0,0)
}
function endTraining(partial){
 if(partial&&!timer.waiting)markBlock(Math.min(nowBlock().mins*60,Math.floor(elapsed())));
 draft.partial=partial;draft.date=timer.stamp;stopTime();db.active={review:true,draft};save();go('finish',{},true)
}

function plannedSets(b,j){
 return b.method==='EMOM force'?Math.max(0,Math.ceil((b.mins-j)/b.moves.length)):b.rounds
}
function setsUI(i,j){
 const b=plan().blocks[i],m=b.moves[j],e=E(m.id),log=draft.perBlock?.[b.uid]?.[m.id];
 const byNumber=new Map((log?.rows||[]).map((row,k)=>[row.slot??k,row]));
 const count=Math.max(plannedSets(b,j),...[...byNumber.keys()].map(n=>n+1));
 show('Mes séries',`<div class="panel"><b>${e.name}</b><small>${details(b)} · ${reps(m)}</small></div>
 <form id="sets" data-i="${i}" data-j="${j}">
 <div class="v5fast">${e.db?btn('five-kg:-1','− kg','secondary','Charge inférieure')+btn('five-kg:1','+ kg','secondary','Charge supérieure'):''}${btn('five-copy','Copier la série','outline')}</div><div class="logrow tiny"><b>N°</b><b>${e.db?'Kg par haltère':'Matériel'}</b><b>${e.sec?'Secondes':'Reps'}</b>${I('check',17)}</div>
 <div id="setrows">${Array.from({length:count},(_,r)=>setRow(b,m,r,byNumber.get(r),false)).join('')}</div>
 <small>${e.one?'Saisie par côté. ':''}Décoche les séries non réalisées.${e.db?' Jusqu’à 10 kg ou 12,5 / 15 / 17,5 / 20 / 25 kg.':''}</small>
 ${btn('extraSet:'+i+':'+j,I('add',19)+'Ajouter une série','plain')}
 <b>Répétitions en réserve</b><small>Sur la dernière série, si applicable</small>${seg('rir',['0','1','2','3','4+'],log?.rir??-1)}
 ${submit('Enregistrer','check')}</form>`)
}
function doneDefault(b,m,r,v,added){
 if(v||added)return true;
 const log=draft.perBlock?.[b.uid]?.[m.id];
 if(log)return false;
 if(timer&&nowBlock()===b){
  if(!b.paced)return r===0;
  const slot=strengthAt(b,Math.floor(elapsed()));
  return b.pairPace?r<slot.round:r*b.moves.length+b.moves.indexOf(m)<=slot.slot
 }
 return true
}
function setRow(b,m,r,v,added=v===undefined&&r>=plannedSets(b,b.moves.indexOf(m))){
 const e=E(m.id);
 return `<div class="logrow"><strong>${r+1}</strong>${e.db?`<input type="number" step="any" min="0.1" max="25" inputmode="decimal" name="kg" value="${v?.kg||m.kg||''}" placeholder="kg" aria-label="Charge ${r+1}">`:`<small>${e.eq.includes('K')?'20 kg':'—'}</small>`}<input type="number" min="1" max="600" name="reps" value="${v?.reps||Math.max(1,expectedSet(b,m,r)-(b.method==='Pyramide'?r:0))}" aria-label="Répétitions ${r+1}"><input type="checkbox" ${doneDefault(b,m,r,v,added)?'checked':''} name="done"  aria-label="Série ${r+1} terminée"></div>`
}
function storeSets(form,fd){
 const b=plan().blocks[form.dataset.i],m=b.moves[form.dataset.j],rows=[];
 for(const [slot,r] of Array.from(form.querySelectorAll('#setrows .logrow')).entries()){
  if(!r.querySelector('[name=done]').checked)continue;
  const kg=Number(r.querySelector('[name=kg]')?.value)||null,reps=Number(r.querySelector('[name=reps]').value);
  if(E(m.id).db&&!validKg(kg))throw Error('Indique une charge disponible pour chaque série cochée.');
  if(!reps)throw Error('Indique les répétitions ou la durée.');
  rows.push({kg,reps,slot})
 }
 draft.perBlock[b.uid]??={};draft.perBlock[b.uid][m.id]={rows,rir:rows.length&&fd.has('rir')?+fd.get('rir'):null,complete:rows.length>=plannedSets(b,+form.dataset.j)};
 const all=Object.values(draft.perBlock).map(x=>x[m.id]).filter(x=>x?.rows.length);
 if(all.length)draft.sets[m.id]={...all.at(-1),rows:all.flatMap(x=>x.rows)};
 else delete draft.sets[m.id];
 closeModal();if(timer){persistTimer();drawTimer();toast('Séries enregistrées.');suggestSets(+form.dataset.i,+form.dataset.j)}else{db.active.draft=draft;save();renderFinish()}
}
function attended(record,b,i){
 if(!Array.isArray(record.log))return true;
 return record.log.some(x=>x.i===i&&x.seconds>0)||Object.values(record.perBlock?.[b.uid]||{}).some(s=>s.rows?.length)
}
function roundScore(fd){
 const val=fd.get('rounds');
 return val==null||val===''?null:Number(val)
}
function scoredBlocks(p,record){
 const indices=p.blocks.flatMap((b,i)=>b.kind==='m'&&attended(record,b,i)?[i]:[]);
 return indices.map((i,k)=>({b:p.blocks[i],i,k,last:k===indices.length-1,suffix:k===indices.length-1?'':'_'+i}))
}
function finishFields(p,d){
 const slots=scoredBlocks(p,d);
 return slots.map(({b,i,k,last,suffix})=>{
  const log=d.log.find(x=>x.i===i);
  const score=d.wodScores?.[i]||{rounds:last?d.rounds:log?.rounds,reps:last?d.reps:0};
  const title=slots.length>1?'Metcon '+(k+1)+' · '+esc(b.title):esc(b.title);
  if(againstClock(b)){
   const r=raceData({...d,plan:p},b,i);
   const options=log.seconds>=b.mins*60?{unknown:'Temps écoulé · à préciser',cap:'Travail inachevé',finished:'Terminé à la limite'}:{finished:'Tout le travail est terminé',skip:'Arrêt avant la fin du travail'};
   return `<section><div id="result52-${i}" aria-live="polite">${racePanel({...d,plan:p},b,i)}</div>${sel('race_'+i,options,r?.status||(log.seconds<b.mins*60?'skip':'unknown'),title+' · résultat')}</section>`
  }
  if(!countLaps(b))return '';
  return `<section><h3>${title}</h3><div class="grid">${inp('rounds'+suffix,'Tours complets',score.rounds??'','min="0" max="999" placeholder="Facultatif"')}${inp('reps'+suffix,'Reps en plus',score.reps||0,'min="0" max="9999"')}</div></section>`
 }).join('')
}
function updateRaceFields(){
 for(const {b,i} of scoredBlocks(plan(),draft)){
  const el=$('#result52-'+i);if(el)el.innerHTML=racePanel({...draft,plan:plan()},b,i)
 }
}
function readWodScores(fd,p,d){
 const scores={};
 for(const {b,i,suffix,last} of scoredBlocks(p,d)){
  if(againstClock(b)){
   const t=d.log.find(x=>x.i===i)?.seconds,limit=b.mins*60;
   const val=fd.get('race_'+i)??raceData({...d,plan:p},b,i)?.status;
   const outcome=val==='finished'?'finished':t>=limit?(val==='cap'?'cap':'unknown'):'skip';
   scores[i]={rounds:null,reps:0,outcome,remaining:Math.max(0,limit-t)};
   continue
  }
  if(!countLaps(b)){
   const span=intervalLength(b),marks=Object.keys(d.splits?.[b.uid]||{}).length;
   scores[i]={automatic:true,rounds:span&&marks===b.mins*60/span?marks:null,reps:0};continue
  }
  const rounds=fd.get('rounds'+suffix),reps=fd.get('reps'+suffix);
  scores[i]={rounds:rounds==null?(d.wodScores?.[i]?.rounds??(last?d.rounds:null)??null):rounds===''?null:Number(rounds),
   reps:reps==null?d.wodScores?.[i]?.reps||0:+reps}
 }
 return scores
}
function renderFinish(){
 draft.rpe??=plan().c.rpeGoal||7;
 const visited=plan().blocks.filter((b,i)=>attended(draft,b,i)),bs=visited.filter(resistance),w=visited.findLast(b=>b.kind==='m'),done=draft.log.reduce((n,x)=>n+x.seconds,0);
 shell(`<div class="panel"><b>${esc(plan().title)}</b><p>${mm(done)} d’effort et de récupération ${w&&scoredBlocks(plan(),draft).length===1&&draft.wodTime!=null?' · WOD '+mm(draft.wodTime):''}</p>
 ${draft.log.map(x=>[plan().blocks[x.i],x]).filter(([b])=>b.kind!=='t').map(([b,x])=>`<div class="summaryLine"><span>${esc(blockName(b))}</span><b class="num">${mm(x.seconds)}</b></div>`).join('')}</div>
 ${bs.map(b=>'<h2>'+esc(b.title)+' · séries</h2>'+b.moves.map((m,j)=>{const n=draft.perBlock?.[b.uid]?.[m.id]?.rows?.length;return linkRow('sets:'+plan().blocks.indexOf(b)+':'+j,E(m.id).name,n?n+(n===1?' série enregistrée':' séries enregistrées'):'Saisir les résultats')}).join('')).join('')}
  <form id="finish" class="stack gap">${sel('status',{full:'Terminée',part:'Partiellement réalisée'},draft.partial?'part':'full','Séance')}
 ${finishFields(plan(),draft)}
 ${feedbackFields(plan(),draft)}
 ${effort(draft.rpe||plan().c.rpeGoal||7)}<label>Notes<textarea name="notes" maxlength="1600" placeholder="Sensations, adaptations…">${esc(draft.notes)}</textarea></label>
 ${submit('Enregistrer la séance','check')}${btn('abandon','Quitter sans enregistrer','plain')}</form>`,'Bilan de séance')
}
function finishHome(fd){
 const p=plan(),parts=draft.log.reduce((n,x)=>n+x.seconds,0),used=uniq([...draft.used,...Object.keys(draft.sets).filter(i=>draft.sets[i].rows.length).map(Number)]);
 const groups=uniq([...used.flatMap(i=>involved(E(i))),...(draft.log.some(x=>x.seconds&&(p.blocks[x.i].kind==='r'||p.blocks[x.i].type==='run'))?['qu','ca','en']:[])]);
 if(p.routine==='cardio'&&draft.log.some(x=>x.seconds&&p.blocks[x.i].guided))groups.push(...(p.place==='bike'?['qu','gl','en']:['qu','ca','en']).filter(g=>!groups.includes(g)));
 const wodScores=readWodScores(fd,p,draft);
 const lastScore=Object.values(wodScores).at(-1);
 const log=draft.log.map(x=>wodScores[x.i]?{...x,...wodScores[x.i]}:x);
 const h={id:Date.now(),wodScores,editedWod:!!draft.editedWod,date:draft.date,title:p.title,partial:fd.get('status')==='part',seconds:parts,min:Math.ceil(parts/60),plan:clone(p),used,groups,sets:draft.sets,perBlock:draft.perBlock,log,feedback:extractFeedback(fd,p),splits:draft.splits,splitSnapshots:draft.splitSnapshots,changes:draft.changes||[],rounds:lastScore?.rounds??null,reps:lastScore?.reps??0,rpe:+fd.get('rpe'),notes:fd.get('notes'),wodTime:draft.wodTime};
 record(h)
}

