
// Les six repères sont facultatifs. Les scores portent uniquement sur le metcon.
const fruitTests=[
 ['Orange Crush','AMRAP','threshold',[[169,10],[74,16],[132,12]],0,'Tenir la cadence'],
 ['Iron Apple','For Time','endurance',[[75,12],[88,12],[55,20]],5,'Finir cinq tours'],
 ['Banana Split','E2MOM','intervals',[[169,12],[150,22]],6,'Répéter six efforts'],
 ['Fruit Punch','AMRAP','engine',[[157,40],[82,16],[161,30]],0,'Enchaîner sans rupture'],
 ['Lemon Drop','For Time','threshold',[[89,12],[158,30],[132,12]],5,'Rester régulier'],
 ['The Blender','E2MOM','intervals',[[75,12],[161,24],[169,8]],6,'Contrôler le repos']
];
function fruitBlock(i,load){
 const [name,title,intent,parts,rounds]=fruitTests[i];
 return {kind:'m',title,intent,rounds,mins:12,level:1,pace:1,testName:name,
  ...(title==='E2MOM'?{goalWork:90}:{}),moves:parts.map(([id,n])=>({id,n,kg:E(id).db?load:null}))}
}
function benchKey(b){
 return JSON.stringify([b.title,b.mins,['For Time','Buy-in / Buy-out'].includes(b.title)?b.rounds:0,b.memo||'',b.moves.map(m=>[m.id,m.n,!!m.seconds,m.kg||null,m.tempo||'',m.memo||''])])
}
const fruitIndex=b=>fruitTests.findIndex((f,i)=>benchKey(b)===benchKey(fruitBlock(i,b.moves.find(m=>E(m.id).db)?.kg)));
const oneWod=h=>h.plan?.blocks.filter(b=>b.kind==='m').length===1;
function wodResult(h,i){
 const recorded=h.wodScores?.[i];
 if(recorded)return recorded;
 const actual=h.log?.filter(x=>x.seconds>0&&h.plan.blocks[x.i]?.kind==='m');
 const last=actual?.at(-1)?.i;
 const stored=actual?.find(x=>x.i===i)?.rounds;
 if(oneWod(h)||last===i)return {rounds:h.rounds??stored??null,reps:h.reps??0};
 return {rounds:stored??null,reps:0}
}
function scoreText({h,b,i,time}){
 if(againstClock(b)){
  const r=raceData(h,b,i);
  if(r)return r.complete?mm(r.sec)+' · '+mm(r.left)+' de marge':mm(r.sec)+' · '+(r.status==='cap'?'Inachevé':r.status==='skip'?'Interrompu':'Limite atteinte');
  return time!=null?mm(time)+' · Temps enregistré':'Sans chrono'
 }
 if(!countLaps(b)&&(!intervalLength(b)||h.wodScores?.[i]?.automatic||!wodResult(h,i).rounds))return time!=null?mm(time):'Sans chrono';
 const {rounds,reps}=wodResult(h,i);
 const score=rounds!=null?rounds+' tour'+(rounds!==1?'s':'')+(reps?' + '+reps+' reps':''):reps?reps+' reps':'';
 return [time!=null?mm(Math.round(time)):'',score].filter(Boolean).join(' · ')||'Sans score'
}
function validTrial(a){
 const {h,b,time,marks}=a,capTime=b.mins*60;
 if(!oneWod(h)||h.partial||h.box||h.editedWod||!(time>0)||h.changes?.some(x=>x.uid===b.uid)||b.moves.some(m=>E(m.id).db&&!validKg(m.kg)))return false;
 if(b.title==='AMRAP')return time===capTime&&Number.isInteger(h.rounds)&&h.rounds>=0&&(h.rounds||h.reps)>0;
 if(againstClock(b))return time<=capTime&&time>=capTime*.15&&!!raceData(h,b,a.i)?.complete;
 if(a.span){
  if(time!==capTime||marks.length!==capTime/a.span||h.rounds!==marks.length)return false;
  const encode=ms=>JSON.stringify(ms.map(m=>[m.id,m.n,!!m.seconds,m.kg||null]));
  return marks.every(([k])=>encode(h.splitSnapshots?.[b.uid]?.[k]||b.moves)===encode(b.moves))
 }
 return false
}
function trialScore(a){
 if(a.span)return 'Repos moyen · '+a.rest+' s';
 if(againstClock(a.b))return mm(a.time)+' · '+mm(a.b.mins*60-a.time)+' de marge';
 return a.h.rounds+' tour'+(a.h.rounds===1?'':'s')+(a.h.reps?' + '+a.h.reps+' reps':'')
}
function trialList(b){
 const trials=efforts(db.history.filter(h=>h.date<=day())).filter(a=>benchKey(a.b)===benchKey(b)),ok=trials.filter(validTrial);
 const best=ok.slice().sort((x,y)=>x.span?0:againstClock(x.b)?x.time-y.time:y.h.rounds-x.h.rounds||y.h.reps-x.h.reps)[0];
 const label=best?.span?'Dernier relevé':'Meilleur score';
 return `<h3>À conditions identiques</h3>${best?`<div class="v5insight"><small>${label} · ${shortDay(best.h.date)}</small><b>${trialScore(best)}</b></div>`:''}
 ${ok.length?ok.map(a=>linkRow('entry:'+a.h.id,formatDate(a.h.date),trialScore(a))).join(''):'<p class="small">Aucun essai comparable. Termine le WOD avec les mêmes consignes et renseigne ton score.</p>'}
 ${trials.length>ok.length?`<small>${trials.length-ok.length} résultat(s) écarté(s) du comparatif. Seuls les scores complets à format, durée, mouvements, répétitions et charges identiques sont retenus.</small>`:''}`
}
function customMarks(){
 const keys=new Set();
 return db.history.filter(h=>{
  if(!h.testName||!h.plan||!oneWod(h))return false;
  const key=benchKey(h.plan.blocks.find(b=>b.kind==='m'));
  if(keys.has(key))return false;
  keys.add(key);return true
 })
}
const splat=i=>`<svg width="48" height="48" viewBox="0 0 52 52" aria-hidden="true"><g transform="rotate(${i*27-12} 26 26)" fill="none" stroke="currentColor"><circle cx="26" cy="26" r="20" stroke-width="2.5"/>${Array.from({length:6+i%3},(_,j)=>`<path d="M27 21 L27 10 A16 16 0 0 1 38 15 L30 23 Z" fill="currentColor" stroke="none" opacity="${(j+i)%3?.96:.44}" transform="rotate(${j*360/(6+i%3)} 26 26)"/>`).join('')}</g></svg>`;
function tests(){
 const mine=customMarks(),recentTests=efforts(db.history);
 shell(`<p class="small">Six metcons de 12 min dans des séances de 35 min. Le score concerne uniquement le metcon.</p>
 ${mine.length?`<h2>Mes repères</h2>${mine.map(h=>linkRow('five-custom:'+h.id,esc(h.testName),esc(h.title)+' · '+shortDay(h.date),'chart')).join('')}`:''}
 <div class="v5collection">${fruitTests.map(([name,fmt,,,r,goal],i)=>{
  const prior=recentTests.find(a=>validTrial(a)&&fruitIndex(a.b)===i);
  return btn('five-trial:'+i,`${splat(i)}<span><small>${fmt} · 12 min</small><b>${name}</b><small>${prior?trialScore(prior):goal}</small></span>${I('right',17)}`,'v5fruit f'+i)
 }).join('')}</div>
 <details><summary>Créer mon propre repère</summary><p>Dans Activité, ouvre une séance terminée avec un seul metcon AMRAP, For Time, Chipper, Buy-in / Buy-out, EMOM, E2MOM ou E3MOM. Choisis « Créer un repère » et donne-lui un nom.</p>${btn('go:activity','Afficher l’historique','outline gap')}</details>`,'WOD repères')
}
function previewTest(i,load){
 const prior=efforts(db.history).find(a=>fruitIndex(a.b)===i&&validKg(a.b.moves.find(m=>E(m.id).db)?.kg));
 const b=fruitBlock(i,load||prior?.b.moves.find(m=>E(m.id).db)?.kg);
 const weighted=b.moves.find(m=>E(m.id).db),cfg=dailyConfig(),blocked=b.moves.filter(m=>!eligible(E(m.id),cfg));
 show(b.testName,`<p>${b.title} · 12 min · ${intentions[b.intent][0]}</p><p class="small">${esc(details(b))}</p>
 ${b.moves.map(m=>`<div class="row"><b>${reps(m)}</b><div class="grow">${E(m.id).name}<small>${loadText(m)}</small></div></div>`).join('')}
 <form id="fruit" data-i="${i}">${weighted?inp('load','Charge par haltère (kg)',weighted.kg||'','min="0.1" max="25" step="any" required'):''}
 ${blocked.length?`<p class="wrong">Indisponible avec tes contraintes du jour · ${blocked.map(m=>E(m.id).name).join(', ')}</p>`:db.active?'<p>Termine d’abord la séance en cours.</p>':submit('Préparer la séance de 35 min')}
 <small>Le plan du jour sera remplacé. Force 12 min, metcon 12 min, renfo 9 min et deux transitions.</small></form>
 <p class="small gap">${b.title==='For Time'?'Touche « J’ai terminé » dès la dernière répétition du cinquième tour. Valide ton temps.':b.title==='AMRAP'?'Note les tours complets et les répétitions en plus au bilan.':'Touche « Effort terminé » à chaque passage. La régularité des efforts est le repère.'}</p>
 <div id="trialResults">${weighted&&!weighted.kg?'<p>Indique la charge pour voir les essais comparables.</p>':trialList(b)}</div>`)
}
function dailyConfig(){
 const base=plan()?.day===day()?plan().c:db.config;
 const r=db.readiness?.date===day()?db.readiness:null;
 const last=r&&plan()?.day!==day()?{energy:r.energy,sore:r.sore,boxSoon:r.boxSoon,fresh:r.fresh,gentle:r.sleep===0||r.drive===0||r.comfort==='pain',...(r.comfort==='pain'?{technical:false,noJump:true}:{})}:{};
 return {...defaults(),...base,...last,weekSlot:undefined,mins:35,mode:'mix',focus:'basic',method:'Auto',run:'off',extra:false,format:'Auto',intent:'auto',target:'auto'}
}
function prepareTest(i,load){
 if(db.active)throw Error('Une séance est déjà en cours.');
 const b=identify(fruitBlock(i,load)),c=setDifficulty(dailyConfig());
 if(b.moves.some(m=>E(m.id).db&&!validKg(load)))throw Error('Choisis une charge disponible dans ton profil.');
 if(b.moves.some(m=>!eligible(E(m.id),c)))throw Error('Un exercice est incompatible avec tes réglages.');
 const ctx=contextFor(c,'full',new Set(b.moves.map(m=>m.id)));
 const s=strength('s',12,ctx);ctx.worked=s.moves.map(m=>E(m.id).g);
 const a=strength('a',9,ctx);
 db.plan={title:b.testName,target:'full',day:day(),reason:'Test de 12 minutes. Garde le même metcon pour comparer tes résultats.',c,blocks:[s,transition(),b,transition(),a]};
 save();go('plan')
}
function trialControls(h){
 if(!oneWod(h)||h.partial)return '';
 const b=h.plan.blocks.find(b=>b.kind==='m');
 if(!['AMRAP','For Time','Chipper','Buy-in / Buy-out','EMOM','E2MOM','E3MOM'].includes(b.title))return '';
 const name=h.testName||fruitTests[fruitIndex(b)]?.[0];
 return (name?btn('five-custom:'+h.id,'Résultats · '+esc(name),'secondary gap'):'')+btn('five-pin:'+h.id,h.testName?'Modifier le repère':'Créer un repère','outline gap')
}
function pinForm(id){
 const h=db.history.find(h=>h.id===id);
 show('Mon WOD repère',`<form id="pinTest" data-id="${id}" class="stack">${inp('label','Nom du test',h.testName||h.title,'required maxlength="45"','text')}
 <small>Garde cette séance dans ton historique pour pouvoir la refaire avec les mêmes consignes.</small>
 ${submit('Enregistrer le repère')}${h.testName?btn('five-unpin:'+id,'Retirer le repère','plain rust'):''}</form>`)
}
function customView(id){
 const h=db.history.find(h=>h.id===id),b=h.plan.blocks.find(b=>b.kind==='m');
 const blocked=h.plan.blocks.some(x=>x.moves.some(m=>!eligible(E(m.id),dailyConfig())));
 show(h.testName||h.title,`<p>${b.title} · ${b.mins} min</p><p>${b.moves.map(m=>reps(m)+' '+E(m.id).name+(E(m.id).db?' · '+loadText(m):'')).join('<br>')}</p>
 ${blocked?'<p class="wrong">Un mouvement est indisponible aujourd’hui.</p>':db.active?'':btn('replay:'+id,'Refaire la séance','primary gap')}
 ${trialList(b)}`)
}

