
// Le chrono ne dépend jamais de l’affichage ou des décisions du coach.
function blockStep(b,t){
 if(intervalLength(b))return Math.floor(t/intervalLength(b));
 if(b.paced)return strengthAt(b,t).slot;
 if(b.title==='Intervals')return Math.floor(t/60);
 return null
}
function lastStep(b){
 if(intervalLength(b))return b.rounds-1;
 if(b.paced)return b.rounds*(b.pairPace?1:b.moves.length)-1;
 if(b.title==='Intervals')return b.mins-1;
 return Infinity
}
function sourceKey(b){return JSON.stringify([b.mins,b.moves.map(m=>[m.id,m.n,m.kg,m.tempo]),b.level,b.rounds])}
function restTrend(b){
 const span=intervalLength(b),marks=draft.splits?.[b.uid];
 if(!span||!marks||b.lock||!b.goalWork)return null;
 const n=blockStep(b,Math.floor(elapsed()));
 if(n>=lastStep(b)||marks[n]==null)return null;
 const needed=b.title==='EMOM'?Math.max(3,b.moves.length):3;
 const after=Math.max(draft.ignore?.[b.uid]??-1,draft.changes?.filter(x=>x.uid===b.uid).at(-1)?.step??-1);
 const keys=Array.from({length:needed},(_,j)=>n-j);
 if(keys.at(-1)<=after||keys.some(k=>!Number.isFinite(marks[k])))return null;
 // Ne pas mélanger deux prescriptions avant de proposer un changement.
 const fingerprint=moves=>JSON.stringify(moves.map(m=>[m.id,m.n,!!m.seconds,m.kg||null]));
 const current=fingerprint(b.moves);
 if(keys.some(k=>fingerprint(draft.splitSnapshots?.[b.uid]?.[k]||b.moves)!==current))return null;
 const values=keys.map(k=>marks[k]),target=span-b.goalWork,avg=Math.round(average(values)),gap=avg-target;
 if(values.some(v=>v>span*.82))return null;
 const threshold=span===60?7:span===120?12:16;
 if(Math.abs(gap)<threshold||!values.every(v=>Math.sign(gap)*(v-target)>=threshold/2))return null;
 if(gap>0&&(plan().c.light||Math.min(...values)<=0))return null;
 return {avg,dir:Math.sign(gap),target,gap,needed,step:n}
}
function coachButton(b){
 const el=$('#coachTip');
 if(!el)return;
 const info=restTrend(b);
 el.hidden=!info;
 if(info)el.textContent=`Repos ${info.avg} s · voir l’ajustement`
}
function adaptOptions(b,dir,trend=null,j=null){
 const next=clone(b);
 if(trend){
  const {fixed,reps}=measuredCost(b);
  if(reps)next.pace=cap((intervalLength(b)-trend.avg-fixed)/reps,.65,1.55)
 }
 if(b.title==='Intervals'&&(!timer||nowBlock()!==b)&&b.level+dir>=0&&b.level+dir<=2){
  next.level+=dir;
  return next
 }
 if(isFixedClock(b)){
  // Conserver les fenêtres fixes. Modifier la cadence proposée, jamais le temps du Tabata.
  next.cadence=dir<0?'Allure modérée · réduis la cadence et récupère si nécessaire.':'Allure soutenue · essaie une répétition propre de plus par effort.';
  return next
 }
 let mult=trend?cap(Math.abs(trend.gap)/(Math.max(10,intervalLength(b)-trend.avg)*2),.06,.22):.12;
 for(const [index,m] of next.moves.entries()){
  if(j!=null&&j!==index)continue;
  const timed=secondsBased(m);
  const old=m.n;
  const step=timed?5:1;
  let amount=j!=null?step:Math.max(step,Math.round(m.n*mult/step)*step);
  if(!timed&&(E(m.id).tech||E(m.id).db))amount=Math.min(amount,j!=null?1:2);
  if(j!=null&&m.kg===25&&dir>0&&old>=8&&!m.tempo){
   m.tempo='3-1-1';m.why='Garde la charge et ralentis la descente.';continue
  }
  const span=intervalLength(b);
  const hi=span?Math.max(old,limits(m,span)[1]):Math.max(old,timed?90:60);
  m.n=cap(old+dir*amount,Math.min(old,step),hi);
  if(old!==m.n)m.why=dir>0?'Volume augmenté':'Volume réduit'
 }
 return next
}
function variationRows(b,next){
 if(b.level!==next.level)return `<p>Effort par minute · ${rollTime(b)} s → <b>${rollTime(next)} s</b></p>`;
 if(next.cadence!==b.cadence)return `<p>${esc(next.cadence)}</p>`;
 return next.moves.map((m,j)=>{
  const was=b.moves[j];if(was.n===m.n&&was.tempo===m.tempo)return '';
  return `<div class="changeLine"><small>${esc(E(m.id).name)}</small><b>${reps(was)} → ${reps(m)}${m.tempo?' · '+esc(m.tempo):''}</b></div>`
 }).join('')
}
let coaching=null;
function coachOffer(i,dir,info=null,j=null,rir=null){
 const b=plan().blocks[i];if(!b||b.lock)return;
 const live=!!timer&&timer.i===i;
 if(timer&&(timer.i>i||timer.waiting))return;
 const step=live?blockStep(b,Math.floor(elapsed())):null;
 if(live&&step!=null&&step>=lastStep(b))return toast('Dernier départ. Indique ton ressenti au bilan.');
 const next=adaptOptions(b,dir,info,j);
 const what=variationRows(b,next);
 if(!what)return toast('Limite atteinte. Utilise le crayon pour personnaliser ce mouvement.');
 const why=info?`Repos moyen de ${info.avg} s sur ${info.needed} tours, pour ${info.target} s visées.`:
 rir!=null?`Tu indiques ${rir}${rir===4?'+':''} répétition${rir>1?'s':''} en réserve. Cible · ${rirGoal(plan().c)}.`:'Essaie cette variante si elle correspond à ton énergie du jour.';
 coaching={i,j,uid:b.uid,before:sourceKey(b),next,step,info,rir,live,why};
 show(dir>0?'Augmenter l’effort':'Alléger l’effort',`<p>${why}</p>
 ${live?'<small>Le chrono continue. Le changement concernera les efforts suivants.</small>':''}
 <div class="changeBox">${what}</div>
 ${intervalLength(b)?`<small>Travail estimé après ajustement · ${measureWork(next)} s sur ${intervalLength(b)} s.</small>`:''}
 ${btn('plan-accept','Accepter','primary gap')}${btn('plan-keep','Conserver','secondary gap')}
 ${!isFixedClock(b)?btn('plan-custom','Personnaliser','plain gap'):''}`)
}
function validOffer(){
 const a=coaching,b=a&&plan()?.blocks[a.i];
 if(!b||b.uid!==a.uid||b.lock||sourceKey(b)!==a.before||a.live&&(!timer||timer.waiting||timer.i!==a.i||a.step!=null&&blockStep(b,Math.floor(elapsed()))!==a.step)){
  coaching=null;closeModal();toast('Le bloc a évolué. Redemande un ajustement.');return null
 }
 return b
}
function customOffer(){
 const b=validOffer();if(!b)return;
 const {next,j}=coaching;
 show('Personnaliser l’effort',`<form id="coachEdit" class="stack">${next.moves.map((m,index)=>{
  if(j!=null&&index!==j)return '';
  const label=E(m.id).name+(secondsBased(m)?' · s':' · reps')+(sides(m)===2?' par côté':'');
  return inp('n'+index,esc(label),m.n,'min="1" max="600" required')
 }).join('')}${submit('Appliquer')}${btn('plan-keep','Conserver','plain')}</form>`)
}
function acceptOffer(fd){
 const b=validOffer();if(!b)return;
 const {i,next,step,live,rir,j,info}=coaching;
 if(fd)next.moves.forEach((m,k)=>{if(fd.has('n'+k)){m.n=+fd.get('n'+k);m.tempo=b.moves[k].tempo;m.why='Volume personnalisé'}});
 const span=intervalLength(b);
 if(span&&measureWork(next)>=span&&measureWork(next)>=measureWork(b))throw Error('Le volume estimé dépasse le temps du tour. Réduis les répétitions.');
 if(live){
  draft.changes??=[];
  draft.changes.push({uid:b.uid,step,seconds:Math.floor(elapsed()),rir,j,avg:info?.avg,from:b.moves.map(m=>m.n),to:next.moves.map(m=>m.n),beforeTempo:b.moves.map(m=>m.tempo),afterTempo:next.moves.map(m=>m.tempo),level:next.level,cadence:next.cadence,
   detail:variationRows(b,next).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()});
  if(info){draft.ignore??={};draft.ignore[b.uid]=step}
 }
 b.moves=next.moves;b.level=next.level;b.cadence=next.cadence;
 if(info)b.pace=next.pace;
 coaching=null;redraw(live?'Consignes mises à jour pour la suite.':'Variante appliquée.')
}
function keepOffer(){
 if(coaching?.info&&timer){
  draft.ignore??={};draft.ignore[coaching.uid]=coaching.step;persistTimer()
 }
 coaching=null;closeModal();if(timer)tick(true)
}
function rirDialog(i,j){
 const b=plan().blocks[i];
 if(!timer||timer.i!==i||b.lock)return;
 show('Après ta série',`<b>${esc(E(b.moves[j].id).name)}</b><p>Combien de répétitions propres pouvais-tu encore faire ?</p>
 <div class="rirPick">${[0,1,2,3,4].map(n=>btn('plan-rir:'+i+':'+j+':'+n,n===4?'4+':String(n),'secondary')).join('')}</div>
 <small class="gap">Cible · ${rirGoal(plan().c)}. L’ajustement est facultatif. Enregistre tes séries et ta charge séparément.</small>${btn('close','Fermer','plain gap')}`)
}
function rirResponse(i,j,n){
 const b=plan().blocks[i];if(!timer||timer.i!==i||timer.waiting)return;
 if(b.paced&&draft.changes?.some(a=>a.uid===b.uid&&a.j===j&&a.step===blockStep(b,Math.floor(elapsed())))){
  coaching=null;closeModal();toast('Série déjà ajustée. Attends le prochain départ.');return
 }
 const delta=n-rirGoal(plan().c);
 if(!delta||plan().c.light&&delta>0){closeModal();toast('Garde la même prescription.');return}
 if(b.paced&&(b.pairPace||strengthAt(b,Math.floor(elapsed())).idx>=j)&&strengthAt(b,Math.floor(elapsed())).round>=b.rounds){
  closeModal();toast('Dernière série. Renseigne ton résultat dans « Saisir mes séries ».');return
 }
 coachOffer(i,Math.sign(delta),null,j,n)
}
function suggestSets(i,j){
 const b=plan().blocks[i],s=draft.perBlock?.[b.uid]?.[b.moves[j].id];
 if(timer?.i===i&&s?.rows.length&&s.rir!=null&&s.rows.length<plannedSets(b,j)&&!b.lock&&!E(b.moves[j].id).sec&&b.focus==='basic')rirResponse(i,j,s.rir)
}
function expectedSet(b,m,r){
 const j=b.moves.indexOf(m);
 const slot=b.pairPace?r:r*b.moves.length+j;
 const change=draft.changes?.find(a=>a.uid===b.uid&&a.step!=null&&slot<=a.step&&a.from[j]!==a.to[j]);
 return change?.from[j]??m.n
}
function nextCue(b,t){
 const step=blockStep(b,t);
 if(step==null||!draft.changes)return '';
 const changed=draft.changes.some(x=>x.uid===b.uid&&x.step===step);
 return changed?'Prochain départ · ':''
}
function changeSummary(h,b){
 const changes=h.changes?.filter(x=>x.uid===b.uid)||[];
 if(!changes.length)return '';
 return '<div class="changes"><b>Ajustements acceptés</b>'+changes.map(x=>`<small>${mm(x.seconds)} · ${esc(x.detail)}</small>`).join('')+'</div>'
}
function coachAction(key,i,j,k){
 switch(key){
  case 'plan-date':return changeCycle();
  case 'plan-week':state.previewWeek=i;program();
   $('.weekView')?.scrollIntoView?.({block:'start'});return;
  case 'plan-gear':return applyGear(i,j,k);
  case 'plan-tools':return gearDialog(i,j);
  case 'plan-rate':return rirDialog(i,j);
  case 'plan-rir':return rirResponse(i,j,+k);
  case 'plan-scale':return coachOffer(i,j);
  case 'plan-tip':{
   if(!timer)return;
   const info=restTrend(nowBlock());if(info)coachOffer(timer.i,info.dir,info);return
  }
  case 'plan-custom':return customOffer();
  case 'plan-accept':return acceptOffer();
  case 'plan-keep':return keepOffer()
 }
}
