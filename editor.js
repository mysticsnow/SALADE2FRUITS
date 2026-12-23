
function syncSetup(){
 const f=$('#setup');if(!f)return;
 const m=f.elements.mode.value,hidden=['muscle','wod','cardio'].includes(m);
 $('#focusBox').hidden=hidden;
 $('#intentBox').hidden=['strength','muscle'].includes(m);
 $('#intentHelp').textContent=intentions[f.elements.intent.value]?.[2]||'Le moteur choisit selon la durée et le format du WOD.';
 f.elements.method.closest('label').hidden=['wod','cardio'].includes(m)||(!hidden&&['skill','complex'].includes(f.elements.focus.value));
 f.elements.format.closest('label').hidden=['muscle','strength'].includes(m)
}
function finFields(b,optional=false){
 const choice=optional?{'':'Décider à la fin',...finishers}:finishers;
 const type=b?.type||(optional?'':'mobility'),mins=b?.mins||5;
 return `<div class="stack finFields">${sel('finType',choice,type,'Type de finisher')}
 <div class="finZone" ${type==='muscle'?'':'hidden'}>${sel('finTarget',targets,b?.target||'auto','Groupe musculaire')}</div>
 <div class="finDuration" ${type?'':'hidden'}><b>Minutes en plus</b>
 <div class="presets">${[3,5,8,10,15].map(n=>btn('v-min:'+n,n+'′','chip'+(mins===n?' active':''))).join('')}</div>
 ${inp('finMins','Durée libre (min)',mins,'min="1" max="120" required')}</div></div>`
}
function finForm(b,atEnd=false){
 return `<form class="stack gap" id="finisher">${finFields(b)}${submit(atEnd?'Voir le finisher':b?'Valider mon choix':'Ajouter le finisher')}${b&&!timer?.waiting?btn('v-unfin','Retirer le finisher','plain rust'):''}</form>`
}
function finFromForm(p,fd){
 return makeFinisher(p,fd.get('finType'),+fd.get('finMins'),fd.get('finType')==='muscle'?fd.get('finTarget'):'auto')
}
function redraw(msg=''){
 closeModal();
 if(timer){
  persistTimer();if(timer.waiting)showDecision();else drawTimer()
 }else{save();renderPlan()}
 if(msg)toast(msg)
}
function editMove(i,j){
 const b=plan().blocks[i],m=b.moves[j],e=E(m.id);
 show(e.name,`<p>${equipment(e)} · ${groups[e.g]}</p>${video(e.id,'Voir la démo')}
 <form id="edit" data-i="${i}" data-j="${j}" class="stack gap">
 ${isTimed(b)?`<small>Durée liée au format · ${rollTime(b)} s</small>`:inp('n',e.sec||m.seconds?'Durée en secondes':'Répétitions'+(e.one?' par côté':''),m.n,'min="1" max="600" required')}
 ${e.db?inp('kg',b.focus==='complex'?'Charge par haltère pour le complexe (kg)':'Charge par haltère (kg)',m.kg||'','min="0.1" max="25" step="any" placeholder="Libre"')+'<small>Jusqu’à 10 kg, puis 12,5 / 15 / 17,5 / 20 / 25 kg.</small>':''}
 ${resistance(b)?inp('tempo','Tempo',m.tempo,'maxlength="32" placeholder="Ex. 3-1-1"','text'):''}
 ${inp('memo','Note',m.memo,'maxlength="180" placeholder="Repère personnel…"','text')}
 ${submit('Appliquer')}</form>
 <div class="grid gap">${j>0?btn(`v-shift:${i}:${j}:-1`,'↑ Monter','secondary'):''}${j<b.moves.length-1?btn(`v-shift:${i}:${j}:1`,'↓ Descendre','secondary'):''}</div>
 ${btn(`v-pick:${i}:${j}`,'Remplacer le mouvement','outline gap')}
 ${b.moves.length>1?btn(`v-rmmove:${i}:${j}`,'Retirer le mouvement','plain gap rust'):''}`)
}
function chooseMove(i,j){
 const p=plan(),b=p.blocks[i],old=b.moves[j],base=b.kind==='f'?finisherPool(b.type,p.c,b.target):list;
 const compatible=e=>b.kind==='f'||(b.focus==='complex'?e.eq==='D'&&!e.sec:b.focus==='skill'?[52,53,54,51,50,55,135,136,154,28,24].includes(e.id):['b',resistance(b)?'s':'m'].includes(e.use));
 const items=base.filter(e=>compatible(e)&&eligible(e,p.c)&&!b.moves.some(m=>m.id===e.id)&&!(p.c.mode==='cardio'&&b.kind!=='f'&&(e.db||e.eq.includes('K'))));
 const score=e=>(old&&E(old.id).g===e.g?10:0)+(db.liked.includes(e.id)?5:0)-(p.blocks.some(x=>x.moves.some(m=>m.id===e.id))?3:0);
 items.sort((a,b)=>score(b)-score(a));
 show(old?'Remplacer le mouvement':'Ajouter un mouvement',`<small>Les contraintes du jour sont appliquées.</small>${old&&E(old.id).eq.includes('R')&&items.some(e=>e.id===157)?btn(`v-insert:${i}:${j}:157`,'Jumping Jacks · même durée','secondary gap'):''}
 <input id="findAlt" class="gap" type="search" placeholder="Rechercher un mouvement" aria-label="Rechercher un mouvement">
 ${items.map(a=>btn(`v-insert:${i}:${j}:${a.id}`,`<span>${a.name}<small>${equipment(a)} · ${groups[a.g]}</small></span>${I('right',18)}`,'row choice')).join('')||'<p>Aucun autre mouvement compatible.</p>'}`)
}
function moveGuard(b,j){
 const m=b.moves[j];
 if(draft.perBlock?.[b.uid]?.[m?.id]?.rows?.length)throw Error('Ce mouvement a des séries enregistrées. Décoche-les avant de le retirer.');
 if(b.title==='Buy-in / Buy-out'&&b.moves.length<3)throw Error('Ce format demande au moins trois exercices.')
}
function validateCount(b,count,mins=b.mins,rounds=b.rounds){
 if(intervalLength(b)>60&&mins%(intervalLength(b)/60))throw Error('Choisis une durée multiple de '+intervalLength(b)/60+' min pour avoir des tours complets.');
 if(b.paced&&mins*60<(b.pairPace?1:count)*rounds*30)throw Error('Prévois au moins 30 s par départ. Réduis le nombre de séries ou augmente la durée.');
 if((b.kind==='f'||['EMOM','Intervals'].includes(b.title)||b.method==='EMOM force')&&count>mins)throw Error('Prévois au moins une minute par exercice ou retire un mouvement.');
 if(b.title==='Buy-in / Buy-out'&&count<3)throw Error('Garde au moins trois exercices pour ce format.');
 if(b.focus==='complex'&&count<2)throw Error('Garde au moins deux mouvements pour un complexe.');
 if(b.title==='Tabata'&&count>Math.floor(mins/5)*8+Math.min(8,mins%5*2))throw Error('Ajoute du temps pour faire tous les exercices.')
}
function editingAllowed(i){
 return !timer||(!timer.waiting&&i>timer.i)
}
function canSwap(i,d){
 const a=plan().blocks[i],b=plan().blocks[i+d*2];
 return !!(a&&b&&coreBlock(a)&&coreBlock(b)&&!a.lock&&!b.lock&&editingAllowed(i)&&editingAllowed(i+d*2))
}
function editBlock(i){
 const p=plan(),b=p.blocks[i],canEdit=editingAllowed(i);
 const multi=p.blocks.filter(coreBlock).length>1;
 const rounds=b.method!=='EMOM force'&&(resistance(b)||['For Time','Buy-in / Buy-out'].includes(b.title));
 const lock=btn('v-lock:'+i,I(b.lock?'unlock':'lock',18)+(b.lock?'Déverrouiller':'Verrouiller ce bloc'),'outline gap');
 show(blockName(b),b.lock?`<p>Ce bloc est protégé contre les modifications et la régénération.</p>`+lock:
 `<form id="blockEdit" data-i="${i}" class="stack">
 ${inp('blockMin','Durée du bloc (min)',b.mins,'min="1" max="120" required')}
 ${rounds?inp('rounds',resistance(b)?'Séries':'Tours',b.rounds,'min="1" max="99" required'):''}
 ${resistance(b)&&!b.paced&&b.method!=='EMOM force'?inp('rest','Repos entre séries (s)',b.rest,'min="0" max="600" required'):''}
 ${inp('memo','Note de bloc',b.memo,'maxlength="260"','text')}
 ${submit('Appliquer')}</form>`+lock+
 (b.kind==='r'?canEdit?btn('v-remove:'+i,'Retirer la course','plain gap rust'):'':`
 <div class="grid gap">${canSwap(i,-1)?btn('v-swap:'+i+':-1','↑ Monter','secondary'):''}${canSwap(i,1)?btn('v-swap:'+i+':1','↓ Descendre','secondary'):''}</div>
 ${canEdit?btn('v-refresh:'+i,I('shuffle',18)+'Régénérer ce bloc','secondary gap'):''}
 ${btn('v-copy:'+i,'Dupliquer ce bloc','secondary gap')}
 ${canEdit&&multi?btn('v-remove:'+i,'Retirer ce bloc','plain gap rust'):''}`))
}
function newBlock(){
 show('Ajouter un bloc',`<form id="newBlock" class="stack">${sel('kind',{s:'Force',m:'Metcon',a:'Renfo'},'a','Bloc')}
 <div hidden id="newFocus">${sel('focus',strengthTypes,'basic','Type de force')}</div>
 <div hidden id="newFormat">${sel('format',arrMap(formats),'Auto','Format du metcon')}</div>
 ${inp('blockMin','Durée du bloc (min)',5,'min="2" max="120" required')}
 <small>Une transition d’une minute sera ajoutée. Tu pourras ensuite ajuster la durée totale.</small>
 ${submit('Ajouter le bloc')}</form>`)
}
function appendBlock(b,after){
 const p=plan();
 const last=p.blocks.findLastIndex(coreBlock);
 if(timer&&timer.i>last)throw Error('La partie principale de la séance est déjà terminée.');
 const at=Math.max(timer?.i??0,after??last);
 if(at>last)throw Error('Ajout impossible pendant la course finale.');
 p.blocks.splice(at+1,0,transition(),identify(b));redraw('Bloc ajouté. Durée totale · '+total(p)+' min.');jumpTo(at+2)
}
function buildBlock(p,kind,mins,replace=-1,newOpts={}){
 const rest=p.blocks.filter((b,i)=>i!==replace),used=new Set(rest.flatMap(b=>b.moves.map(m=>m.id)));
 const c={...p.c,...newOpts},ctx=contextFor(c,p.target,used,true);
 ctx.worked=rest.filter(b=>b.kind==='s').flatMap(b=>b.moves.map(m=>E(m.id).g));
 ctx.strictTime=true;const fresh=kind==='m'?metcon(mins,ctx):strength(kind,mins,ctx);
 validateCount(fresh,fresh.moves.length);return fresh
}
function regenerate(i){
 const p=clone(plan()),indexes=p.blocks.map((_,j)=>j).filter(j=>coreBlock(p.blocks[j])&&!p.blocks[j].lock&&editingAllowed(j)&&(i===undefined||i===j));
 if(!indexes.length)throw Error('Aucun bloc déverrouillé à régénérer.');
 for(const idx of indexes){
  const b=p.blocks[idx],old=b.moves.map(x=>x.id).join();
  let next;
  for(let tries=0;tries<6;tries++){
   next=buildBlock(p,b.kind,b.mins,idx,b.kind==='s'?{focus:p.c.focus==='auto'?'auto':b.focus}:{});if(next.moves.map(x=>x.id).join()!==old)break
  }
  p.blocks[idx]=next
 }
 const changed=signature(p)!==signature(plan());db.plan=p;redraw(changed?'Exercices renouvelés.':'Aucune autre combinaison disponible.')
}
function resizeBlock(b,mins){
 const rounds=b.rounds?Math.max(1,Math.round(b.rounds*mins/b.mins)):b.rounds;
 validateCount(b,b.moves.length,mins,rounds);
 if(intervalLength(b))b.rounds=mins*60/intervalLength(b);
 else if(b.method==='EMOM force')b.rounds=Math.ceil(mins/b.moves.length);
 else if(b.rounds)b.rounds=rounds;
 b.mins=mins
}
function balance(){
 const p=clone(plan());
 let diff=(p.acceptedMins??p.c.mins)-coreTime(p);
 const pool=p.blocks.filter((b,i)=>coreBlock(b)&&intervalLength(b)<=60&&!b.lock&&editingAllowed(i));
 const orig=new Map(pool.map(b=>[b.uid,b.mins]));
 while(diff){
  const b=pool.filter(x=>diff>0?x.mins<120:x.mins>Math.max(2,x.moves.length, x.kind==='s'?3:2)).sort((a,b)=>Math.sign(diff)*(a.mins/orig.get(a.uid)-b.mins/orig.get(b.uid)))[0];
  if(!b)throw Error('Durée impossible avec les blocs verrouillés ou déjà lancés. Ajuste la durée manuellement.');
  b.mins+=Math.sign(diff);diff-=Math.sign(diff)
 }
 for(const b of pool){const to=b.mins;b.mins=orig.get(b.uid);resizeBlock(b,to)}
 db.plan=p;redraw('Durée rééquilibrée · '+coreTime(p)+' min hors suppléments.')
}


function vAction(key,i,j,k){
 const p=plan(),b=p.blocks[i],m=b?.moves[j],fin=p.blocks.find(b=>b.kind==='f');
 switch(key){
  case 'v-current':return jumpTo(timer.i);
  case 'v-jump':return jumpTo(i);
  case 'v-min':{
   const f=modal.open?modal.querySelector('form'):$('#finisher')||$('#setup');
   f.elements.finMins.value=i;f.querySelectorAll('.presets button').forEach(el=>el.classList.toggle('active',el.dataset.act==='v-min:'+i));break
  }
  case 'v-fin':show('Finisher en supplément',finForm(fin));break;
  case 'v-unfin':if(fin)p.blocks.pop();redraw();break;
  case 'v-skip':if(fin)p.blocks.pop();endTraining(false);break;
  case 'v-launch':{
   timer.waiting=false;timer.spent=0;timer.since=0;countdown=Date.now()+(db.delay||3)*1000;
   screen='timer';wake();audioReady();persistTimer();drawTimer();jumpTo(timer.i);beat=setInterval(tick,180);break
  }
  case 'v-move':editMove(i,j);break;
  case 'v-addmove':validateCount(b,b.moves.length+1);chooseMove(i,-1);break;
  case 'v-pick':moveGuard(b,j);chooseMove(i,j);break;
  case 'v-shift':[b.moves[j],b.moves[j+k]]=[b.moves[j+k],m];redraw();break;
  case 'v-insert':{
   if(j===-1)validateCount(b,b.moves.length+1);
   const fresh=move(k,resistance(b)?'s':'m',p.c);
   if(b.kind==='f'){fresh.n=b.on;fresh.seconds=true;fresh.kg=null}
   if(b.focus==='complex'){fresh.n=2;fresh.kg=b.moves[0].kg}
   if(m&&E(m.id).eq.includes('R')&&k===157){fresh.n=m.n;fresh.seconds=true}
   if(j===-1)b.moves.push(fresh);else b.moves[j]=fresh;
   redraw();break
  }
  case 'v-rmmove':moveGuard(b,j);validateCount(b,b.moves.length-1);b.moves.splice(j,1);redraw();break;
  case 'v-block':editBlock(i);break;
  case 'v-lock':b.lock=!b.lock;redraw(b.lock?'Bloc verrouillé.':'Bloc déverrouillé.');break;
  case 'v-addblock':newBlock();break;
  case 'v-copy':appendBlock(clone(b),i);break;
  case 'v-remove':show('Retirer ce bloc ?',`<p>${esc(blockName(b))} · ${b.mins} min</p>${btn('v-delete:'+i,'Retirer','danger gap')}${btn('close','Annuler','plain gap')}`);break;
  case 'v-delete':{
   if(b.kind==='r'){
    p.blocks.splice(i,1);p.c.run='off';if(p.c.extra)p.c.extra=false
   }else if(p.blocks[i+1]?.kind==='t')p.blocks.splice(i,2);
   else if(p.blocks[i-1]?.kind==='t'&&editingAllowed(i-1))p.blocks.splice(i-1,2);
   else p.blocks.splice(i,1);
   redraw();break
  }
  case 'v-swap':if(canSwap(i,j)){[p.blocks[i],p.blocks[i+2*j]]=[p.blocks[i+2*j],b];redraw();jumpTo(i+2*j)}break;
  case 'v-refresh':regenerate(i);break;
  case 'v-regen':regenerate();break;
  case 'v-accept':p.acceptedMins=coreTime(p);redraw();break;
  case 'v-balance':balance();break;
 }
}
function vSubmit(f,fd){
 const p=plan(),i=+f.dataset.i,b=p.blocks[i],mins=+fd.get('blockMin');
 if(f.id==='finisher'){
  const fin=finFromForm(p,fd);if(p.blocks.at(-1)?.kind==='f')p.blocks.pop();
  p.blocks.push(fin);redraw();if(!timer)jumpTo(p.blocks.length-1);return
 }
 if(f.id==='edit'){
  const m=b.moves[+f.dataset.j],kg=+fd.get('kg');
  if(kg&&!validKg(kg))throw Error('Choisis une charge disponible.');
  if(fd.has('n'))m.n=+fd.get('n');
  m.kg=kg||null;m.why='';m.tempo=fd.get('tempo')||'';m.memo=fd.get('memo');
  if(b.focus==='complex')b.moves.forEach(x=>x.kg=m.kg);
  redraw()
 }
 if(f.id==='blockEdit'){
  if(timer?.i===i&&mins*60<=elapsed())throw Error('La durée doit dépasser le temps déjà écoulé.');
  validateCount(b,b.moves.length,mins,fd.has('rounds')?+fd.get('rounds'):b.rounds);
  b.mins=mins;
  if(intervalLength(b))b.rounds=mins*60/intervalLength(b);
 else if(b.method==='EMOM force')b.rounds=Math.ceil(mins/b.moves.length);
  if(fd.has('rounds'))b.rounds=+fd.get('rounds');
  if(fd.has('rest'))b.rest=+fd.get('rest');
  b.memo=fd.get('memo');
  if(b.kind==='r')p.c.runMin=mins;
  redraw('Durée totale · '+total(p)+' min.')
 }
 if(f.id==='newBlock'){
  const kind=fd.get('kind');
  appendBlock(buildBlock(p,kind,mins,-1,{mode:'mix',method:'Auto',focus:fd.get('focus'),format:fd.get('format')}))
 }
}
function syncFields(t){
 if(t.name==='mode'||t.name==='focus'||t.name==='intent')syncSetup();
 if(t.name==='finType'){
  const w=t.closest('.finFields');w.querySelector('.finZone').hidden=t.value!=='muscle';
  w.querySelector('.finDuration').hidden=!t.value;
  w.querySelector('[name=finMins]').required=!!t.value
 }
 if(t.name==='kind'){$('#newFocus').hidden=t.value!=='s';$('#newFormat').hidden=t.value!=='m'}
 if(t.name==='finMins')t.form.querySelectorAll('.presets button').forEach(el=>el.classList.toggle('active',el.dataset.act==='v-min:'+t.value))
}
