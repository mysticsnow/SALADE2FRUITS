
const $=s=>document.querySelector(s),root=$('#app'),modal=$('#modal');
const esc=v=>String(v??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
const ic={
 home:'M3 9 12 2l9 7v12h-6v-8H9v8H3Z',program:'M3 5h18v16H3z M3 10H21 M8 3v4 M16 3v4',activity:'M3 13h4v8H3z M10 3h4v18h-4z M17 8h4v13h-4z',profile:'M5 22v-3a7 5 0 0 1 14 0v3M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 back:'M21 12H3m8-8-8 8 8 8',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l5 2',
 close:'M4 4l16 16M20 4 4 20',play:'M6 4v16l13-8Z',pause:'M6 4h3v16H6z M15 4h3v16h-3z',next:'M4 4v16l12-8zM20 4v16',circle:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M10 8v8l6-4z',plus:'M4 12h16M12 4v16',minus:'M4 12h16',add:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M7 12h10M12 7v10',config:'M2 5h6m4 0h10M2 12h12m4 0h4M2 19h3m4 0h13M12 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M9 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 shuffle:'M2 5h4c5 0 7 14 12 14h4l-3-3m3 3-3 3M2 19h4q2 0 4-4M14 9q2-4 4-4h4l-3-3m3 3-3 3',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3',unlock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0',
 edit:'M3 21l5-1 13-13-4-4L4 16ZM14 6l4 4',sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6M22 9l-6 6',heart:'M12 21 3 12C-2 5 7 0 12 6 17 0 26 5 21 12Z',check:'M3 13l6 6L21 5',book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 box:'M2 21V7l10-5 10 5v14H2ZM5 14h14M5 11v6M8 10v8M16 10v8M19 11v6',chart:'M2 18h4l3-12 5 14 3-9h5',save:'M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5',more:'M4 12h.2M12 12h.2M20 12h.2'
};
const I=(k,w=23,fill=false)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${w}" height="${w}" stroke="currentColor" fill="${fill||['play','pause'].includes(k)?'currentColor':'none'}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${k==='more'?4:1.75}"><path d="${ic[k]}"/></svg>`;
const btn=(a,t,cl='',label='')=>`<button type="button" class="${cl}" data-act="${a}" ${label?`aria-label="${esc(label)}" title="${esc(label)}"`:''}>${t}</button>`;
const icon=(a,k,title,cl='flat',w=22)=>btn(a,I(k,w),cl,title);
const linkRow=(a,t,sub='',k='')=>btn(a,`${k?I(k):''}<span class="grow">${t}${sub?`<small>${sub}</small>`:''}</span>${I('right',19)}`,'row');
const video=(id,text='',inSession=false)=>!videos[id]?'':`<a class="play" data-demo="${id}" href="https://www.youtube.com/watch?v=${videos[id]}" target="_blank" rel="noopener noreferrer" aria-label="Voir la démonstration de ${E(id).name} sur YouTube">${I('circle',23)}${text?`<span style="color:var(--ink)">${text}</span>`:''}</a>`;
const arrMap=a=>Object.fromEntries(a.map(x=>[x,x]));
const sel=(name,opts,value,title='',extra='')=>`<label>${title}<select name="${name}" aria-label="${title||name}" ${extra}>${Object.entries(opts).map(([k,v])=>`<option value="${esc(k)}" ${String(value)===k?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
const inp=(name,t,v='',attr='',type='number')=>`<label>${t}<input name="${name}" type="${type}" value="${esc(v)}" ${attr}></label>`;
const sw=(name,t,checked,sub='')=>`<label class="toggle"><span>${t}${sub?`<small>${sub}</small>`:''}</span><input type="checkbox" class="switch" name="${name}" ${checked?'checked':''}></label>`;
const checks=(name,opts,v=[])=>`<div class="chips">${Object.entries(opts).map(([k,t])=>`<label><input type="checkbox" name="${name}" value="${k}" ${v.includes(k)?'checked':''}>${t}</label>`).join('')}</div>`;
const seg=(name,opts,v)=>`<div class="seg">${opts.map((t,i)=>`<label><input type="radio" name="${name}" value="${i}" ${i===v?'checked':''}>${t}</label>`).join('')}</div>`;
const submit=(t,k='')=>`<p class="wrong" role="alert"></p><button class="primary" type="submit">${k?I(k):''}${t}</button>`;
const fr=n=>String(n).replace('.',','), kg=n=>fr(n)+' kg',pad=n=>String(n).padStart(2,'0'),mm=s=>pad(Math.floor(s/60))+':'+pad(s%60);
const duration=n=>n<60?Math.round(n)+' min':Math.floor(n/60)+' h'+(n%60?' '+pad(Math.floor(n%60)):'');
const formatDate=(s,o={weekday:'short',day:'numeric',month:'short'})=>new Date(s+'T12:00:00').toLocaleDateString('fr-FR',o);
const stats=a=>`<div class="stats">${a.map(([v,t])=>`<div><div class="stat">${v}</div><small>${t}</small></div>`).join('')}</div>`;
let db=init(),screen='home',state={},localOK=true,timer=null,draft={},toastId;
let readBlocked=false,migration=null,saveIssue='';
try{
 migration=readLocalState(localStorage);
 db=migration.value;
 if(migration.changed)save()
}catch{
 readBlocked=true;localOK=false
}
function save(){
 if(readBlocked)return false;
 try{saveLocalState(localStorage,db);saveIssue='';localOK=true;return true}
 catch(err){
  const msg=err.conflict?err.message:'Sauvegarde locale indisponible. Libère de l’espace ou exporte tes données avant de quitter.';
  if(msg!==saveIssue)toast(msg);
  saveIssue=msg;localOK=false;return false
 }
}
function transferNotice(){
 if(!TRIAL_BUILD){
  if(!migration||!localOK)return '';
  if(migration.unreadable)return '<p class="wrong">La copie antérieure est illisible. Tes données V5.2.1 restent accessibles.</p>';
  if(!migration.first&&!migration.count)return '';
  const count=migration.count;
  return `<div class="v5preview"><span><b>V5.2.1</b> ${count===0?'Profil repris':count+' séance'+(count===1?' reprise':'s reprises')} depuis la ${migration.source}. La copie précédente est conservée.</span>${icon('five-dismiss','close','Masquer','flat',17)}</div>`
 }
 if(db.history.length||db.active||db.previewHidden)return '';
 return `<div class="v5preview"><span><b>V5.2.1 · Essai</b> Historique séparé</span>${btn('restore','Importer ma copie','v5import')}${icon('five-dismiss','close','Masquer','flat',17)}<input type="file" id="import" accept=".json,application/json" hidden></div>`
}
function toast(t){clearTimeout(toastId);$('#toast').textContent=t;toastId=setTimeout(()=>$('#toast').textContent='',3700)}
function show(t,html){modal.innerHTML=`<div class="inside"><div class="bar"><h2>${esc(t)}</h2>${icon('close','close','Fermer')}</div>${html}</div>`;if(!modal.open)modal.showModal();modal.scrollTop=0;if(timer&&!timer.waiting&&!modal.querySelector('.race52')){modal.querySelector('.bar h2').insertAdjacentHTML('beforeend','<small id="modalTime" class="num"></small>');tick(true)}}
function closeModal(){modal.close();modal.innerHTML=''}
const brand=()=>btn('go:home','<img src="mark.svg" alt=""><span>SALADE<span class="orange">2</span>FRUITS</span>','brand','Accueil SALADE2FRUITS');
const roots={home:'Accueil',program:'Programme',activity:'Activité',profile:'Profil'};
function shell(html,title='',wide=false){
 const main=screen in roots, nav=main?`<nav class="nav">${Object.entries(roots).map(([k,t])=>btn('go:'+k,I(k,24)+t,k===screen?'active':'')).join('')}</nav>`:'';
 root.innerHTML=`<div class="shell ${main?'root':''}"><header class="top">${main?brand()+nav+(screen==='activity'?icon('box','plus','Ajouter une séance en box','round'):btn('go:profile',esc(db.name[0]?.toUpperCase()||'M'),'avatar','Profil')):icon('back','back','Retour')+brand()+'<span style="width:28px"></span>'}</header><main class="${wide?'':'content'}">${readBlocked?'<p class="wrong">Données locales inaccessibles. Aucune sauvegarde n’a été écrasée. Vérifie le stockage du navigateur et recharge la page.</p>':!localOK?'<p class="wrong">'+esc(saveIssue||'Sauvegarde impossible.')+'</p>':''}${title?`<h1>${title}</h1>`:''}${html}</main></div>`;
}
function newPlan(c=db.config,old=null,part=''){
 const r=db.readiness;
 if(c===db.config&&r?.date===day()){
  c={...c,sore:r.sore,boxSoon:r.boxSoon,fresh:r.fresh,energy:r.energy,gentle:r.sleep===0||r.drive===0||r.comfort==='pain'};
  if(c.gentle||!r.energy){c.focus='basic';c.technical=false}
  if(r.comfort==='pain'){c.noJump=true;c.run='off'}
 }
 const slot=weekProgress().next;
 let p;
 if(slot?.main)p=propose(weekConfig(slot,c));
 else if(slot){
  const base={...c,mins:slotMins(slot)};
  try{p=makeRoutine(slot.key,slot.key==='cardio'?db.cardioPlace||'home':'home',base)}
  catch(e){if(slot.key!=='cardio'||!db.cardioPlace||db.cardioPlace==='home')throw e;p=makeRoutine('cardio','home',base)}
 }else return null;
 p.suggested=true;db.plan=p;save();return p
}
function todayPlan(){
 if(db.active&&db.plan)return db.plan;
 if(!db.plan||db.plan.day!==day()){
  if(db.plan?.day!==day())db.plan=null;
  try{return newPlan()}catch{return null}
 }
 return db.plan
}
function home(){
 const p=todayPlan(),week=db.history.filter(h=>h.date>=monday()&&h.date<=day());
 const weekData=weekProgress(),resume=!!db.active,off=!resume&&(!p||p.suggested)&&(weekData.full||!weekData.today||weekData.filled.has(weekData.today.key));
 const label=p?(specialPlan(p)?(p.routine==='mobility'?'Récupération':'Endurance'):p.c.mode==='auto'?'Hybride':modes[p.c.mode]):'';
 shell(`${transferNotice()}<div class="homewide"><section>${off?`<div class="panel restHome52"><div class="kicker">${weekData.full?'Semaine terminée':weekData.today?'Séance du jour validée':'Jour de repos'}</div><h2>Récupération</h2><p>${weekData.full?'Tu as réalisé tout le programme de la semaine.':'Prends une journée libre ou déplace une séance selon tes disponibilités.'}</p>${btn('go:program','Voir ma semaine','primary gap')}${btn('go:setup','Créer une autre séance','plain')}</div>`:p?`<div class="hero">${sessionArt(p)}<div class="maintext"><span class="kicker">${resume?'En cours':p.c.weekSlot&&p.c.weekSlot!==weekData.today?.key?'Séance choisie':'Séance du jour'}</span><h2>${esc(p.title).replace(' &amp; ','<br>&amp; ')}</h2><div class="flex">${I('clock',18)} ${timeLabel(p)} · ${label}</div></div>${btn(resume?'resume':'go:plan',I('play',20)+(resume?'Reprendre':'Voir la séance'),'primary')}${btn(resume?'abandon':specialPlan(p)?'week-open:'+p.routine:'go:setup',I(resume?'close':'config')+(resume?'Quitter la séance':'Personnaliser'),'plain')}</div>`:`<div class="panel">Ajuste les contraintes pour composer ta séance.${btn('go:setup','Personnaliser','primary gap')}</div>`}
 ${!resume&&!off?readinessCard():''}
 ${p&&!off?goalCard(p.c):''}
 ${!resume&&!off?linkRow('go:program','Ma semaine · '+weekInfo().done+' / '+weeklyGoal(),weeklyGoal()===6?'4 classiques · 1 cardio · 1 mobilité':weekInfo().name,'program'):''}
 ${!resume&&localReference()?`<div class="refLink">${linkRow('template','Jour 2 recalibré','4 départs en force · 6 tours d’E2MOM · 9 min de renfo','chart')}</div>`:''}
 ${p&&!off?`<details class="gap"><summary>${I('chart')} Pourquoi cette séance ?</summary><p>${esc(p.reason)}</p><small>${p.blocks.map(b=>esc(b.title)+' · '+b.mins+' min').join(' / ')}</small></details>`:''}
 </section><section class="side"><div class="v5side"><span class="kicker">Cycle · semaine ${weekInfo().week} / 6</span><h2>Cette semaine</h2>
 <div class="v5week">${Array.from({length:7},(_,i)=>{const d=plus(i,monday()),w=week.filter(h=>h.date===d);return btn('five-day:'+d,'<span>'+'LMMJVSD'[i]+'</span><b>'+(w.length?I('check',16):+d.slice(-2))+'</b>',(w.length?'done ':'')+(d===day()?'today':''),formatDate(d)+' · '+w.length+' séance(s)')}).join('')}</div>${stats([[weekData.filled.size+'/'+weeklyGoal(),'Programme'],[week.filter(h=>h.box).length,'Box'],[duration(week.reduce((v,h)=>v+h.min,0)),'Durée']])}
 </div>
 ${linkRow('five-progress','Ma progression','Force, records et temps de repos','chart')}
 ${linkRow('go:tests','WOD repères','6 tests à essayer et à comparer','clock')}
 ${backupReminder()}
 ${btn('box','Ajouter une séance en box<span class="orange">'+I('add',26)+'</span>','row border big')}${db.history.length?`<h2>Dernière activité</h2>${entry(db.history[0])}`:''}
 ${linkRow('favorites','Mes séances favorites',db.saved.length?db.saved.length+' enregistrée(s)':'','heart')}
 ${benchmarks()}</section></div>`,`${db.name==='Athlète'?'Ma séance':'Bonjour '+esc(db.name)}<span class="orange">.</span>`,true)
}
function setup(){
 const c={...defaults(),...(db.plan?.anchor||specialPlan(db.plan)?db.config:db.plan?.c||db.config)};
 if(!specialPlan(db.plan)&&db.plan?.acceptedMins)c.mins=cap(db.plan.acceptedMins,10,120);
 shell(`<details class="quick52"><summary>Cardio ou mobilité</summary>${routineLinks()}</details><form id="setup"><div class="line">${icon('less','minus','Retirer cinq minutes','round')}<div class="duration"><input name="mins" aria-label="Minutes" type="number" min="10" max="120" required value="${c.mins}"> min</div>${icon('more','plus','Ajouter cinq minutes','round')}</div>
 <input type="range" aria-label="Durée" min="10" max="120" name="slide" value="${c.mins}"><small class="center">Hors échauffement, finisher et retour au calme</small>
 <div class="gap2">${sel('mode',modes,c.mode,'Type de séance')}</div>
 <div class="gap" id="focusBox">${sel('focus',strengthTypes,c.focus||'auto','Bloc de force')}<small>Active les mouvements techniques pour les complexes et les skills.</small></div>
 <div class="gap">${sel('intensity',effortChoices,c.intensity,'Difficulté de la séance')}<small>Le cycle sur six semaines ajuste la cible à ta progression.</small></div>
 <div class="gap" id="intentBox">${sel('intent',intentOptions,c.intent||'auto','Stimulus du metcon')}<small id="intentHelp"></small></div>
 <div class="gap"><b>Énergie du jour</b>${seg('energy',['Basse','Normale','Haute'],c.energy)}</div>
 <div class="gap">${sel('run',{off:'Désactivée',before:'Avant la séance',after:'Après la séance'},c.run,'Course à pied')}</div>
 <div id="runpanel" class="panel gap" ${c.run==='off'?'hidden':''}><div class="grid">${inp('runMin','Temps max (min)',c.runMin,'min="1" max="120" required')}${inp('meters','Distance (m)',c.meters||'','min="0" max="50000" placeholder="Libre"')}</div>${sw('extra','En supplément',c.extra,'Sinon, la course est incluse dans ta durée.')}</div>
 ${sw('boxSoon','Box demain',c.boxSoon,'Allège le volume et limite la cible à 7/10.')}
 ${db.gear.includes('R')?sw('rope','Corde à sauter',c.rope,'J’ai assez de place aujourd’hui.'):''}
 <details class="gap" ${db.plan?.blocks.some(b=>b.kind==='f')?'open':''}><summary>Finisher <small>En supplément</small></summary>${finFields(db.plan?.blocks.find(b=>b.kind==='f'),true)}<small class="gap">Tu pourras aussi choisir à la fin de la séance.</small></details>
 <details><summary>${I('config')} Options avancées</summary><div class="stack">
 ${sel('target',{auto:'Automatique',...Object.fromEntries(Object.entries(themes).map(([k,v])=>[k,v[0]]))},c.target,'Dominante musculaire')}

 ${sel('format',arrMap(formats),c.format,'Format du WOD')}${sel('method',arrMap(Object.keys(methods)),c.method,'Méthode de musculation')}${inp('rest','Repos entre séries (s)',c.rest,'min="15" max="240" required')}
 <div>${sw('noJump','Sans saut',c.noJump)}${sw('quiet','Mode silencieux',c.quiet,'Sans saut ni bip')}${sw('technical','Mouvements techniques',c.technical)}</div>
 ${sw('fresh','Varier les mouvements',c.fresh!==false,'Évite les exercices d’hier si possible.')}<div><h3>Zones à ménager</h3>${checks('sore',groups,c.sore)}</div>
 <div><h3>Matériel indisponible aujourd’hui</h3>${checks('off',Object.fromEntries(db.gear.map(k=>[k,gear[k]])),c.off)}</div>
 ${sw('remember','Mémoriser mes préférences',false,'Durée, intensité, dominante, formats et repos. Les séances à thème unique restent sur demande.')}
 </div></details><div class="gap">${submit('Générer ma séance','shuffle')}</div></form>`,'Personnaliser');syncSetup();
}
function readConfig(fd){
 const c=defaults();
 for(const k in c)c[k]=Array.isArray(c[k])?fd.getAll(k):typeof c[k]==='boolean'?fd.has(k):typeof c[k]==='number'?Number(fd.get(k)):fd.get(k);
 c.fresh=fd.has('fresh');
 if(c.run==='off')c.extra=false;
 if(['strength','muscle'].includes(c.mode))c.intent='auto';
 if(['wod','cardio','muscle'].includes(c.mode))c.focus='auto';
 if(['complex','skill'].includes(c.focus))c.method='Auto';
 if(c.mode==='auto'&&c.energy===0)c.level=0;
 if(db.readiness?.date===day())c.gentle=db.readiness.sleep===0||db.readiness.drive===0||db.readiness.comfort==='pain';
 const slot=weekSlot(plan()?.c.weekSlot);
 if(slot?.main&&['mix','auto'].includes(c.mode)&&slot.target===c.target)c.weekSlot=slot.key;
 const p=propose(c);
 if(fd.get('finType'))p.blocks.push(finFromForm(p,fd));
 db.plan=p;save();
 if(fd.has('remember')){for(const k of ['mins','mode','intensity','intent','target','format','method','rest','technical','focus'])db.config[k]=c[k];db.config.mode=c.mode==='mix'?'mix':'auto';save()}
 go('plan')
}

// Repères visuels des séances sans charges.
function sessionArt(p){
 if(!specialPlan(p))return '<img class="bell" src="bell.png" alt="">';
 const key=p.routine==='mobility'?'mobility':p.place;
 const shape={
  bike:'<circle cx="87" cy="83" r="20"/><circle cx="87" cy="83" r="5" class="accent52"/><path d="M22 109h36 M78 109h36 M41 109l9-29-12-29 M26 51h24 M50 80l27-19 9 2 7-30 15-6 M86 63 50 80l37 3 M104 109l-6-9 M50 80l-6 10h-8"/><path d="M87 34h9l12-7" class="accent52"/>',
  run:'<circle cx="86" cy="25" r="9"/><path d="M33 53l17-16 20 5-18 25 22 12-10 27 M68 44l13 17 22-11 M52 67l-9 19-25 1"/><path d="M66 107h10 M18 87v-8 M18 66h11" class="accent52"/>',
  mobility:'<circle cx="62" cy="28" r="9"/><path d="M62 50v28 M31 60l16-12h29l18 13 M42 52l-8-16-14-12 M81 52l8-16 14-12 M62 78l-22 8-20 15h83L82 86z M40 87l40 13 M82 87l-40 13"/><path class="accent52" d="M22 111h80"/>',
  home:'<path d="M64 109C41 92 14 69 14 45 14 17 46 12 64 34 82 12 114 17 114 45c0 24-27 47-50 64Z"/><path class="accent52" d="M12 63h31l11-19 14 37 12-23 7 5h29"/>'
 };
 return `<svg class="art52" aria-hidden="true" viewBox="0 0 128 128" fill="none" stroke="currentColor" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round">${shape[key]||shape.home}</svg>`
}
