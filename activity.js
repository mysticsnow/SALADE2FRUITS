
const effort=r=>`<label><span class="line">Difficulté ressentie <output id="rpeValue">${r}/10</output></span><input name="rpe" type="range" min="1" max="10" value="${r}"></label>`;
function invalidate(){if(!db.active)db.plan=null;save()}
function record(h){
 const previous=db;
 while(previous.history.some(row=>row.id===h.id))h.id++;
 const history=[h,...previous.history].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
 db={...previous,history};
 if(!h.box)delete db.active;
 if(!db.active)db.plan=null;
 if(save()===false){
  db=previous;
  throw Error(saveIssue||'Échec de l’enregistrement. Le bilan reste ouvert.')
 }
 if(!h.box)draft={};
 go('activity',{week:monday(h.date)},true);toast('Séance enregistrée.')
}
function entry(h){
 return btn('entry:'+h.id,`<span class="tile ${h.box?'orange':''}">${I(h.box?'box':'home')}</span><span class="grow"><b>${esc(h.title)}</b><small>${formatDate(h.date)} · ${h.box?'Box':h.plan?.routine==='cardio'?'Cardio':h.plan?.routine==='mobility'?'Mobilité':'Maison'} · ${duration(h.min)}${h.partial?' · Partielle':''}</small></span>${I('right',17)}`,'row')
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
 <small>${h.groups.map(g=>groups[g]).join(' · ')}</small>${h.box?`<p>${esc(h.moves)}</p>`:h.plan.blocks.map((b,i)=>`<h3>${esc(blockName(b))} · ${b.mins} min</h3>${h.log&&!attended(h,b,i)?'<small>Non réalisé</small>':h.log?`<small>Réalisé · ${mm(h.log.find(x=>x.i===i)?.seconds||0)}</small>`:''}${b.guided?'<small>'+esc(b.note)+'</small>':''}${feedbackSummary(h.feedback?.[i])}${changeSummary(h,b)}${b.moves.map(m=>`<p>${labelFor(b,m)} ${E(m.id).name}${setText(h.perBlock?h.perBlock[b.uid]?.[m.id]:h.sets[m.id])}</p>`).join('')}`).join('')}
 ${h.plan?efforts([h]).map((a,j)=>racePanel(h,a.b,a.i)||`<p class="panel">${esc(a.b.title)} · ${scoreText(a)}</p>`).join(''):''}
 <p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(h.notes)}</p>${!h.box?(specialPlan(h.plan)?btn('week-open:'+h.plan.routine,'Préparer une autre séance','primary gap'):btn('recalibrate:'+id,'Adapter cette séance','primary gap')+btn('feedback:'+id,'Renseigner mon ressenti','secondary gap'))+btn('replay:'+id,hasOddIntervals(h.plan)?'Refaire avec des tours complets':'Refaire à l’identique','outline gap'):''}${trialControls(h)}${btn('remove:'+id,'Supprimer cette activité','plain rust gap')}`)
}
const setText=s=>s?.rows.length?`<small>${s.rows.map(r=>(r.kg?kg(r.kg)+' × ':'')+r.reps).join(' · ')}${s.rir!=null?' · RIR '+s.rir+(s.rir===4?'+':''):''}</small>`:'';
function benchmarks(){
 const old=db.history.find(h=>h.plan&&!h.partial&&h.wodTime&&h.date<=plus(-28)&&h.date>=plus(-42)&&!db.history.some(a=>a.plan&&a.date>h.date&&signature(a.plan)===signature(h.plan)));
 return old?linkRow('replay:'+old.id,'Retester un WOD',esc(old.title)+' · '+formatDate(old.date)):''
}
function program(){
 const p=todayPlan(),ids=uniq([...(p?.blocks.find(b=>b.kind==='s')?.moves.map(m=>m.id)||[]),...db.history.flatMap(h=>Object.keys(h.sets||{}).map(Number)),0,1,2,3,4,5]).filter(id=>enabled(E(id),defaults())).slice(0,8);
 const full=weekProgress().full;
 const action=db.active?'resume':full||!p?'go:setup':'go:plan';
 const label=db.active?'Reprendre ma séance':full?'Créer une séance libre':p?'Voir ma prochaine séance':'Personnaliser';
 shell(`<div class="program52"><div>${scheduleUI()}
 ${btn(action,label,'primary gap')}
 </div><div>${weekCard(p)}</div></div><div class="under52"><section>
 <h2>Mes repères</h2>
 ${linkRow('go:tests','WOD repères','6 tests et tes propres séances','chart')}${benchmarks()}${linkRow('favorites','Mes favoris','','heart')}</section><section><h2>Exercices repères</h2>
 ${ids.map(i=>{const s=lastSets(i)[0],r=s?.rows.at(-1);return linkRow('progress:'+i,E(i).name,r?(r.kg?kg(r.kg)+' par haltère · ':'')+r.reps+(E(i).sec?' s':' reps'):'À calibrer pendant ta séance')}).join('')}
 </section></div>`,'Programme',true)
}
function activity(){
 const start=state.week||monday(),days=Array.from({length:7},(_,i)=>plus(i,start)),h=db.history.filter(x=>days.includes(x.date)),filtered=h.filter(x=>!state.day||x.date===state.day);
 const fmt=s=>formatDate(s,{day:'numeric',month:'short'});
 shell(`<div class="seg">${btn('history','Historique',state.stats?'':'active')}${btn('stats','Progression',state.stats?'active':'')}</div>
 ${state.stats?statPanel():`<div class="bar gap2">${icon('prev','left','Semaine précédente')}<b>${fmt(start)} – ${fmt(days[6])}</b>${start<monday()?icon('future','right','Semaine suivante'):'<span style="width:40px"></span>'}</div>
 <div class="daygrid">${days.map((d,i)=>btn('day:'+d,`<small>${'LMMJVSD'[i]}</small><b>${+d.slice(-2)}</b><span class="dots">${h.filter(x=>x.date===d).slice(0,3).map(x=>`<i class="${x.box?'box':''}"></i>`).join('')}</span>`,state.day===d?'active':'')).join('')}</div>
 ${start!==monday()||state.day?btn('history','Cette semaine','plain'):''}
 <h2>${filtered.length} séance${filtered.length!==1?'s':''}</h2>${filtered.map(entry).join('')||'<p class="muted">Tes séances à domicile et en box apparaîtront ici.</p>'}
 ${btn('box','<span class="orange">'+I('add')+'</span> Ajouter une séance en box','outline gap')}
 <details class="gap"><summary>Tout l’historique (${db.history.length})</summary>${db.history.map(entry).join('')}</details>`}`,'Activité')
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
 shell(`${btn('settings',`<span class="grow"><b class="big">${esc(db.name)}</b><small>Confirmé · Objectif ${weeklyGoal()} séances maison par semaine</small></span>${I('right',19)}`,'panel line','Modifier mon profil').replace('panel line','panel line wideprofile')}
 <div class="line gap"><h2 style="margin:12px 0">Mon matériel</h2>${icon('settings','edit','Modifier mon matériel','flat orange')}</div>
 ${db.gear.map(k=>`<div class="row"><strong>${({D:'Haltères',K:'Kettlebell',X:'Box',R:'Corde à sauter'})[k]||gear[k]}</strong><span class="end">${({D:'Réglables ≤ 10 kg<br><small>Paires de 12,5 · 15 · 17,5 · 20 · 25 kg</small>',X:'24 pouces',K:'20 kg',R:'Au choix'})[k]||'Disponible'}</span></div>`).join('')}
 ${btn('go:library',I('book')+'Bibliothèque d’exercices','primary gap')}
 ${linkRow('favorites','Séances favorites','','heart')}
 ${linkRow('five-timer','Réglages du chrono','Décompte, son et voix','clock')}
 <h2>Mes données</h2><small class="version">SALADE2FRUITS · V5.2.1${TRIAL_BUILD?' · Essai':''}</small>
 <p class="small">${TRIAL_BUILD?'Cet essai a son propre historique. Importe une copie de ta sauvegarde V5.1 ou V4.1 pour retrouver tes résultats.':'Tes séances restent dans ce navigateur. Exporte une copie avant de changer d’appareil ou de site.'}</p>
 ${migration?.key&&!migration.unreadable?linkRow('backupLegacy','Exporter la copie '+migration.source,'Données d’origine · JSON en clair','save'):''}
 ${needsPin()?linkRow('five-hide','Verrouiller maintenant','','lock'):''}
 ${linkRow('five-lock','Code personnel',needsPin()?'Activé · Modifier la protection':'Facultatif · Masque l’écran au chargement','lock')}
 ${linkRow('five-export','Sauvegarde chiffrée','Fichier protégé par mot de passe','save')}
 ${linkRow('backup','Exporter sans chiffrement','JSON lisible par toute personne ayant le fichier','save')}
 ${linkRow('restore','Restaurer une sauvegarde','V4.1 ou V5, en clair ou chiffrée')}
 <input type="file" id="import" accept=".json,application/json" hidden>
 <details><summary>Installer sur mon téléphone</summary><p>Ouvre le site avec une connexion. Sur iPhone, choisis Partager puis Sur l’écran d’accueil dans Safari. Sur Android, utilise le menu de Chrome puis Installer l’application ou Ajouter à l’écran d’accueil.</p><small>Les vidéos externes nécessitent une connexion. Les navigateurs peuvent suspendre les signaux sonores en arrière-plan.</small></details>`,'Profil')
}
function settings(){
 show('Mon profil',`<form id="profile" class="stack">${inp('name','Prénom',db.name,'required maxlength="28"','text')}${sel('goal',{3:'3 séances',4:'4 séances',6:'6 séances · 4 classiques, cardio, mobilité'},weeklyGoal(),'Objectif maison par semaine')}<div><h3>Matériel et espace disponibles</h3>${checks('gear',gear,db.gear)}</div><p class="small">Le poids du corps est toujours disponible. La corde doit aussi être activée le jour de la séance.</p>${submit('Enregistrer')}</form>`)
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
 const next=clone(p);delete next.suggested;next.c=replayConfig(next.c);
 verifyReplay(next);
 if(!specialPlan(next)&&(next.c.boxSoon||next.c.gentle||next.c.energy===0))next.timingNote='Séance reprise à l’identique. Pour alléger le volume, choisis « Adapter cette séance » depuis Activité.';
 if(!next.c.rpeGoal)setDifficulty(next.c);
 next.blocks.forEach(identify);next.day=day();
 normalizeIntervals(next,false);
 db.plan=next;draft={};save();go('plan')
}
function backup(legacy=false){
 if(!legacy)return plainExport();
 const copy=parseState(localStorage.getItem(migration.key));
 for(const k of ['active','plan','legacyIds','reference','startedPreview'])delete copy[k];
 downloadExport(JSON.stringify({application:'SALADE2FRUITS',version:1,data:copy}),migration.source+'-',false)
}
let imported=null;
async function restore(file){
 imported=null;
 if(db.active)return toast('Reprends ou termine ta séance avant une restauration.');
 if(!file)return;
 try{
  if(file.size>35000000)throw Error();
  const o=JSON.parse(await file.text(),(k,v)=>{
   if(['__proto__','prototype','constructor'].includes(k)||/[<>"'&]/.test(k))throw Error();
   if(typeof v==='string'&&k!=='memo'&&k!=='tempo'&&k!=='notes'&&k!=='moves'&&k!=='name'&&k!=='title'&&k!=='testName'&&/[<>"&]/.test(v))throw Error();
   return v
  });
  const a=o.data;if(o.application!=='SALADE2FRUITS'||o.version!==1||!a.name||![3,4,6].includes(a.goal)||!a.gear.every(k=>Object.hasOwn(gear,k))||!['except','liked','rare'].every(k=>a[k].every(id=>E(id)))||!a.history.every(h=>Number.isSafeInteger(h.id)&&/^\d{4}-\d\d-\d\d$/.test(h.date)&&h.groups.every(g=>Object.hasOwn(groups,g))&&Array.isArray(h.used)&&typeof h.min==='number')||!a.config||!Object.hasOwn(modes,a.config.mode))throw Error();
  checkBackup(a);
  for(const h of a.history){
   if(h.testName!=null&&(typeof h.testName!=='string'||h.testName.length>80))throw Error();
   if(h.rounds!=null&&(!Number.isInteger(h.rounds)||h.rounds<0))throw Error();
   if(h.reps!=null&&(!Number.isInteger(h.reps)||h.reps<0))throw Error();
   if(h.wodTime!=null&&!Number.isFinite(h.wodTime))throw Error();
   for(const b of h.plan?.blocks||[]){
    if(b.goalWork!=null&&!Number.isFinite(b.goalWork))throw Error();
    if(b.moves.some(m=>m.tempo!=null&&typeof m.tempo!=='string'))throw Error()
   }
  }
  if(a.history.some(h=>h.splits!=null&&Object.values(h.splits).some(ms=>!ms||typeof ms!=='object'||Object.values(ms).some(v=>!Number.isFinite(v)))))throw Error();
  if(![3,5,10,15].includes(a.delay))delete a.delay;
  delete a.lastExport;delete a.readiness;
  delete a.active;if(a.cycleStart&&(!/^\d{4}-\d\d-\d\d$/.test(a.cycleStart)||isNaN(Date.parse(a.cycleStart))))throw Error();a.config={...defaults(),...a.config};a.plan=null;imported=a;show('Restaurer les données',`<p>${a.history.length} séances. Cette opération remplacera ton profil et ton historique actuels.</p>${btn('backup','Exporter d’abord une copie','secondary gap')}${btn('confirmImport','Remplacer mes données','primary gap')}`)
 }catch{imported=null;toast('Sauvegarde incompatible ou illisible. Aucune donnée remplacée.')}
}

