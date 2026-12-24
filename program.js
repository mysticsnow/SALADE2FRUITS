
// Le calendrier ne dépend pas du nombre de séances de la semaine. Les jours de box
// et les séances partielles influencent la récupération, sans avancer le curseur.
const weeks=[
 {name:'Calibration',goals:[8,7,8,7],copy:'Repère tes charges de travail et mesure le repos entre les tours. Garde des répétitions en réserve.'},
 {name:'Volume',goals:[8,7,8,9],copy:'À charge stable, ajoute une répétition si la dernière série laissait assez de marge.'},
 {name:'Charge',goals:[8,7,8,9],copy:'Teste le palier suivant sur les mouvements maîtrisés. Si le saut de charge est trop grand, garde tes haltères.'},
 {name:'Intensification',goals:[8,8,9,8],copy:'Alterne efforts soutenus et intervalles plus denses. Reste régulier d’un tour à l’autre.'},
 {name:'Consolidation',goals:[8,7,8,8],copy:'Stabilise les charges. Reprends une séance de référence et compare tes résultats à consignes identiques.'},
 {name:'Décharge',goals:[6,7,6,7],copy:'Réduis les séries ou les répétitions. Utilise le temps disponible pour récupérer entre les efforts.'}
];
function weekInfo(date=day()){
 const start=db.cycleStart||previousExamples().at(-1)?.date||date;
 const n=Math.max(0,Math.floor((Date.parse(monday(date))-Date.parse(monday(start)))/604800000));
 const index=n%6,{items,filled}=weekProgress(date);
 const done=filled.size,main=items.filter(s=>s.main);
 return {...weeks[index],index,week:index+1,done,slot:main.filter(s=>filled.has(s.key)).length%main.length,start:monday(start),monday:monday(date)}
}
function planEffort(c){
 const w=weekInfo(),auto=!Object.hasOwn(effortChoices,c.intensity)||c.intensity==='auto';
 const step=weekSlot(c.weekSlot)?.step??w.slot;
 let target=auto?w.goals[step]:Number(c.intensity),why=auto?w.name:'Intensité choisie';
 const recentHard=db.history.some(h=>h.date>=plus(-1)&&h.date<=day()&&h.rpe>=9);
 if(auto&&recentHard){target=Math.min(target,7);why='Effort récent élevé'}
 if(c.gentle){target=Math.min(target,7);why='Bilan du jour'}
 if(c.boxSoon){target=Math.min(target,7);why='Box demain'}
 if(c.energy===0){target=Math.min(target,7);why='Énergie basse'}
 Object.assign(c,{step,week:w.week,rpeGoal:target,level:cap(target-7,0,2),difficultyReason:`Semaine ${w.week} · ${why}`,light:!!c.gentle||(auto&&w.week===6)||c.boxSoon||c.energy===0||auto&&recentHard});
 return c
}
function weekCard(p){
 const w=weekInfo(),chosen=state.previewWeek??w.index,view=weeks[chosen];
 const {next,full,today,filled}=weekProgress();
 const selected=weekSlot(p?.c?.weekSlot)||next;
 const targetLabel=p?.suggested&&(!today||filled.has(today.key))?'Cible suivante':'Cible du jour';
 const from=plus(7*(chosen-w.index),w.monday),current=chosen===w.index;
 return `<section class="weekView">
 <div class="line"><span class="kicker">Cycle de 6 semaines</span>${btn('plan-date','Début du cycle','dateBtn')}</div>
 <div class="weeks">${weeks.map((row,i)=>btn('plan-week:'+i,`<span>S${i+1}</span><i style="--h:${(average(row.goals)-5)*9}px"></i>`,(i===chosen?'selected ':'')+(i===w.index?'present':''),'Semaine '+(i+1)+' · '+row.name)).join('')}</div>
 <div class="line"><h2>${view.name}</h2><span class="miniStatus">${current?'En cours':chosen<w.index?'Passée':'À venir'}</span></div>
 <small>${formatDate(from,{day:'numeric',month:'short'})} – ${formatDate(plus(6,from),{day:'numeric',month:'short'})} · Semaine ${chosen+1} sur 6</small>
 <p>${view.copy}</p>
 <small class="gap">Effort des séances classiques</small><div class="cycleTrack">${view.goals.slice(0,Math.min(4,weeklyGoal())).map((n,i)=>`<div class="${current&&!full&&selected?.step===i?'here':''}"><small>${['Haut A','Bas A','Haut B','Bas B'][i]}</small><b>${n}<span>/10</span></b></div>`).join('')}</div>
 <small>${current?`${w.done} / ${weeklyGoal()} séances du programme terminées. ${!full&&p?.c?.rpeGoal?targetLabel+' · '+p.c.rpeGoal+'/10.':''}`:'Aperçu du programme. La séance du jour reste inchangée.'}</small>
 ${current?'':btn('plan-week:'+w.index,'Revenir à cette semaine','outline gap')}
 </section>
 <div class="phaseList">${weeks.map((row,i)=>btn('plan-week:'+i,`<span class="wk">S${i+1}</span><strong>${row.name}</strong><small>${Math.min(...row.goals.slice(0,Math.min(4,weeklyGoal())))}–${Math.max(...row.goals.slice(0,Math.min(4,weeklyGoal())))} / 10</small>${I('right',16)}`,i===chosen?'active':'')).join('')}</div>
 <details><summary>Comment le cycle évolue</summary><p>Une nouvelle semaine commence chaque lundi. Chaque séance classique a sa propre cible. La mobilité et le cardio restent à intensité modérée. Une activité en box influence la récupération. Le cycle recommence après six semaines.</p><p>Ton énergie et tes efforts récents peuvent alléger la séance proposée.</p></details>`
}
function changeCycle(){
 if(db.active)throw Error('Termine ta séance avant de modifier le cycle.');
 show('Début du cycle',`<form class="stack" id="cycleDate">${inp('start','Premier jour de la semaine 1',weekInfo().start,`min="2000-01-01" max="${day()}" required`,'date')}<small>Le lundi de la semaine choisie sert de repère. La proposition du jour sera renouvelée. Ton historique et tes favoris resteront intacts.</small>${submit('Appliquer la date')}${btn('close','Annuler','plain')}</form>`)
}
function planDate(fd){
 const date=fd.get('start');
 if(db.active||!date||date>day())throw Error('Choisis une date passée ou aujourd’hui.');
 db.cycleStart=monday(date);invalidate();go('program',{},true)
}
const mainFamilies={
 press:[0,8,9,13,14,15,16,17,18,19,20,21,22,23,24,67,71,72],
 pull:[1,25,26,27,28,30,32,33],
 overhead:[4,41,42,46,49,50,51,52,56],
 squat:[2,74,75,76,96,97,98,101,118],
 hinge:[3,102,103,104,105,106,108,112,119],
 lunge:[77,78,79,80,81,82,83,84,86,87,88,89],
 hip:[5,113,114,115,116,117,120]
};
const familyOf=id=>Object.keys(mainFamilies).find(k=>mainFamilies[k].includes(id));
const secondary=e=>[10,11,29,31,34,35,36,37,38,39,40,43,44,48,121,122,123,124,125,126,127].includes(e.id)||['ca','bi','tr'].includes(e.g)&&!familyOf(e.id);
const mainPicks=[0,1,2,3,4,5,8,9,16,25,26,41,75,76,77,79,103];
function prioritize(e,c,gs,out,reroll){
 if(c.role==='a')return (secondary(e)?53:0)+(gs.includes(e.g)?35:0)-(out.some(m=>E(m.id).g===e.g)?58:0);
 if(c.role!=='s'||c.mode!=='strength')return 0;
 const fam=familyOf(e.id);
 if(c.zone==='core')return e.g==='co'?200:0;
 if(c.zone==='arms')return (['bi','tr'].includes(e.g)?75:0)+(fam?50:0);
 const start=familyOf(out[0]?.id),pair={squat:'hinge',hinge:'squat',lunge:'hip',hip:'lunge',press:'pull',pull:'press',overhead:'pull'};
 const complementary=c.zone!=='full'&&start&&pair[start]===fam;
 const repeated=out.some(m=>familyOf(m.id)===fam);
 const tested=!reroll&&priorLift(e.id,'s')&&mainPicks.includes(e.id);
 return (fam?160:0)+(mainPicks.includes(e.id)?35:0)+(gs.includes(e.g)?95:0)-(repeated?143:0)
  +(complementary?92:0)+(tested?38:0)-(secondary(e)?185:0)-(e.one&&c.mins<=20?32:0)
}
function progression(m,kind,c,old){
 const e=E(m.id);
 if(!old||e.sec||e.tech)return;
 const spare=old.rir!=null&&old.rir>rirGoal(c)&&old.complete&&!(old.feel>=4);
 if(c.light||!spare||!e.db||!validKg(old.kg))return;
 const prev=old.kg;
 const next=prev<10?Math.min(10,prev+1):loads.find(x=>x>prev);
 const keep=()=>{m.kg=prev;m.n=old.n};
 if(c.week===2){
  keep();m.n=Math.min(Math.max(old.n,kind==='s'?12:20),old.n+1);
  m.why=m.n>old.n?'Volume · +1 répétition':'Volume maintenu';return
 }
 if(c.week===5){keep();m.why='Consolidation · mêmes repères';return}
 if(c.week===3&&old.n>=6&&next&&next/prev<=1.15){
  m.kg=next;m.n=old.n;m.why='Charge · palier à tester si le geste reste propre';return
 }
 if(prev===25&&old.n>=8){
  keep();m.tempo=old.tempo||'3-1-1';m.why='25 kg · descente 3 s, pause 1 s, remontée 1 s';
  if(old.tempo&&old.tempo!=='3-1-1')m.why='25 kg · option de tempo conservée';
  return
 }
 if(m.kg>prev)m.n=old.n
}
function recoveryDose(b,c){
 if(!c.light||!resistance(b)||b.reduced)return;
 b.fullRounds=b.rounds;b.baseNote=b.note;b.reduced=true;
 if(b.rounds>=3&&b.method!=='EMOM force')b.rounds=Math.max(1,Math.floor(b.rounds*.8));
 else for(const m of b.moves)m.n=Math.max(1,Math.floor(m.n*.8));
 b.note=(b.note||'')+' Volume réduit. Utilise la marge pour récupérer.'
}
const alternatives={0:13,8:13,9:14,1:25,26:25,27:25,2:79,3:105,4:46,5:117,74:80,75:80,76:79,103:104,113:114,116:117};
function gearOptions(b,m){
 const e=E(m.id),alt=alternatives[m.id];
 if(b.lock||!resistance(b)||e.sec||e.tech||['skill','complex'].includes(b.focus))return [];
 const options=[['tempo','Tempo 3-1-1','Descente 3 s, pause 1 s, remontée 1 s.'],['pause','Pause contrôlée','Marque 2 s dans la position stable la plus exigeante.']];
 if(['press','squat','lunge','hip','overhead'].includes(familyOf(m.id)))options.push(['half','Répétitions 1,5','Une répétition complète et une demi-répétition contrôlée comptent pour une.']);
 if(alt!=null&&eligible(E(alt),plan().c)&&!plan().blocks.some(x=>x.moves.some(v=>v.id===alt)))options.push(['side',E(alt).name,'Travail par côté. Repars avec une charge adaptée.']);
 return options
}
function gearDialog(i,j){
 const b=plan().blocks[i],m=b.moves[j];
 show('Varier la difficulté',`<p>${esc(E(m.id).name)} · ${reps(m)}</p><small>Choisis un seul levier. La durée du bloc sera conservée.</small>`+
 gearOptions(b,m).map(([k,name,help])=>linkRow('plan-gear:'+i+':'+j+':'+k,name,help)).join('')+btn('close','Conserver','outline gap'))
}
function applyGear(i,j,k){
 const b=plan().blocks[i],m=b.moves[j];
 const opt=gearOptions(b,m).find(a=>a[0]===k);
 if(!opt||timer)return;
 if(k==='side'){
  const id=alternatives[m.id];b.moves[j]={id,n:Math.min(Math.ceil(m.n/2),E(id).n),kg:null,why:'Variante · charge à calibrer'}
 }else{
  m.tempo=k==='tempo'?'3-1-1':k==='pause'?'Pause 2 s':'1,5 rep';m.why=opt[2];
 }
 redraw('Variante appliquée.')
}

// Les séances complémentaires ont leur propre place, indépendante de la rotation de force.
const weeklyGoal=()=>db.scheduleSet&&[3,4,6].includes(db.goal)?db.goal:6;
const weeklyPlan=[
 {key:'upperA',d:0,step:0,name:'Haut du corps A',target:'upper',main:[0,1],fmt:'E2MOM',focus:'Développé et tirage horizontal',intent:'intervals'},
 {key:'lowerA',d:1,step:1,name:'Bas du corps A',target:'lower',main:[2,5],fmt:'AMRAP',focus:'Squat et extension de hanche',intent:'engine'},
 {key:'mobility',d:2,name:'Mobilité',focus:'Dos, épaules, hanches et chevilles',rpe:3},
 {key:'upperB',d:3,step:2,name:'Haut du corps B',target:'upper',main:[4,25],fmt:'For Time',focus:'Épaules et dos',intent:'endurance'},
 {key:'lowerB',d:4,step:3,name:'Bas du corps B',target:'lower',main:[3,79],fmt:'Chipper',focus:'Chaîne postérieure et appuis',intent:'grinder'},
 {key:'cardio',d:5,name:'Full cardio',focus:'Course, vélo ou à la maison',rpe:5}
];
const cardioTypes={home:'À la maison',run:'Course à pied',bike:'Vélo d’appartement'};
const weekSlot=key=>weeklyPlan.find(s=>s.key===key);
const weekItems=()=>weeklyGoal()===6?weeklyPlan:weeklyPlan.filter(s=>s.step<weeklyGoal());
const specialPlan=p=>['mobility','cardio'].includes(p?.routine);
const slotMins=s=>s.key==='mobility'?db.mobilityMins||20:s.key==='cardio'?db.cardioMins||db.config.mins:db.config.mins;
function weekProgress(date=day()){
 const items=weekItems(),filled=new Map(),start=monday(date);
 const keyFor=h=>h.plan.routine||h.plan.c?.weekSlot||(h.plan.c?.mode==='cardio'?'cardio':null);
 const records=previousExamples().filter(h=>h.date>=start&&h.date<=date&&(h.seconds??1)>0&&(h.min??1)>0).reverse();
 // Un nouvel essai du même créneau ne coche pas le suivant.
 for(const h of records){
  const key=keyFor(h);
  if(items.some(s=>s.key===key))filled.set(key,h)
 }
 for(const h of records){
  if(keyFor(h))continue;
  const free=items.filter(s=>s.main&&!filled.has(s.key));
  const nearest=free.find(s=>s.target===h.plan.target)||free[0];
  if(nearest)filled.set(nearest.key,h)
 }
 const today=items.find(s=>plus(s.d,start)===date);
 const next=today&&!filled.has(today.key)?today:items.find(s=>!filled.has(s.key)&&plus(s.d,start)>date)||items.find(s=>!filled.has(s.key));
 return {items,filled,today,next,full:filled.size===items.length}
}
function weekConfig(s,base){
 const c={...defaults(),...base,weekSlot:s.key,mode:'mix',target:s.target,focus:'basic',
  format:s.fmt,intent:s.intent,method:'Auto',run:'off',extra:false};
 if(c.gentle||!c.energy||weekInfo().week===6&&c.intensity==='auto')c.intent='engine';
 return c
}
function scheduleUI(){
 const {items,filled}=weekProgress(),start=monday(),n=weeklyGoal(),p=plan();
 const done=filled.size;
 const rows=items.map(s=>{
  const h=filled.get(s.key),date=plus(s.d,start),chosen=!h&&p?.c?.weekSlot===s.key;
  const hint=s.fmt?(chosen?p.blocks.find(b=>b.kind==='m')?.title||s.fmt:s.fmt):s.focus;
  const info=h?'Terminée · '+shortDay(h.date):s.main?s.focus+' · '+hint:chosen&&p.place&&s.key==='cardio'?cardioTypes[p.place]+' · Modifier':hint;
  const mins=h?h.min:chosen?coreTime(p):slotMins(s);
  return btn(h?'entry:'+h.id:'week-open:'+s.key,`<span class="date52"><small>${formatDate(date,{weekday:'short'}).replace('.','')}</small><b>${+date.slice(-2)}</b></span>
   <span class="grow"><b>${s.name}</b>${date===day()?'<em>Aujourd’hui</em>':''}<small>${esc(info)}</small></span>
   <span class="len52">${duration(mins)}</span>${I(h?'check':'right',18)}`,'slot52'+(h?' complete52':chosen?' chosen52':''))
 }).join('');
 const free=Array.from({length:7},(_,i)=>i).filter(i=>!items.some(s=>s.d===i)).map(i=>formatDate(plus(i,start),{weekday:'long'}));
 return `<section class="week52"><div class="line"><span class="kicker">Du ${formatDate(start,{day:'numeric',month:'short'})} au ${formatDate(plus(6,start),{day:'numeric',month:'short'})}</span><b>${done} / ${n}</b></div>
 <h2>Ma semaine</h2><p class="small">${n===6?'4 classiques · 1 cardio · 1 mobilité':'Force, metcon et renfo'} · Ordre libre</p>
 <div class="track52" aria-hidden="true">${items.map(s=>`<i class="${filled.has(s.key)?'isDone':''}"></i>`).join('')}</div>
 <div class="slots52">${rows}</div><div class="rest52">${I('clock',17)}<small>Repos proposé le ${free.join(', ')}.</small></div>
 <small>${db.active?'Reprends la séance en cours avant d’en choisir une autre.':done===n?'Semaine complète. Tu peux consulter chaque bilan.':'Choisis une séance dans l’ordre qui te convient. Les contenus s’adaptent à ta forme du jour.'}</small>
 ${n===6?'':routineLinks()}</section>`
}
function routineLinks(){
 return '<div class="grid gap">'+btn('week-open:cardio','Full cardio','secondary')+btn('week-open:mobility','Mobilité','secondary')+'</div>'
}
function openWeekly(key){
 if(db.active)throw Error('Une séance est déjà en cours.');
 const s=weekSlot(key);if(!s)return;
 if(!s.main)return routineOptions(key);
 if(plan()?.day===day()&&plan().c.weekSlot===key){delete plan().suggested;save();return go('plan')}
 const c=weekConfig(s,{...dailyConfig(),mins:db.config.mins,intensity:db.config.intensity});
 db.plan=propose(c);save();go('plan')
}
function routineOptions(key){
 if(db.active)throw Error('Termine d’abord la séance en cours.');
 const s=weekSlot(key),same=plan()?.routine===key,cardio=key==='cardio';
 const c=dailyConfig(),mins=same?plan().c.mins:slotMins(s);
 show(s.name,`<form id="routine52" data-key="${key}" class="stack">
 ${cardio?sel('place',cardioTypes,same?plan().place:db.cardioPlace||'home','Où veux-tu t’entraîner ?'):''}
 ${inp('duration','Durée totale (min)',mins,'min="10" max="120" required')}
 <small>${cardio?'Mise en route, endurance à allure régulière et retour au calme.':'Mobilisation progressive du haut et du bas du corps, puis relâchement.'} Toutes les phases sont comprises dans la durée.</small>
 ${cardio?`<div id="jump52" ${(same?plan().place:db.cardioPlace||'home')==='home'||c.noJump?'':'hidden'}>${sw('noJump','Sans impact',c.noJump,'Marche et pas latéraux à la maison. Course désactivée.')}</div>`:''}
 ${sw('quiet','Mode silencieux',c.quiet,'Coupe les signaux sonores et les annonces. Les exercices à la maison sont alors sans saut.')}
 ${submit('Voir la séance','right')}</form>`)
}
function chooseRoutine(f,fd){
 if(db.active)throw Error('Une séance est déjà en cours.');
 const key=f.dataset.key,place=fd.get('place')||'home',mins=Number(fd.get('duration'));
 const c={...dailyConfig(),quiet:fd.has('quiet'),mins};
 if(key==='cardio'){
  c.noJump=fd.has('noJump')||!!(db.readiness?.date===day()&&db.readiness.comfort==='pain')
 }
 const p=makeRoutine(key,place,c);
 const fin=plan()?.routine===key&&plan().blocks.find(b=>b.kind==='f');
 if(fin&&fin.moves.every(m=>eligible(E(m.id),c))&&(fin.type!=='run'||canRun(c)))p.blocks.push(clone(fin));
 if(key==='cardio'){db.cardioMins=mins;db.cardioPlace=place}else db.mobilityMins=mins;
 db.plan=p;save();go('plan')
}
function makeRoutine(key,place,base){
 const cardio=key==='cardio',s=weekSlot(key),w=weekInfo();
 if(!s||s.main||!Object.hasOwn(cardioTypes,place))throw Error('Choix de séance invalide.');
 const c={...defaults(),...base,weekSlot:key,mode:cardio?'cardio':'auto',target:'full',focus:'basic',method:'Auto',intent:'auto',format:'Auto',run:'off',extra:false};
 const mins=c.mins;
 if(!Number.isInteger(mins)||mins<10||mins>120)throw Error('Choisis une durée de 10 à 120 minutes.');
 const easier=c.gentle||!c.energy||c.boxSoon||w.week===6||db.history.some(h=>h.date>=plus(-1)&&h.rpe>=9);
 c.rpeGoal=cardio?easier?4:5:3;c.difficultyReason=cardio?'Endurance régulière':'Amplitude et contrôle';c.week=w.week;c.light=true;c.level=0;
 const a=cap(Math.round(mins*.16),2,8),z=cap(Math.round(mins*.12),2,6),middle=mins-a-z;
 const block=(title,len,note,stim,ids=[],on=50)=>{
  const moves=ids.filter(id=>eligible(E(id),c)).slice(0,len).map(id=>({id,n:on,seconds:true,kg:null}));
  if(ids.length&&!moves.length)throw Error('Aucun mouvement compatible pour « '+title+' ». Vérifie les zones à ménager et tes exclusions.');
  return identify({kind:'x',guided:true,title,mins:len,moves,on,note,stim})
 };
 let blocks,reason,title;
 if(!cardio){
  title='Mobilité';
  reason='Récupération entre les deux paires de séances classiques. Travaille lentement dans une amplitude confortable.';
  const first=Math.ceil(middle/2);
  blocks=[
   block('Mise en route',a,'Alterner respiration et mouvements lents.','Relâcher les épaules et trouver un rythme calme.',[192,185,184,195,186]),
   block('Haut du corps',first,'Mobilise le dos et les épaules sans forcer.','Retrouver de la fluidité en rotation et en flexion.',[184,187,185,191,190]),
   block('Bas du corps',middle-first,'Passe progressivement des chevilles aux hanches.','Contrôler la mobilité des appuis et du bassin.',[195,186,189,194,188]),
   block('Relâchement',z,'Respire régulièrement et relâche les tensions.','Revenir au calme sans chercher une amplitude maximale.',[190,192,189,194,185])];
 }else{
  const run=place==='run',bike=place==='bike';
  if(run&&c.noJump)throw Error('La course est incompatible avec le mode sans impact. Choisis le vélo ou la séance à la maison.');
  if(c.sore.some(g=>['gl','qu','ha','ca','en'].includes(g)))
   throw Error('Cette option ne correspond pas à tes contraintes du jour. Vérifie ton bilan ou choisis la mobilité.');
  title=run?'Course à pied':bike?'Vélo d’appartement':'Cardio maison';
  reason='Développer ton endurance à une allure où tu peux encore parler. Les changements de rythme restent progressifs.';
  if(run||bike){
   blocks=[
    block('Échauffement',a,run?'Marche active, puis footing très léger.':'Pédale facilement avec peu de résistance.','Monter progressivement en rythme.'),
    block(run?'Course continue':'Pédalage continu',middle,run?'Cours à allure régulière. Alterne course et marche si besoin.':'Choisis une résistance modérée. Maintiens un pédalage fluide et régulier.','Garder une allure stable et un souffle contrôlé.'),
    block('Retour au calme',z,run?'Ralentis jusqu’à la marche.':'Diminue la résistance, puis la cadence.','Faire redescendre progressivement l’effort.')];
  }else{
   const pool=ids=>ids.filter(id=>!(c.sore.some(g=>['sh','ch','tr'].includes(g))&&[157,158,165].includes(id)));
   blocks=[
    block('Mise en route',a,'Commence doucement et accélère peu à peu.','Préparer le rythme de la séance.',pool([164,158,167,183])),
    block('Endurance',middle,'Continue à marcher pendant les changements.','Entretenir un effort régulier sans charge.',pool(easier?[183,158,165,167,164]:[183,165,157,167,158,164]),45),
    block('Retour au calme',z,'Réduis la cadence à chaque minute.','Retrouver un rythme facile.',[193,164,183])];
  }
 }
 for(const b of blocks)if(b.moves.length)b.note+=' Un mouvement par minute en boucle, '+b.on+' s de travail et '+(60-b.on)+' s de transition.'+(cardio?'':' Change de côté à mi-temps si nécessaire.');
 return {day:day(),title,target:'full',routine:key,place,reason,c,blocks}
}
