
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
 const index=n%6,done=previousExamples().filter(h=>h.date>=monday(date)&&h.date<=date).length;
 return {...weeks[index],index,week:index+1,done,slot:done%db.goal,start:monday(start),monday:monday(date)}
}
function planEffort(c){
 const w=weekInfo(),auto=!Object.hasOwn(effortChoices,c.intensity)||c.intensity==='auto';
 let target=auto?w.goals[w.slot]:Number(c.intensity),why=auto?w.name:'Intensité choisie';
 const recentHard=db.history.some(h=>h.date>=plus(-1)&&h.date<=day()&&h.rpe>=9);
 if(auto&&recentHard){target=Math.min(target,7);why='Effort récent élevé'}
 if(c.gentle){target=Math.min(target,7);why='Bilan du jour'}
 if(c.boxSoon){target=Math.min(target,7);why='Box demain'}
 if(c.energy===0){target=Math.min(target,7);why='Énergie basse'}
 Object.assign(c,{step:w.slot,week:w.week,rpeGoal:target,level:cap(target-7,0,2),difficultyReason:`Semaine ${w.week} · ${why}`,light:!!c.gentle||(auto&&w.week===6)||c.boxSoon||c.energy===0||auto&&recentHard});
 return c
}
function weekCard(p){
 const w=weekInfo(),chosen=state.previewWeek??w.index,view=weeks[chosen];
 const from=plus(7*(chosen-w.index),w.monday),current=chosen===w.index;
 return `<section class="weekView">
 <div class="line"><span class="kicker">Cycle de 6 semaines</span>${btn('plan-date','Début du cycle','dateBtn')}</div>
 <div class="weeks">${weeks.map((row,i)=>btn('plan-week:'+i,`<span>S${i+1}</span><i style="--h:${(average(row.goals)-5)*9}px"></i>`,(i===chosen?'selected ':'')+(i===w.index?'present':''),'Semaine '+(i+1)+' · '+row.name)).join('')}</div>
 <div class="line"><h2>${view.name}</h2><span class="miniStatus">${current?'En cours':chosen<w.index?'Passée':'À venir'}</span></div>
 <small>${formatDate(from,{day:'numeric',month:'short'})} – ${formatDate(plus(6,from),{day:'numeric',month:'short'})} · Semaine ${chosen+1} sur 6</small>
 <p>${view.copy}</p>
 <div class="cycleTrack">${view.goals.slice(0,db.goal).map((n,i)=>`<div class="${current&&w.slot===i?'here':''}"><small>${current&&w.slot===i?'Prochaine':'Séance '+(i+1)}</small><b>${n}<span>/10</span></b></div>`).join('')}</div>
 <small>${current?`${w.done} / ${db.goal} séances maison terminées. ${p?.c?.rpeGoal?'Cible du jour · '+p.c.rpeGoal+'/10.':''}`:'Aperçu du programme. La séance du jour reste inchangée.'}</small>
 ${current?'':btn('plan-week:'+w.index,'Revenir à cette semaine','outline gap')}
 </section>
 <div class="phaseList">${weeks.map((row,i)=>btn('plan-week:'+i,`<span class="wk">S${i+1}</span><strong>${row.name}</strong><small>${Math.min(...row.goals.slice(0,db.goal))}–${Math.max(...row.goals.slice(0,db.goal))} / 10</small>${I('right',16)}`,i===chosen?'active':'')).join('')}</div>
 <details><summary>Comment le cycle évolue</summary><p>Une nouvelle semaine commence chaque lundi. Chaque séance maison terminée avance la cible. Une activité en box influence la récupération. Le cycle recommence après six semaines.</p><p>Si tu dépasses ton objectif hebdomadaire, la séquence de la semaine recommence. Ton énergie et tes efforts récents peuvent alléger la séance proposée.</p></details>`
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
