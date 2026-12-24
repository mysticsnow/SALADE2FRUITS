
const screens={home,tests,setup,plan:renderPlan,finish:renderFinish,profile,activity,program,muscles,library,box};
function render(){screens[screen]()}
function go(k,s={},replace=false){
 if(masked)return;
 closeModal();
 if(db.active&&['plan','setup'].includes(k)){toast('Reprends ou termine ta séance en cours.');k='home'}
 if(k==='finish'&&!db.active?.review)k='home';
 if(k==='plan'&&!db.plan)k='home';
 if(k==='finish')draft=db.active.draft;
 screen=k;state=s;window.scrollTo(0,0);
 try{history[replace?'replaceState':'pushState']({k,s,page:true},'')}catch{}
 render()
}
window.onpopstate=e=>{
 if(masked)return;
 if(timer){pauseTime();stopTime()}
 const v=e.state||{};go(screens[v.k]?v.k:'home',v.s||{},true)
};
function warn(t){
 if(modal.open){
  let err=modal.querySelector('.wrong');
  if(!err){err=document.createElement('p');err.className='wrong';modal.querySelector('.inside').append(err)}
  err.textContent=t;err.scrollIntoView({block:'nearest'})
 }else toast(t)
}
function handle(a){
 if(masked)return;
 let [key,v,j,k]=a.split(':'),i=+v,p=plan(),b=p?.blocks[i];
 if(key.startsWith('five-'))return fiveAction(key,v);
 if(key.startsWith('plan-'))return coachAction(key,i,+j,k);
 if(key.startsWith('v-'))return vAction(key,i,+j,+k);
 switch(key){
  case 'week-open':return openWeekly(v);
  case 'go':return go(v);
  case 'race-stop':return freezeRace();
  case 'race-confirm':
   if(timer&&!timer.waiting&&!timer.since&&!countdown&&i===timer.i&&againstClock(nowBlock())&&elapsed()>=1){closeModal();advance(false,true)}
   break;
  case 'markInterval':markInterval();break;
  case 'template':if(!db.active){db.plan=referencePlan();save();go('plan')}break;
  case 'feedback':editResponses(i);break;
  case 'recalibrate':{
   if(db.active)throw Error('Termine d’abord la séance en cours.');
   db.plan=calibratedRepeat(db.history.find(h=>h.id===i).plan);save();go('plan');break
  }
  case 'back':if(history.state?.page&&history.length>1&&screen!=='finish')history.back();else go('home',{},true);break;
  case 'close':closeModal();break;
  case 'more':case 'less':{const f=$('#setup');f.elements.slide.value=f.elements.mins.value=cap(+f.elements.mins.value+(key==='more'?5:-5),10,120);break}
  case 'favorite':{
   const n=db.saved.findIndex(x=>signature(x)===signature(p));if(n<0)db.saved.push(clone(p));else db.saved.splice(n,1);
   save();render();toast(n<0?'Séance ajoutée aux favoris':'Séance retirée des favoris');break}
  case 'favorites':favorites();break;
  case 'saved':reuse(db.saved[i]);break;
  case 'unsave':db.saved.splice(i,1);save();favorites();if(screen==='home')render();break;
  case 'replay':reuse(db.history.find(h=>h.id===i).plan);break;
  case 'start':if(!db.active)begin();else go('home');break;
  case 'warm':case 'cool':begin({kind:'x',title:key==='warm'?'Échauffement':'Retour au calme',moves:[],mins:key==='warm'?5:3,note:key==='warm'?'Marche active et mobilité, puis répétition des premiers mouvements à vide.':'Marche douce et respiration régulière.'});break;
  case 'resume':if(db.active.review)go('finish');else begin(null,true);break;
  case 'pause':if(countdown){countdown=0;timer.since=Date.now()}else if(timer.since)pauseTime();else{audioReady();timer.since=Date.now();wake()}tick(true);break;
  case 'sound':if(plan().c.quiet)return toast('Mode silencieux activé pour cette séance.');db.sound=!db.sound;if(!db.sound)window.speechSynthesis?.cancel();save();audioReady();beep();drawTimer();break;
  case 'exit':if(timer.free){advance(false);break}
    if(countdown){countdown=0;tick(true)}
    pauseTime();show('Séance en pause',btn('continue','Reprendre','primary')+btn('partial','Passer au bilan','secondary gap')+btn('later','Reprendre plus tard','plain gap')+btn('abandon','Quitter sans enregistrer','plain rust'));break;
  case 'continue':closeModal();if(!timer.since)handle('pause');break;
  case 'later':persistTimer();stopTime();go('home',{},true);break;
  case 'partial':closeModal();endTraining(true);break;
  case 'abandon':show('Abandonner la séance ?',`<p>Les résultats de cette séance ne seront pas enregistrés.</p>${btn('discard','Abandonner','danger gap')}${btn('close','Annuler','plain gap')}`);break;
  case 'discard':stopTime();draft={};coaching=null;delete db.active;save();go('home',{},true);break;
  case 'rest':timer.restUntil=timer.restUntil>elapsed()?0:Math.floor(elapsed())+nowBlock().rest;tick(true);break;
  case 'next':if(!timer||timer.waiting)return;if(countdown){countdown=0;timer.since=Date.now()}advance(false);break;
  case 'round+':case 'round-':if(!timer||!countLaps(nowBlock()))return;draft.rounds=Math.max(0,draft.rounds+(key==='round+'?1:-1));persistTimer();tick(true);break;
  case 'wide':if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('Plein écran indisponible'));else toast('Plein écran indisponible sur cet appareil');break;
  case 'sets':setsUI(i,+j);break;
  case 'extraSet':{const block=p.blocks[i],rows=$('#setrows');rows.insertAdjacentHTML('beforeend',setRow(block,block.moves[+j],rows.children.length));break}
  case 'entry':sessionInfo(i);break;
  case 'remove':show('Supprimer cette séance ?',btn('yesRemove:'+i,'Supprimer','danger')+btn('close','Annuler','plain gap'));break;
  case 'yesRemove':db.history=db.history.filter(h=>h.id!==i);invalidate();closeModal();render();break;
  case 'box':go('box');break;
  case 'history':state={};render();break;
  case 'stats':state={stats:true};render();break;
  case 'progress':go('activity',{stats:true,id:i});break;
  case 'prev':case 'future':state.week=plus(key==='prev'?-7:7,state.week||monday());state.day=null;render();break;
  case 'day':state.day=state.day===v?null:v;render();break;
  case 'group':show(groups[v],recent(state.days||7).filter(h=>h.groups.includes(v)).map(entry).join('')||'<p>Aucune sollicitation enregistrée sur cette période.</p>');break;
  case 'settings':settings();break;
  case 'exercise':exercise(i);break;
  case 'prefer':
   for(const name of ['rare','liked','except'])db[name]=db[name].filter(x=>x!==i);
   if(j!=='standard')db[j].push(i);
   invalidate();closeModal();filterLib();break;
  case 'backup':backup();break;
  case 'backupLegacy':backup(true);break;
  case 'restore':{
   if(db.active)return toast('Reprends ou termine ta séance avant une restauration.');
   const input=$('#import');input.value='';input.click();break
  }
  case 'confirmImport':if(imported){
   if(db.active)throw Error('La séance en cours a été conservée. Termine-la avant de restaurer une sauvegarde.');
   imported.legacyIds=db.legacyIds||[];delete imported.reference;delete imported.startedPreview;
   if(readBlocked)throw Error('Le stockage est inaccessible. La restauration n’a pas été effectuée.');
   saveLocalState(localStorage,imported);
   db=imported;imported=null;migration.count=0;migration.first=false;localOK=true;go('home',{},true)
  }break
 }
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-act]')?.dataset.act;

 if(action)try{handle(action)}catch(err){console.error(err);warn(err.message)}
});
document.addEventListener('focusin',e=>{if(e.target.name==='kg')lastWeight=e.target});
document.addEventListener('input',e=>{
 const t=e.target,f=t.form;
 if(t.name==='finMins')syncFields(t);
 if(t.name==='slide')f.elements.mins.value=t.value;
 if(t.name==='mins')f.elements.slide.value=t.value;
 if(t.name==='rpe')$('#rpeValue').textContent=t.value+'/10';
 if(t.id==='findAlt')modal.querySelectorAll('.choice').forEach(n=>n.hidden=!norm(n.textContent).includes(norm(t.value)));
 if(t.id==='findLib')filterLib();
 if(t.name==='moves')updateBox(t);
 if(t.name==='groups')t.dataset.manual='1';
 if(f?.id==='finish'){const fd=new FormData(f);Object.assign(draft,{wodScores:readWodScores(fd,plan(),draft),feedback:extractFeedback(fd,plan()),notes:fd.get('notes'),partial:fd.get('status')==='part',rounds:roundScore(fd),reps:+fd.get('reps'),rpe:+fd.get('rpe')});updateRaceFields();save()}
});
document.addEventListener('change',e=>{
 const t=e.target;
 syncFields(t);
 if(t.name==='place'&&t.form?.id==='routine52')$('#jump52').hidden=t.value!=='home'&&!t.form.elements.noJump.checked;
 if(t.name==='run'){$('#runpanel').hidden=t.value==='off';if(t.value==='off'){t.form.elements.runMin.value=8;t.form.elements.meters.value=''}}
 if(t.id==='sound'){db.sound=t.checked;save()}
 if(t.id==='import')readFile(t.files[0]);
 if(t.form?.id==='fruit'&&t.name==='load'&&validKg(+t.value)){
  const el=modal.querySelector('#trialResults');if(el)el.innerHTML=trialList(fruitBlock(+t.form.dataset.i,+t.value))
 }
 if(['pref','mat','group'].includes(t.name))filterLib();
 if(t.name==='period'||t.name==='musclePeriod'){state.days=+t.value;render()}
 if(t.name==='exercise'){state.id=+t.value;render()}
 if(t.form?.id==='sets'&&t.name==='kg'&&t===t.form.querySelector('[name=kg]'))t.form.querySelectorAll('[name=kg]').forEach(x=>{if(!x.value)x.value=t.value})
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,fd=new FormData(f);
 try{
  if(masked&&f.id!=='unlock')return;
  switch(f.id){
   case 'unlock':case 'privacy':authSubmit(f,fd);break;
   case 'routine52':chooseRoutine(f,fd);break;
   case 'readiness':applyReady(fd);break;
   case 'timerPrefs':db.delay=+fd.get('delay');db.voice=fd.has('voice');db.sound=fd.has('sound')||db.voice;save();closeModal();render();break;
   case 'fruit':prepareTest(+f.dataset.i,+fd.get('load'));break;
   case 'pinTest':{
    const h=db.history.find(h=>h.id===+f.dataset.id),name=fd.get('label').trim();
    if(!name)throw Error('Indique un nom pour ce WOD.');
    h.testName=name;save();customView(h.id);break
   }
   case 'cycleDate':planDate(fd);break;
   case 'coachEdit':acceptOffer(fd);break;
   case 'setup':readConfig(fd);break;
   case 'box':storeBox(fd);break;
   case 'sets':storeSets(f,fd);break;
   case 'finish':finishHome(fd);break;
   case 'oldFeedback':{
    const h=db.history.find(x=>x.id===+f.dataset.id);
    h.feedback=extractFeedback(fd,h.plan);save();sessionInfo(h.id);break
   }
   case 'profile':{
    if(!fd.get('name').trim())throw Error('Indique un prénom.');
    db.name=fd.get('name').trim();db.goal=+fd.get('goal');db.scheduleSet=true;db.gear=fd.getAll('gear');invalidate();closeModal();render();break}
   case 'edit':case 'blockEdit':case 'finisher':case 'newBlock':vSubmit(f,fd);break;
  }
 }catch(err){const el=f.querySelector('.wrong');if(el){el.textContent=err.message;el.scrollIntoView({block:'nearest'})}else warn(err.message)}
});
window.addEventListener('pagehide',persistTimer);
document.addEventListener('visibilitychange',()=>{if(timer&&!timer.waiting){if(document.hidden)persistTimer();else{wake();tick(true)}}});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
try{history.replaceState({k:'home'},'')}catch{}
if(needsPin())lockScreen();else home()

