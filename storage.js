
// Les clés V1 et V2 restent distinctes. Seule la clé V2 est écrite.
const KEY='s2f.app.v2', PREVIOUS_KEY='s2f.app.v1';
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
  // Seule la suggestion du jour est renouvelée avec la structure V2.
  old.plan=null
 }
 return old
}
function readLocalState(storage){
 const current=storage.getItem(KEY);
 const prior=storage.getItem(PREVIOUS_KEY);
 const value=current===null?null:parseState(current);
 if(prior===null)return {value:value||init(),count:0,legacy:false};
 let old;
 try{old=parseState(prior)}catch(err){
  if(value)return {value,legacy:true,count:0,unreadable:true};
  throw err
 }
 if(!value){
  const next=upgradeV1(old);
  next.legacyIds=next.history.map(h=>h.id);
  return {value:next,count:next.history.length,legacy:true,first:true,changed:true}
 }
 // Un onglet V1 peut avoir terminé une séance après le passage en V2.
 // Mémoriser les identifiants déjà traités évite de rétablir les suppressions volontaires.
 const seen=new Set(value.legacyIds||[]);
 const known=new Set(value.history.map(h=>h.id));
 let count=0,changed=false;
 for(const h of old.history){
  if(seen.has(h.id))continue;
  seen.add(h.id);changed=true;
  if(known.has(h.id))continue;
  value.history.push(h);known.add(h.id);count++
 }
 if(count)value.history.sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
 if(changed)value.legacyIds=Array.from(seen);
 return {value,legacy:true,changed,count}
}
function saveLocalState(storage,value){
 const serialized=JSON.stringify(value);
 storage.setItem(KEY,serialized);
 if(storage.getItem(KEY)!==serialized)throw Error('Écriture locale non confirmée.')
}
