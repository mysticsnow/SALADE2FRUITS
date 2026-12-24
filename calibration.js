
// Le rythme est une estimation par séance, révisée avec les résultats disponibles.
const effortChoices={auto:'Variable · cycle de 6 semaines',6:'6 / 10 · Décharge',7:'7 / 10 · Soutenue',8:'8 / 10 · Exigeante',9:'9 / 10 · Très exigeante'};
const intervalsInMinutes={EMOM:1,E2MOM:2,E3MOM:3};
const finishTypes={0:'Non renseigné',1:'Beaucoup trop facile',2:'Un peu facile',3:'Bien calibré',4:'Difficile',5:'Trop difficile ou inachevé'};
const intervalLength=b=>b.kind==='m'?(intervalsInMinutes[b.title]||0)*60:0;
const compactKey=b=>b.moves.map(m=>m.id).join('-');
const average=a=>a.length?a.reduce((v,n)=>v+n,0)/a.length:null;
const previousExamples=()=>db.history.filter(h=>!h.box&&!h.partial&&h.plan&&h.date<=day());
const setDifficulty=c=>planEffort(c);
function rirGoal(c){return 10-(c.rpeGoal||8)}
function recentBlocks(kind){
 const rows=[];
 for(const h of previousExamples()){
  h.plan.blocks.forEach((b,i)=>{
   if(b.kind!==kind)return;
   const log=h.log?.find(z=>z.i===i);
   if(!attended(h,b,i))return;
   rows.push({b,h,i,log,response:h.feedback?.[i]||{}})
  })
 }
 return rows
}
function priorLift(id,kind){
 const logs=recentBlocks(kind);
 for(const {b,h,response,log} of logs){
  const m=b.moves.find(x=>x.id===id);
  if(!m)continue;
  const sets=h.perBlock?.[b.uid]?.[id]||h.sets?.[id];
  const rows=sets?.rows?.filter(r=>r.reps>0);
  if(rows?.length){
   const kg=rows.at(-1).kg;
   return {kg,tempo:m.tempo,n:Math.min(...rows.filter(r=>r.kg===kg).map(r=>r.reps)),rir:sets.rir??response.rir,complete:sets.complete!==false,feel:response.feel,ratio:log?.seconds/(b.mins*60)}
  }
  if(response.feel||response.rir!=null)return {kg:m.kg,n:m.n,rir:response.rir,complete:response.feel!==5,feel:response.feel}
 }
 if(kind==='a'&&id===129&&!db.reference&&localReference())return priorLift(id,'s');
 return db.reference?.lifts?.[kind]?.[id]||(kind==='a'?db.reference?.lifts?.s?.[id]:null)||null
}
function scaleLift(m,kind,c){
 const last=priorLift(m.id,kind);
 basicLift(m,kind,c);
 progression(m,kind,c,last);
 return m
}
function basicLift(m,kind,c){
 const e=E(m.id),old=priorLift(m.id,kind);
 if(!old){
  if(e.sec)return m;
  if(kind==='s'&&c.mode!=='muscle'&&!e.tech&&!m.kg)m.n=Math.max(3,Math.min(e.n,6+c.level));
  if(kind==='a'&&!m.kg)m.n=Math.max(4,m.n+c.level-1);
  return m
 }
 const kg=e.db&&validKg(old.kg)?old.kg:null;
 const target=rirGoal(c),feel=old.feel||0;
 let margin=old.rir==null?({1:2,2:1,3:0,4:-1,5:-2})[feel]||0:old.rir-target;
 if(!old.complete||feel>=4||old.rir===0)margin=Math.min(-1,margin);
 if(c.energy===0||c.light)margin=Math.min(0,margin);
 const change=cap(margin,-2,2);
 const previous=old.rir!=null?'Dernier RIR '+old.rir+(old.rir===4?'+':''):feel?finishTypes[feel]:'Dernières séries';
 m.kg=kg;m.n=old.n;
 if(change===0){m.why=previous+' · volume maintenu';return m}
 const next=kg&&(kg<10?Math.min(10,kg+1):loads.find(x=>x>kg));
 const upper=kind==='s'&&c.mode!=='muscle'?8:15;
 if(!e.sec&&change>0&&old.n>=upper&&next&&next/kg<=1.15){
  m.kg=next;m.n=Math.max(4,old.n-2);m.why=previous+' · palier à essayer';
 }else{
  const delta=e.sec?Math.sign(change)*5:change;
  const limit=e.sec?60:kind==='s'?12:20;
  m.n=cap(old.n+delta,e.sec?5:1,Math.max(limit,old.n));
  const diff=m.n-old.n;
  m.why=previous+' · '+(diff?((diff>0?'+':'')+diff+(e.sec?' s':Math.abs(diff)===1?' rep':' reps')):'volume maintenu');
 }
 return m
}
function setPacing(b,c){
 if(b.kind!=='s'||b.method!=='Séries classiques'||c.method!=='Auto'||c.mode==='muscle'||b.mins>30||b.focus!=='basic')return;
 const moves=b.moves.length,available=b.mins*60;
 const longest=Math.max(...b.moves.map(m=>(E(m.id).one?2:1)*(E(m.id).sec?m.n:m.n*3)+5));
 const seconds=Math.max(longest+30,Math.max(60,c.rest+15+(8-c.rpeGoal)*10));
 const rounds=cap(Math.round(available/(seconds*moves)),1,8);
 b.rounds=rounds;b.paced=true;b.rest=0;
 b.note=moves===1?'Une série à chaque départ. Récupère le temps restant.':'Alterne les exercices à chaque départ. Le temps restant est ta récupération.';
}
function strengthAt(b,elapsed){
 const n=b.rounds*(b.pairPace?1:b.moves.length),seconds=b.mins*60;
 const slot=Math.min(n-1,Math.floor(elapsed*n/seconds));
 return {idx:slot%b.moves.length,slot,slots:n,sec:Math.ceil((slot+1)*seconds/n)-elapsed,round:b.pairPace?slot+1:Math.floor(slot/b.moves.length)+1}
}
function prescribed(b,c){return volumeGoal(b,c)}
const secondsBased=m=>!!(m.seconds||E(m.id).sec);
const sides=m=>E(m.id).one?2:1;
function repSeconds(m){
 const e=E(m.id);
 if(secondsBased(m))return 1;
 if(/Jacks|Calf Raise|Flutter|Mountain Climbers|Shoulder Tap|Bicycle|Skater Steps|Heel Taps/.test(e.name))return .85;
 if(/Burpee Box|Devil Press|Clean and Jerk|Inchworm|Wall Walk/.test(e.name))return 5;
 if(/Burpee|Snatch|Clean|Thruster|Box Jump|Squat Thrust/.test(e.name))return 3.2;
 if(e.db||e.eq.includes('K')||e.tech)return 2.8;
 return 2
}
function costParts(b){
 let fixed=Math.max(0,b.moves.length-1)*4,reps=0;
 for(const m of b.moves){
  if(secondsBased(m))fixed+=sides(m)*m.n;
  else reps+=sides(m)*m.n*repSeconds(m)
 }
 return {fixed,reps}
}
function measuredCost(b,h){
 // Associer chaque chrono au volume réellement prescrit à ce tour.
 const entries=Object.keys(h?.splits?.[b.uid]||{}).map(Number);
 const changes=h?.changes?.filter(a=>a.uid===b.uid&&a.step!=null)||[];
 if(entries.length){
  const costs=entries.map(k=>{
   const before=changes.find(a=>a.step>=k);
   const snapshot=h?.splitSnapshots?.[b.uid]?.[k];
   const moves=snapshot?.length?snapshot:b.moves.map((m,i)=>({...m,n:before?.from[i]??m.n}));
   return costParts({moves:b.title==='EMOM'?[moves[k%moves.length]]:moves})
  });
  return {fixed:average(costs.map(x=>x.fixed)),reps:average(costs.map(x=>x.reps))}
 }
 let {fixed,reps}=costParts(b);
 if(b.title==='EMOM'){fixed=(fixed-4*(b.moves.length-1))/b.moves.length;reps/=b.moves.length}
 return {fixed,reps}
}
function observedPace(b){
 const span=intervalLength(b);
 const reports=recentBlocks('m').filter(x=>x.b.title===b.title&&(x.response.rest!=null||x.response.feel||x.response.effort));
 const logs=reports.filter(x=>x.response.rest!=null&&x.response.rest>=0&&x.response.rest<span);
 const same=logs.filter(x=>compactKey(b)===compactKey(x.b));
 const ref=db.reference?.interval;
 if(!same.length&&ref?.title===b.title&&compactKey(ref)===compactKey(b))same.push({b:ref,response:{rest:ref.rest},source:'repère'});
 const pool=(same.length?same:logs).slice(0,3);
 let weighted=0,weights=0;
 for(const [j,{b:old,response:r,h}] of pool.entries()){
  let {fixed,reps}=measuredCost(old,h);
  if(!reps)continue;
  const ratio=cap((span-r.rest-fixed)/reps,.65,1.55),w=1/(1+j);
  weighted+=ratio*w;weights+=w;
 }
 const pace=weights?weighted/weights:1;
 const latest=reports.find(x=>compactKey(b)===compactKey(x.b))||same[0];
 return {pace:same.length?pace:cap(1+(pace-1)*.4,.86,1.14),last:latest,format:reports[0],samples:weights>0}
}
function estimatedTask(b){
 const cost=costParts(b);
 return Math.round(cost.fixed+cost.reps*(b.pace||1))
}
function limits(m,span){
 const e=E(m.id);
 if(secondsBased(m))return [5,Math.round((span<=60?50:span<=120?65:85)/sides(m)),1];
 const hard=e.tech||e.db||e.eq.includes('K');
 return [1,Math.ceil((hard?(span===60?12:16):Math.min(60,span/repSeconds(m)))/sides(m)),1]
}
function fitTask(b,c){
 const span=intervalLength(b);if(!span)return;
 const info=observedPace(b),last=info.last,prior=last?.response||info.format?.response;
 b.pace=info.pace;b.goalWork=prescribed(b,c);
 b.rounds=b.mins*60/span;
 let aim=b.goalWork;
 const hard=prior?.feel>=4||prior?.effort>=9||prior?.rest===0;
 if(hard)aim-=span*.05;
 else if((prior?.feel&&prior.feel<=2&&(prior?.effort??7)<8)||(prior?.effort<=6&&!prior?.feel))aim+=span*.02;
 const fit=(moves,target)=>{
  const size=moves.length,unit=size===1?target:(target-(size-1)*4)/size;
  for(const [j,m] of moves.entries()){
   const [min,max]=limits(m,span);
   const est=secondsBased(m)?1:repSeconds(m)*b.pace;
   const base=last?.b.moves[j];
   let amount=unit/(est*sides(m));
   if(base&&span>60&&size===2){
    const fixed=costParts(last.b);
    const previous=Math.max(1,fixed.fixed+fixed.reps*b.pace);
    amount=base.n*Math.sqrt(target/previous)
   }
   m.n=cap(Math.round(amount),min,max)
  }
  // Optimise le temps total. Les durées et les répétitions unilatérales comptent deux fois.
  for(let tries=0;tries<130;tries++){
   const diff=target-estimatedTask(b);
   if(Math.abs(diff)<1)break;
   let best=null,score=Infinity;
   for(const [j,m] of moves.entries()){
    const [min,max]=limits(m,span),dir=Math.sign(diff);
    const base=last?.b.moves[j];
    const maxRep=base&&!secondsBased(m)?Math.min(max,base.n+Math.max(1,Math.ceil(base.n*.25))):max;
    if(m.n+dir<min||m.n+dir>maxRep)continue;
    const step=repSeconds(m)*sides(m)*(secondsBased(m)?1:b.pace);
    if(Math.abs(diff-dir*step)>=Math.abs(diff))continue;
    const weight=dir*(m.n*step-unit)+(secondsBased(m)?-1:0);
    if(weight<score){score=weight;best=m}
   }
   if(!best)break;
   best.n+=Math.sign(diff)
  }
 };
 if(b.title==='EMOM'){
  for(const m of b.moves){
   const step=repSeconds(m)*sides(m)*(secondsBased(m)?1:b.pace);
   m.n=cap(Math.round(aim/step),1,limits(m,span)[1])
  }
 }else fit(b.moves,aim);
 if(last){
  b.reference=(last.response.rest!=null?'Dernier repos indiqué · '+last.response.rest+' s':'Selon ton dernier ressenti')+(hard?' · volume allégé':'');
  for(const [j,m] of b.moves.entries()){
   const previous=last.b.moves[j];
   if(!secondsBased(m))m.n=Math.min(m.n,previous.n+Math.max(1,Math.ceil(previous.n*.25)));
   if(secondsBased(m)&&m.n>=10)m.n=Math.max(5,Math.round(m.n/5)*5);
   if(hard)m.n=Math.min(m.n,Math.max(1,Math.floor(previous.n*.9)))
  }
 }else if(info.samples)b.reference='Ajusté à tes derniers '+b.title;
}
function adaptMetcon(b,c){
 if(intervalLength(b)){fitTask(b,c);return}
 if(againstClock(b))return;
 const prev=recentBlocks('m').find(x=>x.b.title===b.title&&(x.response.feel||x.response.effort));
 if(!prev)return;
 const r=prev.response,dir=r.feel>=4||r.effort>=9?-1:r.feel&&r.feel<=2||r.effort&&r.effort<=6?1:0;
 if(dir&&['AMRAP','For Time','Chipper','Buy-in / Buy-out','Ladder ↑','Ladder ↓'].includes(b.title)){
  b.moves.forEach(m=>m.n=Math.max(1,m.n+dir*Math.max(1,Math.round(m.n*.08))));
  b.reference=dir<0?'Volume allégé selon ton ressenti':'Volume relevé selon ton ressenti'
 }
 if(dir&&b.title==='Intervals')b.level=cap(b.level+dir,0,2)
}


// Proposer le modèle du jour 2 uniquement si la séance correspondante existe en local.
function localReference(){
 if(db.reference)return db.reference;
 for(const h of previousExamples()){
  const blocks=h.plan.blocks;
  const interval=blocks.find(b=>b.kind==='m'&&b.title==='E2MOM'&&compactKey(b)==='169-150');
  if(interval&&blocks.some(b=>b.kind==='s'&&compactKey(b)==='3-129'))return {interval}
 }
 return null
}
function hasOddIntervals(p){
 return p.blocks.some(b=>intervalLength(b)>60&&b.mins%(intervalLength(b)/60)!==0)
}
function normalizeIntervals(p,adapt){
 if(!hasOddIntervals(p))return;
 for(let i=p.blocks.length-1;i>=0;i--){
  const b=p.blocks[i],unit=intervalLength(b)/60;
  if(!(unit>1&&b.mins%unit))continue;
  if(b.mins<unit)throw Error('La durée est trop courte pour un tour complet. Choisis un autre format.');
  const extra=suggestIntervalDuration(b);
  const receiver=adapt&&(p.blocks.find(x=>x.kind==='a'&&!x.lock)||p.blocks.find(x=>x.kind==='s'&&!x.lock));
  if(receiver)receiver.mins+=extra;
  else if(p.blocks[i+1]?.kind==='t')p.blocks[i+1].mins+=extra;
  else p.blocks.splice(i+1,0,identify({kind:'x',mins:extra,title:'Récupération',note:'Récupère après le dernier tour complet.',moves:[]}));
  b.rounds=b.mins/unit
 }
 p.timingNote='Ancien format ajusté pour avoir des tours complets. La durée totale et les résultats d’origine sont conservés.'
}
// Les consignes d’un ancien entraînement ne doivent pas écarter les restrictions actuelles.
function replayConfig(source){
 const c={...defaults(),...source};
 const r=db.readiness?.date===day()?db.readiness:null;
 const current=db.plan?.day===day()?db.plan.c:null;
 if(current){
  c.off=uniq([...c.off,...(current.off||[])]);
  c.sore=uniq([...c.sore,...(current.sore||[])]);
  c.quiet||=!!current.quiet;c.noJump||=!!current.noJump;
  if(current.technical===false)c.technical=false;
  if(current.rope===false)c.rope=false
 }
 if(r){
  c.gentle=r.sleep===0||r.drive===0||r.comfort==='pain';
  c.energy=r.energy;c.boxSoon=!!r.boxSoon;
  c.sore=uniq([...c.sore,...(r.sore||[])]);
  if(c.gentle||!c.energy)c.technical=false;
  if(r.comfort==='pain')c.noJump=true
 }
 if(current?.boxSoon)c.boxSoon=true;
 return c
}
function verifyReplay(p){
 if(p.routine==='cardio'&&(p.place==='run'&&p.c.noJump||p.c.sore.some(g=>['gl','qu','ha','ca','en'].includes(g))))throw Error('Cette séance cardio est incompatible avec tes contraintes du jour.');
 const blocked=p.blocks.find(b=>b.moves.some(m=>!eligible(E(m.id),p.c))||((b.kind==='r'||b.type==='run')&&!canRun(p.c)));
 if(blocked)throw Error('Le bloc « '+blockName(blocked)+' » est incompatible avec ton matériel ou tes contraintes du jour. Vérifie ton bilan et tes réglages.');
}
function calibratedRepeat(source,reference=false){
 const p=clone(source);delete p.suggested;
 p.c=setDifficulty({...replayConfig(p.c),intensity:'auto'});
 p.day=day();
 normalizeIntervals(p,true);
 verifyReplay(p);
 for(const b of p.blocks){
  identify(b);
  if(b.lock&&!reference)continue;
  if(resistance(b)&&!['complex','skill'].includes(b.focus)){
   if(b.reduced&&b.fullRounds){b.rounds=b.fullRounds;b.reduced=false;b.note=b.baseNote||b.note}
   b.moves.forEach(m=>scaleLift(m,b.kind,p.c));
   if(!b.pairPace)setPacing(b,p.c);
   recoveryDose(b,p.c)
  }
  if(b.kind==='m'){
   if(againstClock(b)){
    if(p.c.light&&!source.c.light)b.moves.forEach(m=>{m.n=Math.max(1,Math.floor(m.n*.8))});
    calibrateRace(b,p.c)
   }else adaptWithStyle(b,p.c)
  }
 }
 p.reason='Séance recalibrée à partir des séries, des temps de récupération et des marges au chrono disponibles.';
 p.anchor=reference;return p
}
function referencePlan(){
 const ref=localReference();
 if(!ref)throw Error('Repères non disponibles.');
 const c={...defaults(),mins:35,target:'lower',format:ref.interval.title,focus:'basic',intent:'intervals'};
 const raw={c,title:'Lower Body & Engine',target:'lower',blocks:[
  {kind:'s',title:'Force',method:'Séries classiques',focus:'basic',rounds:4,rest:0,mins:12,paced:true,pairPace:true,
   note:'Enchaîne les mouvements, puis récupère jusqu’au prochain départ.',
   moves:[{id:3,n:6},{id:2,n:8,why:'Charge à calibrer sur la première série'}]},
  transition(),{kind:'m',mins:12,title:ref.interval.title,moves:clone(ref.interval.moves)},transition(),
  {kind:'a',title:'Renfo',method:'Circuit',mins:9,rounds:3,rest:60,note:methods.Circuit,moves:[129,123,133].map(id=>({id,n:E(id).n}))}
 ]};
 const p=calibratedRepeat(raw,true);
 if(!priorLift(2,'s')&&p.c.rpeGoal===8&&!p.c.light)p.blocks[0].moves[1].n=8;
 p.reason='Deux mouvements principaux en force. Les mollets passent en renfo. Les chronos du metcon affineront tes prochains tours.';
 return p
}
function measureWork(b){
 const span=intervalLength(b);
 if(b.title!=='EMOM')return estimatedTask(b);
 return Math.round(average(b.moves.map(m=>m.n*repSeconds(m)*sides(m)*(secondsBased(m)?1:b.pace||1))))
}
function suggestIntervalDuration(b){
 const unit=intervalsInMinutes[b.title]||1;
 if(unit>1&&b.mins%unit){
  const extra=b.mins%unit;
  b.mins-=extra;
  b.rounds=b.mins/unit;
  return extra
 }
 return 0
}
function intervalNote(b){
 if(!intervalLength(b)||!b.goalWork)return '';
 const work=measureWork(b),rest=intervalLength(b)-b.goalWork;
 return `<div class="workEstimate"><span><small>Effort visé</small><b>${b.goalWork} s</b></span><span><small>Repos visé</small><b>${rest} s</b></span><span><small>Effort estimé</small><b>≈ ${work} s</b></span></div>
 ${b.reference?`<small>${esc(b.reference)}</small>`:''}
 ${!b.lock&&b.rounds>3?'<small class="measureHelp">Touche « Effort terminé » à chaque passage. Le coach vérifie l’écart de repos après '+(b.title==='EMOM'?Math.max(3,b.moves.length):3)+' mesures consécutives.</small>':''}
 ${Math.abs(work-b.goalWork)>10?'<small class="rust">Estimation éloignée de la cible. Ajuste les répétitions ou choisis un autre exercice.</small>':''}`
}
function goalCard(c){
 if(!c.rpeGoal)return '';
 return `<div class="goalBar"><div><small>${esc(c.difficultyReason)}</small><b>Effort cible</b></div><strong>${c.rpeGoal}<span> / 10</span></strong></div>`
}
function feedbackSummary(row){
 if(!row)return '';
 const details=[finishTypes[row.feel]&&row.feel?finishTypes[row.feel]:'',row.effort?'Effort '+row.effort+'/10':'',
  row.rest!=null?'Repos moyen '+row.rest+' s':'',row.rir!=null?'RIR du bloc '+row.rir+(row.rir===4?'+':''):''].filter(Boolean);
 return details.length?'<small>'+esc(details.join(' · '))+'</small>':''
}
function feedbackFields(p,record={}){
 const fields=p.blocks.map((b,i)=>{
  if(!coreBlock(b)||!attended(record,b,i))return '';
  const row=record.feedback?.[i]||{},span=intervalLength(b);
  const captured=Object.values(record.splits?.[b.uid]||{}).filter(Number.isFinite);
  const rest=row.rest??(captured.length?Math.round(average(captured)):'');
  return `<section class="response"><b>${esc(blockName(b))}</b>
  ${sel('feel_'+i,finishTypes,row.feel||0,'Ressenti du bloc')}
  ${b.kind==='m'?`<div class="${span?'grid':''}">${inp('effort_'+i,'Effort sur 10',row.effort??'','min="1" max="10" inputmode="numeric" placeholder="1 à 10"')}${span?inp('rest_'+i,'Repos moyen (s)',rest,`min="0" max="${span-1}" inputmode="numeric" placeholder="Secondes"`):''}</div>
  ${span?`<small>${captured.length?(captured.length===1?'1 intervalle mesuré.':captured.length+' intervalles mesurés.')+' Tu peux corriger la moyenne.':'Indique le temps disponible avant le départ suivant. Laisse vide si tu ne sais pas.'}</small>`:''}`:
  `${sel('rir_'+i,{'':'Non renseigné',0:'0',1:'1',2:'2',3:'3',4:'4 ou plus'},row.rir??'','Répétitions en réserve')}<small>La saisie de chaque exercice reste prioritaire.</small>`}
  </section>`
 }).join('');
 return fields?`<div class="feedback"><h2>Pour ta prochaine séance</h2><p class="small">Réponses facultatives. Elles servent à ajuster tes prochaines répétitions et tes charges.</p>${fields}</div>`:''
}
function extractFeedback(fd,p){
 const response={};
 p.blocks.forEach((b,i)=>{
  if(!coreBlock(b))return;
  const item={};
  for(const name of ['feel','rest','effort','rir']){
   const raw=fd.get(name+'_'+i);
   if(raw!=null&&raw!==''&&Number.isFinite(+raw))item[name]=+raw
  }
  response[i]=item
 });
 return response
}
function editResponses(id){
 const h=db.history.find(h=>h.id===id);
 if(!h?.plan)return;
 show('Ajuster le ressenti',`<form class="stack" id="oldFeedback" data-id="${h.id}">${feedbackFields(h.plan,h)}${submit('Enregistrer les repères')}</form>`)
}
function markInterval(){
 if(!timer||countdown||timer.waiting||!timer.since)return;
 const b=nowBlock(),span=intervalLength(b),s=Math.floor(elapsed());
 if(!span||s>=b.mins*60)return;
 const index=Math.floor(s/span);
 draft.splits??={};const times=draft.splits[b.uid]??={};
 draft.splitSnapshots??={};const frozen=draft.splitSnapshots[b.uid]??={};
 if(Object.hasOwn(times,index)){delete times[index];delete frozen[index]}
 else if(s%span===0)return toast('Attends la fin de ton effort.');
 else{
  times[index]=span-s%span;
  frozen[index]=b.moves.map(m=>({id:m.id,n:m.n,seconds:!!m.seconds,kg:m.kg||null}))
 }
 draft.rounds=Object.keys(times).length;
 persistTimer();tick(true)
}
function progressInterval(b,t){
 const button=$('[data-act="markInterval"]'),span=intervalLength(b);
 if(!span||!button)return;
 const index=Math.floor(t/span),rest=draft.splits?.[b.uid]?.[index];
 button.disabled=!!countdown||!timer.since;
 button.textContent=rest==null?'Effort terminé · mesurer le repos':`Repos ${rest} s · Annuler la mesure`;
 button.classList.toggle('measured',rest!=null);
 if(rest!=null&&timer.since)$('#phase').textContent='Repos · intervalle '+(index+1)
}

// Un seul type de score par format. L'EMOM ne demande que le repos facultatif.
const countLaps=b=>b?.kind==='m'&&['AMRAP','Ladder ↑','Ladder ↓'].includes(b.title);
const againstClock=b=>b?.kind==='m'&&['For Time','Chipper','Buy-in / Buy-out'].includes(b.title);
function raceData(h,b,i){
 if(!againstClock(b))return null;
 const log=h.log?.find(x=>x.i===i);
 const score=h.wodScores?.[i]||log||{};
 const limit=b.mins*60;
 const sec=log?.seconds??(h.plan?.blocks.filter(x=>x.kind==='m').length===1?h.wodTime:null);
 if(!(sec>0&&sec<=limit))return null;
 let status=score.outcome;
 if(!status){
  // La V5.1 ne distinguait pas un passage anticipé d'une vraie fin de bloc.
  const legacy=h.wodScores?.[i]||(h.plan?.blocks.filter(x=>x.kind==='m').length===1?h:log);
  if(b.title!=='For Time'||legacy?.rounds!==b.rounds||legacy?.reps)return null;
  status='finished'
 }
 const left=limit-sec,ratio=left/limit;
 return {status,limit,sec,left,ratio,complete:status==='finished'}
}
function raceAdvice(h,b,i){
 const r=raceData(h,b,i);
 if(!r)return null;
 const row=h.feedback?.[i]||{};
 const display=(title,desc,dir=0)=>({...r,title,desc,dir});
 if(r.status==='skip')return display('Bloc interrompu','Ce temps ne sert pas au réglage du volume.');
 if(r.status==='unknown')return display('Temps limite atteint','Précise si tu as terminé le travail prévu pour que ce résultat serve au réglage.');
 if(h.partial||h.editedWod||h.changes?.some(x=>x.uid===b.uid))return display('Mesure conservée','Séance partielle ou metcon modifié en cours de route. Résultat exclu du réglage automatique.');
 if(r.status==='cap')return display('Travail inachevé','Un volume plus faible sera proposé à durée comparable.',-1);
 if(!r.complete)return null;
 if(r.ratio>.85)return display('Chrono à vérifier','Temps très court. Vérifie que le bloc entier est terminé. Aucun ajustement automatique.');
 const high=row.feel>=4||row.effort>=9||(!row.effort&&h.rpe>=9);
 if(high)return row.feel===5||r.ratio<.05?display('Effort très élevé','Réduire légèrement le volume à durée comparable.',-1):display('Effort élevé','Conserver le volume malgré la marge au chrono.');
 if(r.ratio>=.2){
  if(row.feel===3||row.effort>=8||h.plan?.c?.light)return display('Marge importante','Le ressenti ou la séance allégée justifie de garder le volume.');
  return display('Marge importante','À durée comparable, quelques répétitions supplémentaires pourront être proposées.',1)
 }
 if(r.ratio<.05)return display('Fin proche de la limite','Garder le volume tant que l’effort reste maîtrisé.');
 return display('Marge dans la cible','Garder ce volume pour un effort comparable.')
}
function racePanel(h,b,i){
 const a=raceAdvice(h,b,i);
 if(!a)return '';
 const progress=Math.round(100*a.sec/a.limit);
 return `<div class="race52"><div class="line"><strong>${esc(b.title)}</strong><small>${a.complete?'Terminé':a.status==='skip'?'Interrompu':a.status==='cap'?'Inachevé':'Limite atteinte'}</small></div>
 <div class="raceTime52"><span><small>${a.complete?'Chrono':'Temps passé'}</small><b>${mm(a.sec)}</b></span><span><small>Limite</small><b>${mm(a.limit)}</b></span>
 <span><small>${a.status==='skip'?'Non utilisé':'Marge'}</small><b>${mm(a.left)}</b></span></div>
 <div class="raceBar52"><i style="width:${progress}%"></i></div><b>${esc(a.title)}${a.complete?' · '+Math.round(100*a.ratio)+' % restants':''}</b>
 <small>${esc(a.desc)}</small></div>`
}
function calibrateRace(b,c){
 if(!againstClock(b))return;
 delete b.raceNote;
 const eligible=recentBlocks('m').filter(x=>x.b.title===b.title&&Math.abs(x.b.mins-b.mins)<=.25*b.mins&&x.h.date>=plus(-56)&&!x.h.editedWod&&!x.h.changes?.some(a=>a.uid===x.b.uid));
 const known=eligible.filter(x=>['finished','cap'].includes(raceData(x.h,x.b,x.i)?.status));
 const prior=known.find(x=>compactKey(x.b)===compactKey(b))||known[0];
 if(!prior){
  const last=eligible.find(x=>!raceData(x.h,x.b,x.i)&&(x.response?.feel||x.response?.effort));
  if(last){
   const f=last.response,dir=f.feel>=4||f.effort>=9?-1:!c.light&&(f.feel&&f.feel<=2||f.effort&&f.effort<=6)?1:0;
   if(dir){
    for(const m of b.moves)if(!secondsBased(m)&&(!E(m.id).tech||dir<0))m.n=Math.max(1,m.n+dir*Math.round(m.n*.06));
    b.raceNote='Selon le ressenti enregistré précédemment.'
   }
  }
  return
 }
 const a=raceAdvice(prior.h,prior.b,prior.i);
 if(!a)return;
 const note='Dernier '+b.title+' comparable · '+mm(a.sec)+' sur '+mm(a.limit)+(a.complete?' · '+mm(a.left)+' de marge':' · inachevé');
 let dir=a.dir;
 if(dir>0&&(c.light||c.energy===0||c.boxSoon||c.rpeGoal<=6))dir=0;
 let changes=0;
 if(dir){
  // Adapter uniquement les répétitions. Ni la charge ni le temps limite ne bougent.
  const inc=dir>0;
  const fraction=compactKey(prior.b)===compactKey(b)?.08:.05;
  for(const m of b.moves){
   const e=E(m.id);
   if(secondsBased(m)||inc&&e.tech)continue;
   const hard=e.db||e.eq.includes('K')||e.impact;
   const max=Math.ceil((hard?24:40)/sides(m));
   const delta=Math.floor(m.n*fraction+.5);
   if(delta<1||inc&&m.n>=max)continue;
   const goal=inc?Math.min(m.n+delta,max):Math.max(1,m.n-delta);
   if(goal!==m.n){m.n=goal;changes++}
  }
 }
 b.raceNote=note+'. '+(changes?dir>0?'Répétitions légèrement augmentées.':'Répétitions légèrement réduites.':'Pas d’ajustement supplémentaire.')
}
