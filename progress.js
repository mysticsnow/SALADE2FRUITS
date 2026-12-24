
// Les crédits de série se rapportent uniquement aux séries effectivement saisies.
const shortDay=d=>formatDate(d,{day:'numeric',month:'short'});
const signed=(a,suffix='')=>(a>0?'+':'')+fr(Math.round(100*a)/100)+suffix;
const measured=(h,b)=>h.log?.find(a=>a.i===h.plan.blocks.indexOf(b))?.seconds;
function liftEntries(h){
 const found=[],seen=new Set();
 if(h.box||!h.plan)return found;
 for(const b of h.plan.blocks.filter(resistance)){
  for(const m of b.moves){
   const log=h.perBlock?.[b.uid]?.[m.id];
   if(!log?.rows?.length)continue;
   seen.add(m.id);
   found.push({h,b,id:m.id,log,tempo:String(m.tempo||'')})
  }
 }
 for(const [k,log] of Object.entries(h.sets||{})){
  const id=+k;if(seen.has(id)||!log?.rows?.length||!E(id))continue;
  const b=h.plan.blocks.find(b=>resistance(b)&&b.moves.some(m=>m.id===id));
  if(b)found.push({h,b,id,log,tempo:String(b.moves.find(m=>m.id===id).tempo||'')})
 }
 return found
}
function matchSet(data){
 const a=data[0],x=a?.log.rows.at(-1),r=a?.log.rir;
 if(!x||!Number.isInteger(r)||E(a.id).sec||E(a.id).db&&!validKg(x.kg))return null;
 for(const z of data.slice(1)){
  const y=z.log.rows.at(-1);
  if(z.h.id!==a.h.id&&z.log.rir===r&&(x.kg??null)===(y.kg??null)&&a.b.kind===z.b.kind&&a.tempo===z.tempo&&a.b.method===z.b.method){
   return {change:x.reps-y.reps,r,from:z.h.date,to:a.h.date,x,y}
  }
 }
 return null
}
function efforts(rows){
 return rows.flatMap(h=>h.plan&&!h.box?h.plan.blocks.flatMap((b,i)=>{
  if(b.kind!=='m'||!attended(h,b,i))return [];
  const span=intervalLength(b),marks=Object.entries(h.splits?.[b.uid]||{}).filter(([k,s])=>span&&Number.isInteger(+k)&&+k>=0&&+k<b.mins*60/span&&Number.isFinite(s)&&s>=0&&s<span).sort((a,b)=>a[0]-b[0]);
  const reported=h.feedback?.[i]?.rest;
  const rest=marks.length?Math.round(average(marks.map(z=>z[1]))):Number.isFinite(reported)&&reported>=0&&reported<span?reported:null;
  return [{h,b,i,span,marks,rest,reported:Number.isFinite(reported)?reported:null,time:measured(h,b)??(h.plan.blocks.filter(x=>x.kind==='m').length===1?h.wodTime:null),target:span&&b.goalWork?span-b.goalWork:null}]
 }):[])
}
function rhythmCard(a){
 const {h,b,span,marks,rest,target,reported}=a;
 const work=marks.map(z=>span-z[1]),spread=work.length>=2?Math.max(...work)-Math.min(...work):null;
 if(rest==null)return '';
 const gap=target==null?null:rest-target;
 return `<section class="v5rhythm panel"><div class="line"><strong>${esc(b.title)} · ${shortDay(h.date)}</strong><small>${marks.length?marks.length+' relevé'+(marks.length>1?'s':''):'Déclaré'}</small></div>
 <div class="v5pair"><div><small>Repos moyen</small><b>${rest} s</b></div><div><small>${target==null?'Effort moyen':'Repos visé'}</small><b>${target??span-rest} s</b></div>${gap==null?'':`<div><small>Écart</small><b class="rust">${signed(gap,' s')}</b></div>`}</div>
 ${marks.length&&reported!=null&&reported!==rest?`<p class="small">Moyenne mesurée · ${rest} s. Valeur corrigée au bilan · <b>${reported} s</b>. Cette dernière sert au recalibrage.</p>`:''}
 ${marks.length?`<div class="v5legs">${marks.map(([j,s])=>`<div><small>T${+j+1}</small><div><i style="width:${(span-s)*100/span}%"></i>${target==null?'':`<u style="left:${100*(span-target)/span}%"></u>`}</div><b>${span-s} s</b><span>${s} s</span></div>`).join('')}</div>
 <small><span class="v5legend"></span> Effort &nbsp; <span class="v5legend rest"></span> Repos${target==null?'':' &nbsp; │ Cible'}</small>`:''}
 ${spread!=null?`<p class="small">${spread?spread+' s entre l’effort le plus court et le plus long.':'Même durée d’effort sur les passages mesurés.'}${b.title==='EMOM'&&b.moves.length>1?' Les mouvements alternent.':''}</p>`:''}
 ${btn((state.demo?'five-example:':'entry:')+h.id,'Consulter la séance '+I('right',16),'subtle')}</section>`
}
function v5Overview(rows){
 const count=rows.filter(h=>!h.box&&!h.partial).length;
 const logs=rows.flatMap(liftEntries),wods=efforts(rows);
 const actual=k=>rows.reduce((s,h)=>s+(h.plan?.blocks||[]).reduce((a,b)=>a+(k.includes(b.kind)?measured(h,b)||0:0),0),0);
 const sets=logs.reduce((s,a)=>s+a.log.rows.length,0);
 const seconds=actual('sa')+actual('m');
 const guided=k=>rows.filter(h=>h.plan?.routine===k).reduce((sum,h)=>sum+(h.log||[]).filter(x=>h.plan.blocks[x.i]?.guided).reduce((t,x)=>t+x.seconds,0),0);
 const cardio=guided('cardio'),mobility=guided('mobility');
 const summary=seconds?`<div class="v5balance"><i style="width:${actual('sa')*100/seconds}%"></i></div><div class="line"><small>Force et renfo · ${duration(actual('sa')/60)}</small><small>Metcon · ${duration(actual('m')/60)}</small></div>`:'';
 return `<div class="v5overview"><div class="eyebrow">Sur la période</div><div class="v5pair"><div><b>${count}</b><small>Maison</small></div><div><b>${sets}</b><small>Séries</small></div><div><b>${wods.length}</b><small>Metcons</small></div></div>${summary}${cardio||mobility?`<small class="gap">Cardio · ${duration(cardio/60)} &nbsp; Mobilité · ${duration(mobility/60)}</small>`:''}
 <small>${rows.filter(h=>h.box).length} en box · ${rows.filter(h=>!h.box&&h.partial).length} partielle(s)${summary?' · Temps des blocs chronométrés':''}</small></div>`
}
function liftView(rows){
 const logs=rows.flatMap(liftEntries),ids=uniq([...logs.map(x=>x.id),...db.history.flatMap(h=>liftEntries(h).map(x=>x.id))]);
 const id=state.demo?0:state.id??ids[0];if(id!=null&&!ids.includes(id))ids.unshift(id);
 const data=logs.filter(z=>z.id===id),e=E(id),cmp=matchSet(data);
 const volumes=Object.keys(groups).map(k=>[k,logs.filter(a=>E(a.id).g===k).reduce((s,a)=>s+a.log.rows.length,0)]).filter(a=>a[1]).sort((a,b)=>b[1]-a[1]);
 const all=data.flatMap(a=>a.log.rows),best=e?.db?Math.max(0,...all.map(r=>r.kg||0)):Math.max(0,...all.map(r=>r.reps));
 const unit=e?.db?' kg':e?.sec?' s':' reps';
 const series=data.map(a=>[a.h.date,Math.max(...a.log.rows.map(r=>e.db?r.kg||0:r.reps))]).reverse();
 const max=Math.max(1,...series.map(a=>a[1])),min=Math.min(max,...series.map(a=>a[1]));
 const coords=series.map(([,v],i)=>[7+i*286/Math.max(1,series.length-1),max===min?42:77-70*(v-min)/(max-min)]);
 const chart=series.length>1?`<svg viewBox="0 0 300 86" role="img" aria-label="Évolution du maximum par bloc, de ${fr(series[0][1])} à ${fr(series.at(-1)[1])}${unit}"><path d="M7 7h286M7 42h286M7 77h286" stroke="var(--line)" stroke-dasharray="3,3"/><polyline fill="none" stroke="var(--rust)" stroke-width="2.5" points="${coords.map(c=>c.join(',')).join(' ')}"/>${coords.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="var(--orange)"/>`).join('')}</svg><div class="line"><small>${shortDay(series[0][0])}</small><small>${shortDay(series.at(-1)[0])}</small></div>`:'';
 return `<h2>Force et renforcement</h2>${ids.length?sel('exercise',Object.fromEntries(ids.map(i=>[i,E(i).name])),id,'Mouvement'):''}
 ${data.length?`<section class="panel gap"><div class="line"><div><small>Meilleure ${e.db?'charge par haltère':'série'}</small><b class="stat">${fr(best)}${unit}</b></div><strong>${all.length} série${all.length>1?'s':''}</strong></div>${chart}
 ${cmp?`<div class="v5insight"><b>${cmp.change?signed(cmp.change)+' rep'+(Math.abs(cmp.change)>1?'s':''):'Même nombre de reps'} à RIR ${cmp.r}${cmp.r===4?'+':''}</b><p>${cmp.y.reps} → ${cmp.x.reps} reps${cmp.x.kg?' à '+kg(cmp.x.kg):''} entre le ${shortDay(cmp.from)} et le ${shortDay(cmp.to)}.</p><small>Dernière série, mêmes charge, bloc, méthode et tempo.</small></div>`:`<small class="gap">${e.sec?'Durées indiquées en secondes.':'Pour comparer la dernière série, renseigne le RIR à charge, méthode et tempo identiques sur deux séances du même type.'}</small>`}</section>
 <details><summary>Mes séries</summary>${data.map(z=>btn((state.demo?'five-example:':'entry:')+z.h.id,`<div class="grow">${shortDay(z.h.date)} · ${esc(z.b.title)}${setText(z.log)}</div>${I('right',16)}`,'row')).join('')}</details>`:`<div class="v5empty">Saisis tes séries pendant une séance pour suivre tes records sur cette période. Le RIR indique combien de répétitions tu aurais encore pu faire.</div>`}
 ${volumes.length?`<h2>Volume musculaire</h2><small>Séries saisies par groupe principal, hors box et WOD.</small><section class="v5volume">${volumes.map(([k,n])=>`<div><span>${groups[k]}</span><div><i style="width:${100*n/volumes[0][1]}%"></i></div><b>${n}</b></div>`).join('')}</section>`:''}
 ${linkRow('go:muscles','Sollicitations musculaires','Séances maison et box','chart')}`
}
function wodView(rows){
 const w=efforts(rows),traces=w.filter(a=>a.rest!=null),races=w.filter(a=>raceData(a.h,a.b,a.i));
 return `<h2>Condition physique</h2>${races.length?`<h3>Temps et marge</h3>${racePanel(races[0].h,races[0].b,races[0].i)}
 <details><summary>Comment lire la marge ?</summary><p>Le temps restant est comparé à la limite du bloc. À partir de 20 % de marge, le prochain volume peut augmenter si le ressenti le permet. En dessous de 5 %, l’effort ressenti aide à décider s’il faut alléger. Seuls les résultats confirmés, à format identique et durée voisine, servent au réglage.</p></details>`:''}${traces.length?rhythmCard(traces[0])+(traces.length>1?`<details><summary>Autres intervalles mesurés</summary>${traces.slice(1).map(rhythmCard).join('')}</details>`:''):`<p class="v5empty">En EMOM, E2MOM ou E3MOM, touche « Effort terminé » à chaque passage. Tu verras ici la durée de tes efforts et l’écart au repos visé.</p>`}
 ${linkRow('go:tests','Mes WOD repères','Comparer des efforts identiques','chart')}
 ${w.length?`<h3>Résultats des WOD</h3>${w.map(a=>linkRow((state.demo?'five-example:':'entry:')+a.h.id,esc(a.b.title)+' · '+shortDay(a.h.date),scoreText(a)+(a.h.partial?' · Partiel':''))).join('')}`:''}`
}
function statPanel(){
 const n=state.days||28,rows=state.demo?sampleRows():n===3650?db.history.filter(h=>h.date<=day()):recent(n).filter(h=>h.date<=day());
 return `${!db.history.length?btn('five-demo',state.demo?'Exemple fictif · Revenir à mes données':'Voir un exemple de progression','v5sample'):''}${state.demo?'':'<div class="gap">'+sel('period',{7:'7 derniers jours',28:'4 dernières semaines',90:'90 derniers jours',3650:'Toutes les séances'},n)+'</div>'}
 ${v5Overview(rows)}<div class="seg gap">${btn('five-lift','Force',state.wod?'':'active')}${btn('five-wod','Metcon',state.wod?'active':'')}</div>
 ${state.wod?wodView(rows):liftView(rows)}`
}


// Aperçu en lecture seule. Aucune séance fictive n’est ajoutée au compte.
function sampleRows(){
 return [0,1,2].map(j=>{
  const b={...fruitBlock(2,15),uid:'demoWod'},s={kind:'s',uid:'demoLift',mins:12,title:'Force',method:'Séries classiques',moves:[{id:0,n:8,kg:15}]};
  const reps=[10,8,7][j],kg=[15,15,12.5][j],series={rir:2,rows:[{kg,reps},{kg,reps},{kg,reps}]};
  return {id:-(j+1),date:plus(-1-j*5),name:'Exemple',groups:['ch'],used:[0],plan:{title:'Exemple',blocks:[s,b]},perBlock:{demoLift:{0:series}},rounds:6,reps:0,
   log:[{i:0,seconds:720},{i:1,seconds:720}],splits:{demoWod:{0:35+j*6,1:33+j*6,2:34+j*6,3:28+j*6,4:29+j*6,5:27+j*6}}}
 })
}
function showSample(i){
 const h=sampleRows().find(h=>h.id===i);
 if(!h)return;
 show('Exemple de séance',`<p>Ces données sont fictives.</p><h3>Dumbbell Bench Press</h3>${setText(h.perBlock.demoLift[0])}<h3>E2MOM · 12 min</h3><p>${Object.values(h.splits.demoWod).join(' s · ')} s de repos</p>`)
}

