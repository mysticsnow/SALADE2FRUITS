// Les versions publiées avant la V4 restent en lecture seule.
const KEY='s2f.app.v4', PREVIOUS_KEY='s2f.app.v2', V1_KEY='s2f.app.v1';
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
function readLocalState(storage){
 const raw=storage.getItem(KEY);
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
function saveLocalState(storage,value){
 const serialized=JSON.stringify(value);
 storage.setItem(KEY,serialized);
 if(storage.getItem(KEY)!==serialized)throw Error('Écriture locale non confirmée.')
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
  check(p&&typeof p.title==='string'&&Array.isArray(p.blocks)&&p.blocks.length&&p.blocks.some(coreBlock));config(p.c);
  for(const b of p.blocks){
   check(['s','a','m','x','t','f','r'].includes(b.kind)&&int(b.mins)&&b.mins>0&&typeof b.title==='string'&&!/[<>"'&]/.test(b.title));
   check(Array.isArray(b.moves)&&(!coreBlock(b)||b.moves.length>0)&&b.moves.every(m=>exercise(m.id)&&int(m.n)&&m.n>0&&(m.kg==null||Number.isFinite(m.kg))));
   if(resistance(b))check(int(b.rounds)&&b.rounds>0&&b.rounds<5000)
  }
 };
 check(typeof a.name==='string'&&a.name.trim()&&Array.isArray(a.saved));
 config(a.config);a.saved.forEach(validPlan);
 for(const h of a.history){
  check(typeof h.title==='string'&&dateOk(h.date)&&h.used.every(exercise)&&Number.isFinite(h.min)&&h.min>=0);
  if(!h.box){
   validPlan(h.plan);
   if(h.log!=null)check(Array.isArray(h.log)&&h.log.every(x=>int(x.i)&&x.i<h.plan.blocks.length&&Number.isFinite(x.seconds)&&x.seconds>=0));
   if(h.changes!=null)check(Array.isArray(h.changes)&&h.changes.every(x=>x&&Number.isFinite(x.seconds)&&Array.isArray(x.from)&&Array.isArray(x.to)));
   setData(h.sets);Object.values(h.perBlock||{}).forEach(setData);
   h.sets??={}
  }
 }
 if(a.cycleStart!=null)check(dateOk(a.cycleStart));
 a.history.sort((x,y)=>y.date.localeCompare(x.date)||y.id-x.id)
}
