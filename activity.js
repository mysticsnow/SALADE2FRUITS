
const effort=r=>`<label><span class="line">Difficulté ressentie <output id="rpeValue">${r}/10</output></span><input name="rpe" type="range" min="1" max="10" value="${r}"></label>`;
function invalidate(){if(!db.active)db.plan=null;save()}
function record(h){
 db.history.unshift(h);db.history.sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);invalidate();go('activity',{week:monday(h.date)},true);toast(localOK?'Séance enregistrée':'Enregistrement local impossible. Exporte tes données avant de quitter.')
}
function entry(h){
 return btn('entry:'+h.id,`<span class="tile ${h.box?'orange':''}">${I(h.box?'box':'home')}</span><span class="grow"><b>${esc(h.title)}</b><small>${formatDate(h.date)} · ${h.box?'Box':'Maison'} · ${duration(h.min)}${h.partial?' · Partielle':''}</small></span>${I('right',17)}`,'row')
}
function box(){
 shell(`<form id="box" class="stack"><div class="grid">${inp('date','Date',day(),`max="${day()}" required`,'date')}${inp('min','Durée (min)',60,'min="1" max="600" required')}</div>
 ${inp('title','Nom de la séance','WOD en box','required maxlength="60"','text')}
 <label>Mouvements réalisés<textarea name="moves" rows="3" placeholder="Front squat, thruster, pull-up…"></textarea></label>
 <div><b>Zones sollicitées</b><small class="gap">Vérifie les suggestions et complète si besoin.</small><div class="gap">${checks('groups',groups)}</div></div>${effort(7)}<label>Notes<textarea name="notes" maxlength="1600" placeholder="Score, charges ou WOD complet"></textarea></label>
 <small>La séance influence les prochaines recommandations à domicile sans compter dans ton objectif maison.</small>${submit('Enregistrer la séance')}</form>`,'Séance en box')
}
const boxPattern={ch:/push.?up|pompe|bench|burpee|développé couché/,ba:/row|pull.?up|traction|muscle.?up|rameur|deadlift|tirage|toes.to.bar/,sh:/thruster|press|snatch|jerk|hspu|wall|handstand|épaul|muscle.?up/,bi:/pull.?up|curl|traction|row/,tr:/press|dip|pompe|push.?up|thruster/,qu:/squat|lunge|thruster|wall.ball|fente|bike|jump|clean|snatch|course|run|vélo/,ha:/deadlift|swing|clean|snatch|soulevé/,gl:/squat|lunge|deadlift|swing|jump|thruster|clean|snatch|fente/,ca:/run|course|under|jump|corde/,co:/gainage|plank|sit.?up|abdo|toes|t2b|hollow/,en:/cardio|course|run|bike|vélo|rameur|row|burpee|under|corde/};
function updateBox(el){
 for(const [g,re] of Object.entries(boxPattern)){
 const input=$('#box [value="'+g+'"]');
 if(!input.dataset.manual)input.checked=re.test(el.value.toLowerCase())
 }
}
function storeBox(fd){
 let moves=fd.get('moves').trim(),selected=fd.getAll('groups');
 if(!selected.length)throw Error('Indique au moins une zone sollicitée.');
 record({id:Date.now(),date:fd.get('date'),min:+fd.get('min'),title:fd.get('title').trim()||'Séance en box',box:true,groups:selected,moves,used:[],rpe:+fd.get('rpe'),notes:fd.get('notes')})
}
function sessionInfo(id){
 const h=db.history.find(h=>h.id===id);
 show(h.title,`<p>${formatDate(h.date)} · ${duration(h.min)} · Difficulté ${h.rpe}/10</p>
 <small>${h.groups.map(g=>groups[g]).join(' · ')}</small>${h.box?`<p>${esc(h.moves)}</p>`:h.plan.blocks.map((b,i)=>`<h3>${esc(blockName(b))} · ${b.mins} min</h3>${h.log&&!attended(h,b,i)?'<small>Non réalisé</small>':h.log?`<small>Réalisé · ${mm(h.log.find(x=>x.i===i)?.seconds||0)}</small>`:''}${feedbackSummary(h.feedback?.[i])}${changeSummary(h,b)}${b.moves.map(m=>`<p>${labelFor(b,m)} ${E(m.id).name}${setText(h.perBlock?h.perBlock[b.uid]?.[m.id]:h.sets[m.id])}</p>`).join('')}`).join('')}
 ${h.wodTime!=null?`<p class="panel">WOD · ${mm(h.wodTime)}${h.rounds!=null?' · '+h.rounds+(h.rounds===1?' tour':' tours'):''}${h.reps?' + '+h.reps+' reps':''}</p>`:''}
 <p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(h.notes)}</p>${!h.box?btn('recalibrate:'+id,'Adapter cette séance','primary gap')+btn('feedback:'+id,'Renseigner mon ressenti','secondary gap')+btn('replay:'+id,hasOddIntervals(h.plan)?'Refaire avec des tours complets':'Refaire à l’identique','outline gap'):''}${btn('remove:'+id,'Supprimer cette activité','plain rust gap')}`)
}
const setText=s=>s?.rows.length?`<small>${s.rows.map(r=>(r.kg?kg(r.kg)+' × ':'')+r.reps).join(' · ')}${s.rir!=null?' · RIR '+s.rir+(s.rir===4?'+':''):''}</small>`:'';
function benchmarks(){
 const old=db.history.find(h=>h.plan&&!h.partial&&h.wodTime&&h.date<=plus(-28)&&h.date>=plus(-42)&&!db.history.some(a=>a.plan&&a.date>h.date&&signature(a.plan)===signature(h.plan)));
 return old?linkRow('replay:'+old.id,'Retester un WOD',esc(old.title)+' · '+formatDate(old.date)):''
}
function program(){
 const p=todayPlan(),ids=uniq([...(p?.blocks.find(b=>b.kind==='s')?.moves.map(m=>m.id)||[]),...db.history.flatMap(h=>Object.keys(h.sets||{}).map(Number)),0,1,2,3,4,5]).filter(id=>enabled(E(id),defaults())).slice(0,8);
 shell(`${weekCard(p)}<h2>Prochaine priorité</h2>${p?linkRow('go:plan',`<span class="kicker">${esc(p.title)}</span>`,esc(p.reason)):linkRow('go:setup','Personnaliser')}
 ${benchmarks()}<h2>Exercices repères</h2>
 ${ids.map(i=>{const s=lastSets(i)[0],r=s?.rows.at(-1);return linkRow('progress:'+i,E(i).name,r?(r.kg?kg(r.kg)+' par haltère · ':'')+r.reps+(E(i).sec?' s':' reps'):'À calibrer pendant ta séance')}).join('')}
 ${btn(p?'go:plan':'go:setup','Voir ma prochaine séance','primary gap')}${linkRow('favorites','Mes favoris','','heart')}`,'Programme')
}
function activity(){
 const start=state.week||monday(),days=Array.from({length:7},(_,i)=>plus(i,start)),h=db.history.filter(x=>days.includes(x.date)),filtered=h.filter(x=>!state.day||x.date===state.day);
 const fmt=s=>formatDate(s,{day:'numeric',month:'short'});
 shell(`<div class="seg">${btn('history','Historique',state.stats?'':'active')}${btn('stats','Statistiques',state.stats?'active':'')}</div>
 ${state.stats?statPanel():`<div class="bar gap2">${icon('prev','left','Semaine précédente')}<b>${fmt(start)} – ${fmt(days[6])}</b>${start<monday()?icon('future','right','Semaine suivante'):'<span style="width:40px"></span>'}</div>
 <div class="daygrid">${days.map((d,i)=>btn('day:'+d,`<small>${'LMMJVSD'[i]}</small><b>${+d.slice(-2)}</b><span class="dots">${h.filter(x=>x.date===d).slice(0,3).map(x=>`<i class="${x.box?'box':''}"></i>`).join('')}</span>`,state.day===d?'active':'')).join('')}</div>
 ${start!==monday()||state.day?btn('history','Cette semaine','plain'):''}
 <h2>${filtered.length} séance${filtered.length!==1?'s':''}</h2>${filtered.map(entry).join('')||'<p class="muted">Tes séances à domicile et en box apparaîtront ici.</p>'}
 ${btn('box','<span class="orange">'+I('add')+'</span> Ajouter une séance en box','outline gap')}
 <details class="gap"><summary>Tout l’historique (${db.history.length})</summary>${db.history.map(entry).join('')}</details>`}`,'Activité')
}
function statPanel(){
 const n=state.days||28,h=recent(n),house=h.filter(x=>!x.box),ids=uniq([...db.history.flatMap(x=>Object.keys(x.sets||{}).map(Number)),0,1,2,3,4,5]);
 const id=state.id??ids[0];if(!ids.includes(id))ids.push(id);
 const data=lastSets(id).filter(s=>s.date>=plus(1-n)).reverse(),points=data.map(s=>Math.max(...s.rows.map(r=>E(id).db?r.kg:r.reps)));
 const unit=E(id).db?' kg':E(id).sec?' s':' reps',delta=points.at(-1)-points[0],max=Math.max(...points),min=Math.min(...points);
 const time=k=>house.reduce((v,x)=>v+x.plan.blocks.filter(b=>b.kind===k).reduce((a,b)=>a+b.mins,0),0);
 return `<div class="gap">${sel('period',{7:'7 derniers jours',28:'4 dernières semaines',90:'90 derniers jours',3650:'Toutes les séances'},n)}</div>
 <div class="gap2">${stats([[h.length,'Séances'],[house.length,'Maison'],[h.length-house.length,'Box']])}</div>
 <div class="panel"><div class="line"><strong>Temps cumulé</strong><strong>${duration(h.reduce((a,x)=>a+x.min,0))}</strong></div><small>Prévu à domicile · Force ${duration(time('s'))} · Renfo ${duration(time('a'))} · Finisher ${duration(time('f'))} · WOD et course ${duration(time('m')+time('r'))}</small></div>
 <h2>Progression</h2>${sel('exercise',Object.fromEntries(ids.map(i=>[i,E(i).name])),id)}
 <div class="panel gap"><small>${E(id).db?'Charge maximale par haltère':'Meilleure série'} · par séance</small>
 ${points.length?`<div class="flex"><span class="stat">${fr(points.at(-1))}${unit}</span>${points.length>1?`<b class="rust">${delta>0?'+':''}${fr(Math.round(delta*100)/100)}${unit}</b>`:''}</div>
 ${points.length>1?`<svg viewBox="0 0 310 96" width="100%" role="img" aria-label="Progression des séries"><path d="M7 8h296M7 48h296M7 88h296" stroke="#cad6df"/><polyline fill="none" stroke="#ff5918" stroke-linejoin="round" stroke-width="3" points="${points.map((y,i)=>`${7+i*296/(points.length-1)},${min===max?48:88-(y-min)*80/(max-min)}`).join(' ')}"/></svg>`:''}<small>Record sur la période · ${fr(max)}${unit}</small>
 ${data.reverse().slice(0,6).map(s=>`<div class="row"><span>${formatDate(s.date)}${setText(s)}</span></div>`).join('')}`:'<p>Enregistre une série pour commencer le suivi.</p>'}</div>
 ${linkRow('go:muscles','Sollicitations musculaires','Séances maison et box','chart')}
 <details><summary>Volume de renforcement</summary>${Object.entries(groups).map(([g,t])=>`<div class="row">${t}<b>${h.reduce((a,x)=>a+Object.entries(x.sets||{}).reduce((v,[i,s])=>v+(E(i).g===g?s.rows.length:0),0),0)} séries</b></div>`).join('')}<small>Séries saisies pour le groupe principal, hors WOD et box.</small></details>`
}
function muscles(){
 const n=state.days||7,f=fatigue(n),levels=['Faible','Légère','Modérée','Forte'],colors=['#dce6ee','#ffd5bf','#ff9860','#fb571a'];
 const val=g=>f[g]===0?0:f[g]<1?1:f[g]<2?2:3;
 const fig=back=>{
  const part=(g,d)=>`<path data-act="group:${g}" fill="${colors[val(g)]}" d="${d}"><title>${groups[g]}</title></path>`;
  const half=part('sh','M47 46Q22 45 21 74L32 71 42 57Z')+
  part(back?'tr':'bi','M21 73 32 70 28 95 17 102Z')+
  '<path fill="#ccd9e5" d="M17 98 28 91 15 126 13 140 4 144 6 127Z"/>'+
  part(back?'ba':'ch',back?'M59 37 39 48 32 72 43 108 59 123Z':'M60 51 41 50 32 71 38 78 57 77 60 72Z')+
  part(back?'ba':'co',back?'M43 106 60 117 60 136 40 127Z':'M37 78 59 77 60 131 39 128 43 106Z')+
  part(back?'ha':'qu','M30 157 57 157 52 201 43 213 33 203Z')+
  part('ca','M33 203 48 205 48 231 43 264 35 264 31 230Z')+
  '<path fill="#173958" d="M35 263H44L46 277 23 280 23 274Z"/>'+
  (back?part('gl','M40 124H60V157Q48 168 30 157Z'):'<path fill="#173958" d="M39 124H61L58 164 30 161Z"/>');
  return `<svg viewBox="0 0 120 284" aria-label="${back?'Dos':'Face'}"><path fill="#c3d2e1" d="M45 18Q44 1 60 1T75 18L69 38 81 49H39L51 38Z"/><path fill="#173958" d="M45 18Q41 0 60 0T75 18Q60 5 45 18"/>${half}<g transform="translate(120 0) scale(-1 1)">${half}</g></svg>`
 };
 shell(`${sel('musclePeriod',{3:'3 derniers jours',7:'7 derniers jours',14:'14 derniers jours'},n)}
 <div class="sil">${fig(false)}${fig(true)}</div><div class="line"><small>Faible</small>${colors.map(c=>`<div class="grow" style="border-radius:4px;height:14px;background:${c}"></div>`).join('')}<small>Forte</small></div>
 <p class="small gap">Estimation selon les zones sollicitées, la date et la difficulté des séances. La récupération réelle dépend aussi de ton ressenti.</p>
 ${Object.keys(groups).sort((a,b)=>f[b]-f[a]).map(g=>btn('group:'+g,`<b>${groups[g]}</b><span>${levels[val(g)]} ${I('right',18)}</span>`,'row')).join('')}`,'Sollicitations')
}


function profile(){
 shell(`${btn('settings',`<span class="grow"><b class="big">${esc(db.name)}</b><small>Confirmé · Objectif ${db.goal} séances maison par semaine</small></span>${I('right',19)}`,'panel line','Modifier mon profil').replace('panel line','panel line wideprofile')}
 <div class="line gap"><h2 style="margin:12px 0">Mon matériel</h2>${icon('settings','edit','Modifier mon matériel','flat orange')}</div>
 ${db.gear.map(k=>`<div class="row"><strong>${({D:'Haltères',K:'Kettlebell',X:'Box',R:'Corde à sauter'})[k]||gear[k]}</strong><span class="end">${({D:'Réglables ≤ 10 kg<br><small>Paires de 12,5 · 15 · 17,5 · 20 · 25 kg</small>',X:'24 pouces',K:'20 kg',R:'Au choix'})[k]||'Disponible'}</span></div>`).join('')}
 ${btn('go:library',I('book')+'Bibliothèque d’exercices','primary gap')}
 ${linkRow('favorites','Séances favorites','','heart')}
 <label class="toggle">Signaux sonores<input type="checkbox" class="switch" id="sound" ${db.sound?'checked':''}></label>
 <h2>Mes données</h2><small class="version">SALADE2FRUITS · V4.1</small><p class="small">Les entraînements restent dans ce navigateur. Exporte une copie avant de changer d’appareil ou de site, ou d’effacer les données du navigateur.</p>
 ${linkRow('backup','Exporter une sauvegarde','Fichier JSON','save')}${migration?.legacy&&!migration.unreadable?linkRow('backupLegacy','Exporter la copie '+migration.source,'Données antérieures à la mise à jour','save'):''}${linkRow('restore','Restaurer une sauvegarde')}<input type="file" id="import" accept=".json,application/json" hidden>
 <details><summary>Installer sur mon téléphone</summary><p>Ouvre le site avec une connexion. Sur iPhone, choisis Partager puis Sur l’écran d’accueil dans Safari. Sur Android, utilise le menu de Chrome puis Installer l’application ou Ajouter à l’écran d’accueil.</p><small>Les vidéos externes nécessitent une connexion. Les navigateurs peuvent suspendre les signaux sonores en arrière-plan.</small></details>`,'Profil')
}
function settings(){
 show('Mon profil',`<form id="profile" class="stack">${inp('name','Prénom',db.name,'required maxlength="28"','text')}${sel('goal',{3:'3 séances',4:'4 séances'},db.goal,'Objectif maison par semaine')}<div><h3>Matériel et espace disponibles</h3>${checks('gear',gear,db.gear)}</div><p class="small">Le poids du corps est toujours disponible. La corde doit aussi être activée le jour de la séance.</p>${submit('Enregistrer')}</form>`)
}
function library(){
 shell(`<input type="search" id="findLib" placeholder="Rechercher un mouvement" aria-label="Rechercher"><div class="grid gap">${sel('mat',{'':'Matériel','free':'Poids du corps',...gear},'')}${sel('group',{'':'Muscles',...groups},'')}</div><div class="gap">${sel('pref',{'':'Tous les mouvements',liked:'Mes favoris',rare:'Moins souvent',except:'Exclus'},'')}</div>
 <small class="gap" id="counter"></small><div id="results"></div>`,'Exercices');filterLib()
}
function norm(s){return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[- ]/g,'')}
function filterLib(){
 const text=norm($('#findLib').value),mat=$('[name=mat]').value,g=$('[name=group]').value,pref=$('[name=pref]').value;
 const matches=list.filter(e=>norm(e.name+groups[e.g]+equipment(e)).includes(text)&&(!g||e.g===g)&&(!mat||(mat==='free'?!e.eq:e.eq.toUpperCase().includes(mat)))&&(!pref||db[pref].includes(e.id)));
 $('#counter').textContent=matches.length+' / '+list.length+' mouvements';
 $('#results').innerHTML=matches.map(e=>`<div class="row"><button type="button" class="grow" style="text-align:left;justify-content:start" data-act="exercise:${e.id}"><span><b>${e.name}</b> ${db.liked.includes(e.id)?'♥':''}<small>${groups[e.g]} · ${equipment(e)} ${db.except.includes(e.id)?'· Exclu':''}</small></span></button>${video(e.id)}</div>`).join('')
}
function exercise(i){
 const e=E(i),last=lastSets(i)[0];
 show(e.name,`<p>${equipment(e)}</p><p>${involved(e).map(g=>groups[g]).join(' · ')}</p>${video(i,'Voir la démonstration sur YouTube')}${last?`<h3>Dernière saisie</h3>${setText(last)}`:''}
 <h3>Dans le générateur</h3>${[['standard','Fréquence normale'],['liked','Favoriser'],['rare','Moins souvent'],['except','Exclure']].map(([k,t])=>btn('prefer:'+i+':'+k,`${t}${(k==='standard'?!['liked','rare','except'].some(k=>db[k].includes(i)):db[k].includes(i))?I('check'):''}`,'row')).join('')}${btn('progress:'+i,'Suivre ma progression','secondary gap')}`)
}
function favorites(){
 show('Séances favorites',db.saved.length?db.saved.map((p,i)=>`<div class="row"><button data-act="saved:${i}" style="text-align:left"><span><b>${esc(p.title)}</b><small>${total(p)} min · ${p.blocks.map(b=>esc(b.title)).join(' / ')}</small></span></button>${icon('unsave:'+i,'close','Retirer des favoris')}</div>`).join(''):'<p>Utilise le cœur dans le détail d’une séance pour la retrouver ici.</p>')
}
function reuse(p){
 if(db.active)throw Error('Termine d’abord la séance en cours.');
 if(p.blocks.some(b=>b.moves.some(m=>!enabled(E(m.id),p.c))))throw Error('Un exercice est exclu ou son matériel est indisponible. Vérifie ton profil.');
 const next=clone(p);next.c={...defaults(),...next.c};
 if(!next.c.rpeGoal)setDifficulty(next.c);
 next.blocks.forEach(identify);next.day=day();
 normalizeIntervals(next,false);
 db.plan=next;draft={};save();go('plan')
}
function backup(legacy=false){
 const a=document.createElement('a'),copy=legacy?parseState(localStorage.getItem(migration.key)):clone(db);
 delete copy.active;delete copy.legacyIds;delete copy.reference;delete copy.startedPreview;
 a.href=URL.createObjectURL(new Blob([JSON.stringify({application:'SALADE2FRUITS',version:1,data:copy})],{type:'application/json'}));a.download=(legacy?'SALADE2FRUITS-'+migration.source+'-':'SALADE2FRUITS-V4.1-')+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
let imported=null;
async function restore(file){
 imported=null;
 if(db.active)return toast('Reprends ou termine ta séance avant une restauration.');
 if(!file)return;
 try{
  if(file.size>25000000)throw Error();
  const o=JSON.parse(await file.text(),(k,v)=>{
   if(['__proto__','prototype','constructor'].includes(k)||/[<>"'&]/.test(k))throw Error();
   if(typeof v==='string'&&k!=='memo'&&k!=='tempo'&&k!=='notes'&&k!=='moves'&&k!=='name'&&k!=='title'&&/[<>"&]/.test(v))throw Error();
   return v
  });
  const a=o.data;if(o.application!=='SALADE2FRUITS'||o.version!==1||!a.name||![3,4].includes(a.goal)||!a.gear.every(k=>Object.hasOwn(gear,k))||!['except','liked','rare'].every(k=>a[k].every(id=>E(id)))||!a.history.every(h=>Number.isSafeInteger(h.id)&&/^\d{4}-\d\d-\d\d$/.test(h.date)&&h.groups.every(g=>Object.hasOwn(groups,g))&&Array.isArray(h.used)&&typeof h.min==='number')||!a.config||!Object.hasOwn(modes,a.config.mode))throw Error();
  checkBackup(a);
  delete a.active;if(a.cycleStart&&(!/^\d{4}-\d\d-\d\d$/.test(a.cycleStart)||isNaN(Date.parse(a.cycleStart))))throw Error();a.config={...defaults(),...a.config};a.plan=null;imported=a;show('Restaurer les données',`<p>${a.history.length} séances. Cette opération remplacera ton profil et ton historique actuels.</p>${btn('backup','Exporter d’abord une copie','secondary gap')}${btn('confirmImport','Remplacer mes données','primary gap')}`)
 }catch{imported=null;toast('Sauvegarde incompatible ou illisible. Aucune donnée remplacée.')}
}

