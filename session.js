
function readinessCard(){
 const r=db.readiness?.date===day()?db.readiness:null;
 return btn('five-ready',`${I('config',23)}<span class="grow"><b>${r?'Bilan du jour':'Comment te sens-tu ?'}</b><small>${r?esc(r.summary):'Sommeil, énergie et zones à ménager'}</small></span>${I('right',18)}`,'v5ready')
}
function readinessDialog(){
 const c=plan()?.c||db.config,r=db.readiness?.date===day()?db.readiness:{};
 show('Forme du jour',`<form id="readiness" class="stack">
 <div><b>Sommeil</b>${seg('sleep',['Mauvais','Moyen','Bon'],r.sleep??1)}</div>
 <div><b>Énergie</b>${seg('energy',['Basse','Normale','Haute'],r.energy??c.energy)}</div>
 <div><b>Motivation</b>${seg('drive',['Basse','Moyenne','Haute'],r.drive??1)}</div>
 ${sel('comfort',{ok:'Aucune gêne',sore:'Courbatures',pain:'Zone douloureuse'},r.comfort||(c.sore.length?'sore':'ok'),'Ressenti musculaire')}
 <div><b>Zones à ménager</b>${checks('sore',groups,r.sore||c.sore)}</div>
 ${sw('boxSoon','Box demain',c.boxSoon,'Cible limitée à 7/10, volume réduit.')}
 ${sw('fresh','Varier les mouvements',r.fresh??true,'Évite les exercices d’hier quand une alternative est disponible.')}
 <small>Recrée la séance du jour. Le temps et le format choisis sont conservés si compatibles. Les modifications manuelles sont remplacées.</small>
 ${submit('Adapter ma séance')}</form>`)
}
function applyReady(fd){
 if(db.active)throw Error('Une séance est déjà en cours.');
 const r={date:day(),sleep:+fd.get('sleep'),energy:+fd.get('energy'),drive:+fd.get('drive'),comfort:fd.get('comfort'),sore:fd.getAll('sore'),boxSoon:fd.has('boxSoon'),fresh:fd.has('fresh')};
 if(r.comfort!=='ok'&&!r.sore.length)throw Error('Indique les zones à éviter pour ce bilan.');
 const c={...defaults(),...(plan()?.c||db.config),energy:r.energy,sore:r.sore,boxSoon:r.boxSoon,fresh:r.fresh};
 if(plan()?.acceptedMins)c.mins=cap(plan().acceptedMins,10,120);
 c.gentle=r.sleep===0||r.drive===0||r.comfort==='pain';
 if(r.comfort==='pain'){c.technical=false;c.noJump=true;c.run='off';c.extra=false}
 if(c.gentle||!c.energy){c.focus='basic';c.technical=false}
 if(c.run!=='off'&&!canRun(c)){c.run='off';c.extra=false}
 const p=specialPlan(plan())?makeRoutine(plan().routine,plan().place,c):propose(c),fin=plan()?.blocks.find(b=>b.kind==='f');
 if(fin&&fin.moves.every(m=>eligible(E(m.id),c))&&(fin.type!=='run'||canRun(c)&&r.comfort!=='pain'))p.blocks.push(clone(fin));
 r.summary=[specialPlan(p)?p.title:p.c.light?'Volume réduit':'Volume habituel','cible '+p.c.rpeGoal+'/10',r.sore.length?r.sore.length+' zone(s) écartée(s)':''].filter(Boolean).join(' · ');
 p.reason+=' '+r.summary+'.';
 db.readiness=r;db.plan=p;save();go('plan')
}
function prepList(p){
 const gearItems=new Set(),loadsNeeded=new Set();
 if(p.place==='run')gearItems.add('Chaussures de course');
 if(p.place==='bike')gearItems.add('Vélo d’appartement');
 for(const b of p.blocks){
  for(const m of b.moves){
   const e=E(m.id);
   for(const k of e.eq){
    if(k.toUpperCase()==='D')loadsNeeded.add((k==='D'?'Paire':'Haltère')+(m.kg?' · '+kg(m.kg):' · charge à choisir'));
    else gearItems.add(({X:'Box de 24 pouces',K:'Kettlebell de 20 kg'})[k]||gear[k])
   }
  }
  if(b.type==='run'||b.kind==='r')gearItems.add('Chaussures de course')
 }
 const all=[...loadsNeeded,...gearItems];
 return `<details class="v5prep"><summary>Matériel à préparer <small>${all.length||'Poids du corps'}</small></summary>${all.length?checks('readyGear',Object.fromEntries(all.map((v,i)=>[i,esc(v)]))):'<p>Aucun matériel nécessaire.</p>'}
 ${linkRow('five-timer','Réglages du chrono',(db.delay||3)+' s avant le départ'+(db.voice?' · Annonces activées':''),'clock')}</details>`
}
function timerPrefs(){
 const supported='speechSynthesis' in window;
 show('Mon chrono',`<form class="stack" id="timerPrefs">
 ${sel('delay',{3:'3 secondes',5:'5 secondes',10:'10 secondes',15:'15 secondes'},db.delay||3,'Décompte avant le départ')}
 ${sw('sound','Signaux sonores',db.sound)}
 ${supported?sw('voice','Annonces vocales',db.voice,'Départ, mouvements et changements de bloc. Une voix locale est nécessaire.')+btn('five-speak','Écouter un exemple','outline'):'<small>Synthèse vocale indisponible sur cet appareil.</small>'}
 <small>Le mode silencieux de la séance coupe les bips et la voix.</small>${submit('Enregistrer')}</form>`)
}
function speakCue(text,preview=false){
 if(!preview&&(!db.voice||plan()?.c.quiet||!db.sound))return;
 try{
  const synth=window.speechSynthesis,local=synth.getVoices().filter(v=>v.localService);
  const voice=local.find(v=>v.lang.startsWith('fr'))||local[0];
  if(!voice)throw Error();
  const speech=new SpeechSynthesisUtterance(text);speech.lang='fr-FR';speech.voice=voice;
  synth.cancel();synth.speak(speech)
 }catch{if(preview)warn('Aucune voix locale détectée. Vérifie les voix installées sur ton appareil.')}
}
function cueLabel(b,p){
 if(!b)return 'Fin de séance';
 const m=b.moves[p.idx];
 return (!p.all&&m&&!p.pause)?E(m.id).name:p.pause?'Récupération':b.kind==='t'?'Transition':blockName(b)
}
function updateCue(b,t,p){
 const dest=$('#nextUp');if(!dest||timer.free)return;
 let next='',offset=t+p.sec;
 if(offset>=b.mins*60){
  const n=plan().blocks.slice(timer.i+1).find(x=>x.kind!=='t');
  next=n?(n.kind==='f'?'Choix du finisher':cueLabel(n,phase(n,0))):'Bilan ou finisher'
 }else if(p.sec>0){
  const phaseNext=phase(b,offset,draft.rounds);
  next=cueLabel(b,phaseNext);
  if(p.all&&intervalLength(b))next='Tour '+(1+Math.floor(offset/intervalLength(b)))+' · '+b.title
 }
 dest.textContent=next?'Ensuite · '+next:'';
 const key=timer.i+'/'+offset;
 if(timer.since&&timer.voiceCue!==key){
  timer.voiceCue=key;
  speakCue(t===0?cueLabel(b,p):p.all&&intervalLength(b)?'Nouveau tour':cueLabel(b,p))
 }
}
function nudgeKg(n){
 const input=modal.querySelector('#sets input[name=kg]:focus')||lastWeight?.isConnected&&lastWeight||modal.querySelector('input[name=kg]');
 if(!input)return;
 const steps=[1,2,3,4,5,6,7,8,9,10,...loads],current=+input.value;
 const next=n===1?steps.find(v=>v>current):steps.findLast(v=>v<current);
 if(next){input.value=next;input.dispatchEvent(new Event('change',{bubbles:true}))}
 input.focus({preventScroll:true})
}
let lastWeight;
function copySet(){
 const rows=[...modal.querySelectorAll('#setrows .logrow')];
 const from=rows.findLastIndex(r=>r.querySelector('[name=done]').checked);
 if(from<0)throw Error('Coche au moins une série terminée.');
 const src=rows[from];
 if(from===rows.length-1)modal.querySelector('[data-act^="extraSet:"]').click();
 const dest=modal.querySelectorAll('#setrows .logrow')[from+1];
 for(const input of src.querySelectorAll('input[type=number]'))dest.querySelector('[name='+input.name+']').value=input.value;
 dest.querySelector('[name=done]').checked=false;
 dest.scrollIntoView({block:'nearest'});
 toast('Série copiée. Coche-la une fois réalisée.')
}
function fiveAction(key,v){
 const i=+v;
 if(key==='five-demo'){state.demo=!state.demo;return render()}
 if(key==='five-example')return showSample(i);
 if(key==='five-dismiss'){if(TRIAL_BUILD){db.previewHidden=true;save()}else if(migration){migration.first=false;migration.count=0}return home()}
 if(key==='five-progress')return go('activity',{stats:true});
 if(key==='five-day')return go('activity',{week:monday(v),day:v});
 if(key==='five-ready')return readinessDialog();
 if(key==='five-timer')return timerPrefs();
 if(key==='five-speak')return speakCue('Prochain bloc, force. Prépare tes haltères.',true);
 if(key==='five-wod'||key==='five-lift'){state.wod=key==='five-wod';return render()}
 if(key==='five-trial')return previewTest(i);
 if(key==='five-custom')return customView(i);
 if(key==='five-pin')return pinForm(i);
 if(key==='five-unpin'){delete db.history.find(h=>h.id===i).testName;save();return sessionInfo(i)}
 if(key==='five-kg')return nudgeKg(i);
 if(key==='five-copy')return copySet();
 if(key==='five-export')return privacyForm('export');
 if(key==='five-lock')return privacyForm('lock');
 if(key==='five-hide')return lockScreen()
}

