// Le fichier autonome et le site installé ont des stockages distincts.
const TRIAL_BUILD=typeof location!=='undefined'&&location.protocol==='file:';
const KEY=TRIAL_BUILD?'s2f.app.v5.preview':'s2f.app.v5';
const V4_KEY='s2f.app.v4',PREVIOUS_KEY='s2f.app.v2',V1_KEY='s2f.app.v1';
const lastRead=new WeakMap();
function parseState(raw){
 const value=JSON.parse(raw);
 if(!value||!['history','saved','gear','except','liked','rare'].every(k=>Array.isArray(value[k]))||
    !value.config||typeof value.name!=='string'||value.history.some(h=>!Number.isSafeInteger(h.id)||!Array.isArray(h.groups)))throw Error('Données locales illisibles.');
 return {...init(),...value,config:{...defaults(),...value.config}}
}
function upgradeV1(old){
 // Les plans déjà réalisés et les favoris gardent leurs mouvements et charges d’origine.
 if(old.active){
  const p=old.plan,d=old.active.draft;
  if(!p?.blocks?.length||!d)throw Error('Séance en cours incomplète.');
  p.c={...defaults(),...p.c};
  p.blocks.forEach(identify);
  d.perBlock={};d.sets??={};d.log??=[];d.used??=[];
  for(const b of p.blocks.filter(resistance)){
   const rows=b.moves.filter(m=>d.sets[m.id]).map(m=>[m.id,d.sets[m.id]]);
   d.perBlock[b.uid]=Object.fromEntries(rows)
  }
  if(!old.active.review){
   old.active.stored=old.active.stored??old.active.spent??0;
   old.active.since=0
  }
 }else{
  // Ne pas régénérer les séances enregistrées.
  old.plan=null
 }
 return old
}

// L’ancien onglet peut avoir validé une séance après la mise à jour.
// Les IDs traités évitent de rétablir les suppressions volontaires.
function appendHistory(value,previous){
 const seen=new Set(value.legacyIds||[]);
 const known=new Set(value.history.map(h=>h.id));
 let count=0,changed=false;
 for(const h of previous.history){
  if(seen.has(h.id))continue;
  seen.add(h.id);changed=true;
  if(known.has(h.id))continue;
  value.history.push(h);known.add(h.id);count++
 }
 if(count)value.history.sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
 if(changed)value.legacyIds=Array.from(seen);
 return {count,changed}
}
function earlierState(storage){
 const raw=storage.getItem(V4_KEY);
 const value=raw===null?null:parseState(raw);
 const v2=storage.getItem(PREVIOUS_KEY),v1=storage.getItem(V1_KEY);
 if(v2===null&&v1===null)return {value:value||init(),count:0,legacy:false};
 const legacy={legacy:true,source:v2===null?'V1':'V2',key:v2===null?V1_KEY:PREVIOUS_KEY};
 let prior;
 try{
  prior=parseState(v2??v1);
  if(v2!==null&&v1!==null){
   // La V2 connaît déjà les séances de V1 supprimées volontairement.
   try{appendHistory(prior,parseState(v1))}catch{/* La copie V2 suffit. */}
  }
 }catch(err){
  if(value)return {...legacy,value,count:0,unreadable:true};
  throw err
 }
 if(value)return {...legacy,value,...appendHistory(value,prior)};
 if(v2===null)upgradeV1(prior);
 if(prior.active){
  const d=prior.active.draft,p=prior.plan;
  if(!p?.blocks?.length||!d)throw Error('Séance en cours incomplète.');
  p.c={...defaults(),...p.c};
  d.splits??={};d.feedback??={};d.perBlock??={};d.sets??={};d.used??=[];d.log??=[];
 }else{
  // Les favoris et les résultats gardent leur prescription originale.
  prior.plan=null
 }
 prior.legacyIds=prior.history.map(h=>h.id);
 return {...legacy,value:prior,count:prior.history.length,first:true,changed:true}
}

function readLocalState(storage){
 const raw=storage.getItem(KEY);
 const value=raw===null?null:parseState(raw);
 lastRead.set(storage,raw);
 if(TRIAL_BUILD)return {value:value||init(),count:0,legacy:false};
 const hasV4=storage.getItem(V4_KEY)!==null;
 if(!hasV4&&storage.getItem(PREVIOUS_KEY)===null&&storage.getItem(V1_KEY)===null)
  return {value:value||init(),count:0,legacy:false};
 let old;
 try{old=earlierState(storage)}catch(err){
  if(value)return {value,count:0,unreadable:true,legacy:true};
  throw err
 }
 const meta={legacy:true,source:hasV4?'V4.1':old.source,key:hasV4?V4_KEY:old.key};
 // Une séance terminée depuis un ancien onglet n’est lue qu’une seule fois.
 if(value)return {...meta,value,...appendHistory(value,old.value)};
 const next=old.value;
 if(next.active&&(!next.active.draft||!next.plan?.blocks?.length))throw Error('Séance en cours incomplète.');
 next.legacyIds=next.history.map(h=>h.id);
 delete next.previewHidden;
 return {...meta,value:next,count:next.history.length,first:true,changed:true}
}
function saveLocalState(storage,value){
 const serialized=JSON.stringify(value);
 const current=storage.getItem(KEY);
 if(lastRead.has(storage)&&lastRead.get(storage)!==current&&current!==serialized){
  const error=new Error('Un autre onglet a modifié les données. Préserve ton travail avant de recharger la page.');
  error.conflict=true;throw error
 }
 storage.setItem(KEY,serialized);
 if(storage.getItem(KEY)!==serialized)throw Error('Écriture locale non confirmée.');
 lastRead.set(storage,serialized)
}

// Vérifier les éléments nécessaires à l’affichage et au calcul avant confirmation.
function checkBackup(a){
 const check=ok=>{if(!ok)throw Error('Sauvegarde incomplète.')};
 const exercise=id=>Number.isSafeInteger(id)&&!!E(id);
 const dateOk=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const int=n=>Number.isSafeInteger(n)&&n>=0;
 const setData=sets=>{
  if(sets==null)return;
  for(const [key,s] of Object.entries(sets)){
   check(exercise(+key)&&Array.isArray(s.rows));
   check(s.rows.every(r=>int(r.reps)&&r.reps>0&&(r.kg==null||Number.isFinite(r.kg))&&(r.slot==null||int(r.slot)&&r.slot<5000)))
  }
 };
 const config=c=>{
  check(c&&int(c.mins)&&c.mins>0&&typeof c.mode==='string'&&Object.hasOwn(modes,c.mode));
  check((c.off??[]).every(k=>Object.hasOwn(gear,k))&&(c.sore??[]).every(k=>Object.hasOwn(groups,k)));
  check(c.target==null||Object.hasOwn(targets,c.target))
 };
 const validPlan=p=>{
  check(p&&typeof p.title==='string'&&Array.isArray(p.blocks)&&p.blocks.length&&(p.blocks.some(coreBlock)||(['cardio','mobility'].includes(p.routine)&&['home','run','bike'].includes(p.place)&&p.blocks.some(b=>b.guided))));config(p.c);
  for(const b of p.blocks){
   check(['s','a','m','x','t','f','r'].includes(b.kind)&&int(b.mins)&&b.mins>0&&typeof b.title==='string'&&!/[<>"'&]/.test(b.title));
   check(Array.isArray(b.moves)&&(!coreBlock(b)||b.moves.length>0)&&b.moves.every(m=>exercise(m.id)&&int(m.n)&&m.n>0&&(m.kg==null||Number.isFinite(m.kg))));
   if(b.guided)check(b.kind==='x'&&typeof b.stim==='string'&&typeof b.note==='string'&&int(b.on)&&b.on>0&&b.on<60);
   if(resistance(b))check(int(b.rounds)&&b.rounds>0&&b.rounds<5000)
  }
 };
 check(typeof a.name==='string'&&a.name.trim()&&Array.isArray(a.saved));
 config(a.config);a.saved.forEach(validPlan);
 if(a.cardioPlace!=null)check(['home','run','bike'].includes(a.cardioPlace));
 for(const k of ['mobilityMins','cardioMins'])if(a[k]!=null)check(int(a[k])&&a[k]>=10&&a[k]<=120);
 if(a.scheduleSet!=null)check(typeof a.scheduleSet==='boolean');
 check(new Set(a.history.map(h=>h.id)).size===a.history.length);
 for(const h of a.history){
  check(typeof h.title==='string'&&dateOk(h.date)&&h.used.every(exercise)&&Number.isFinite(h.min)&&h.min>=0);
  if(!h.box){
   validPlan(h.plan);
   for(const [uid,marks] of Object.entries(h.splits||{})){
    const b=h.plan.blocks.find(b=>b.uid===uid);
    if(!b||!Object.keys(marks||{}).length)continue;
    const span=intervalLength(b);
    check(span>0&&Object.entries(marks).every(([i,v])=>int(+i)&&+i<Math.ceil(b.mins*60/span)&&int(v)&&v<span))
   }
   for(const snapshots of Object.values(h.splitSnapshots||{})){
    check(snapshots&&Object.values(snapshots).every(moves=>Array.isArray(moves)&&moves.every(m=>exercise(m.id)&&int(m.n)&&m.n>0)))
   }
   for(const [i,row] of Object.entries(h.feedback||{})){
    check(int(+i)&&row&&typeof row==='object');
    if(row.rest!=null){
     const b=h.plan.blocks[+i];
     check(b&&int(row.rest)&&row.rest<intervalLength(b))
    }
   }
   if(h.log!=null)check(Array.isArray(h.log)&&h.log.every(x=>int(x.i)&&x.i<h.plan.blocks.length&&Number.isFinite(x.seconds)&&x.seconds>=0));
   if(h.changes!=null)check(Array.isArray(h.changes)&&h.changes.every(x=>x&&Number.isFinite(x.seconds)&&Array.isArray(x.from)&&Array.isArray(x.to)));
   setData(h.sets);Object.values(h.perBlock||{}).forEach(setData);
   for(const [i,score] of Object.entries(h.wodScores||{})){
    if(score?.outcome!=null){
     const b=h.plan.blocks[+i],t=h.log?.find(x=>x.i===+i)?.seconds;
     check(againstClock(b)&&['finished','skip','unknown','cap'].includes(score.outcome)&&int(t)&&t>0&&t<=b.mins*60&&score.remaining===b.mins*60-t&&(!['unknown','cap'].includes(score.outcome)||t===b.mins*60))
    }
    check(int(+i)&&h.plan.blocks[+i]?.kind==='m'&&score&&(score.rounds==null||int(score.rounds))&&int(score.reps))
   }
   h.sets??={}
  }
 }
 if(a.cycleStart!=null)check(dateOk(a.cycleStart));
 a.history.sort((x,y)=>y.date.localeCompare(x.date)||y.id-x.id)
}
