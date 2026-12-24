const formats=['Auto','EMOM','AMRAP','For Time','Intervals','Tabata','Chipper','Ladder ↑','Ladder ↓','E2MOM','E3MOM','Death By','Buy-in / Buy-out'];
const methods={'Auto':'','Superset':'Enchaîne les mouvements, puis récupère.','Séries classiques':'Termine les séries d’un mouvement avant de passer au suivant.','Tempo':'Descente contrôlée en 3 secondes.','Circuit':'Enchaîne les mouvements à allure régulière.','Pyramide':'Retire une répétition à chaque série. Ajuste la charge si nécessaire.','Drop set':'Dernière série uniquement, baisse la charge et ajoute 4 à 6 reps propres.','Rest-pause':'Dernière série, repose-toi 20 s puis ajoute 2 ou 3 reps si tu as de la marge.','EMOM force':'Une série par minute en alternance. Récupère le temps restant.','Superset ciblé':'Deux mouvements pour le même groupe avant le repos.'};
const themes={upper:['Upper Body',['ch','ba','sh','tr','bi']],lower:['Lower Body',['qu','ha','gl','ca']],full:['Full Body',['gl','sh','ba','qu','ch','co']],core:['Core',['co']],arms:['Arms',['bi','tr','sh']]};
const modes={auto:'Automatique',mix:'Hybride équilibré',muscle:'Musculation seule',strength:'Force seule',wod:'WOD seul',cardio:'Cardio & endurance'};
const defaults=()=>({mins:35,boxSoon:false,intent:'auto',intensity:'auto',focus:'auto',mode:'auto',target:'auto',level:1,energy:1,format:'Auto',method:'Auto',rest:75,run:'off',runMin:8,meters:0,extra:false,rope:false,noJump:false,technical:true,off:[],sore:[],quiet:false});
const init=()=>({name:'Athlète',goal:6,gear:Object.keys(gear).filter(k=>!['W','F'].includes(k)),except:[],liked:[],rare:[],saved:[],history:[],sound:true,config:defaults(),plan:null});
const uniq=a=>[...new Set(a)],cap=(a,l,h)=>Math.max(l,Math.min(h,a)),pick=a=>a[Math.floor(Math.random()*a.length)],clone=x=>JSON.parse(JSON.stringify(x));
const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const plus=(n,s=day())=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return day(d)};
const monday=(s=day())=>plus(-((new Date(s+'T12:00:00').getDay()+6)%7),s);
const recent=(n=7)=>db.history.filter(h=>h.date>=plus(1-n)&&h.date<=day());
const loads=[12.5,15,17.5,20,25], validKg=x=>x>0&&(x<=10||loads.includes(x));
function enabled(e,c){
 return e&&!db.except.includes(e.id)&&[...e.eq.toUpperCase()].every(k=>db.gear.includes(k)&&!c.off.includes(k)&&(k!='R'||c.rope))&&!(e.impact&&(c.noJump||c.quiet))&&!(e.tech&&(!c.technical||c.energy===0))&&!(c.quiet&&/Burpee|Thruster|Clean|Jerk|Snatch/.test(e.name))
}
function involved(e){
 const a=[e.g],n=e.name;
 if(/Push-up|Bench Press|Floor Press|Thruster|Push Press|Devil Press|Burpee/.test(n))a.push('tr','sh');
 if(/Clean|Snatch|Jerk|Devil Press/.test(n))a.push('gl','qu','sh','ha');
 if(/Squat Thrust|Box Jump/.test(n))a.push('qu','ca');
 if(/Row|Curl/.test(n))a.push('bi');
 if(/Squat|Jump|Lunge|Step-|Swing|Deadlift|Thruster|Burpee|Snatch|Clean/.test(n))a.push('gl','qu');
 if(/Swing|Deadlift/.test(n))a.push('ha');
 if(/Walk|Plank|V-up|Sit-up|Bear|Renegade/.test(n))a.push('co');
 if(/Jerk|Snatch|Wall Walk|Handstand/.test(n))a.push('sh');
 return uniq(a)
}
function fatigue(days=7){
 const score=Object.fromEntries(Object.keys(groups).map(g=>[g,0]));
 for(const h of recent(days)){
  let w=(h.rpe||6)/6*(h.date>=plus(-1)?1.5:h.date>=plus(-3)?1:.55)*(h.partial?.6:1);
  for(const g of h.groups)score[g]+=w;
 }
 return score
}
function lastSets(id){
 return db.history.flatMap(h=>h.sets?.[id]?.rows?.length?[{date:h.date,...h.sets[id]}]:[])
}
function move(id,kind,c){
 const e=E(id),st=kind=='s',power=c.mode==='strength';
 let n=e.n,kg=null,why='',adj=cap(c.level+c.energy-2,-1,1);
 if(st){
  if(power&&!e.sec&&!e.tech)n=Math.min(6,n);
  const old=lastSets(id)[0];
  if(old&&e.db){
   const rows=old.rows.filter(r=>validKg(r.kg));
   if(rows.length){
    kg=rows.at(-1).kg;
    const min=Math.min(...rows.map(r=>r.reps)),target=power?6:Math.max(8,e.n),room=old.rir;
    n=target;
    why='Dernière charge saisie';
    if(room!=null&&room>=2&&min>=target&&adj>=0&&old.complete){
     const next=kg<10?Math.min(10,kg+1):loads.find(x=>x>kg);
     if(!e.sec&&min<target+2){n=min+1;why='Une répétition supplémentaire'}
     else if(next&&next/kg<=1.2){kg=next;n=Math.max(4,target-2);why='Palier à tester si le geste reste propre'}
     else {n=target;why='Garde la charge et ralentis la descente'}
    }
    if(room===0||adj<0){n=Math.max(3,Math.min(min,target)-1);why='Volume allégé selon ton ressenti'}
   }
  }
  if(!kg&&adj<0)n=Math.max(2,Math.round(n*.8))
 }else{
  n=Math.max(2,Math.round(n*(1+adj*.18)));
  if(e.sec)n=Math.min(n,40);
  if(e.one)n=Math.min(n,e.sec?15:5);
 }
 return {id,n,kg,why}
}
function selectMoves(kind,gs,count,c,used,reroll,preferred=[]){
 const f=fatigue(), out=[],hist=recent(7).flatMap(h=>h.used||[]),st=kind=='s';
 const yesterday=new Set(c.fresh===false?[]:db.history.filter(h=>h.date===plus(-1)).flatMap(h=>h.used||[]));
 const avail=list.filter(e=>enabled(e,c)&&[st?'s':'m','b'].includes(e.use)&&!c.sore.some(g=>involved(e).includes(g))&&
   !(c.mode==='cardio'&&(e.db||e.eq.includes('K')))&&!(c.method==='Drop set'&&st&&!e.db));
 for(let j=0;j<count;j++){
  const g=gs[j%gs.length], pool=avail.filter(e=>!used.has(e.id)&&!(out.some(m=>E(m.id).tech)&&e.tech)&&(!st||gs.length!==1||e.g===g)&&!(c.mode==='cardio'&&e.eq.includes('K'))&&!(out.some(m=>E(m.id).eq.includes('R'))&&e.eq.includes('R')));
  const anchors=st&&c.role==='s'&&!reroll&&c.method!=='Superset ciblé'?weekSlot(c.weekSlot)?.main:null;
  const score=e=>(anchors?.[j]===e.id&&!db.rare.includes(e.id)&&!yesterday.has(e.id)?480:0)-(yesterday.has(e.id)?(st?135:240):0)+(st?prioritize(e,c,gs,out,reroll):cardioPriority(e,c,out))+(e.g===g?90:gs.includes(e.g)?8:0)+(preferred[j]===e.id&&!db.rare.includes(e.id)?200:0)
   +(st&&c.mode==='strength'&&[0,1,2,3,4,5,8,9,13,16,21,23,25,26,27,30,41,46,50,51,52,56,67,71,75,76,77,79,103,104,105,115,118,119,135].includes(e.id)?31:0)
   +(st&&!reroll?(e.id<=7?48:0)+(hist.includes(e.id)?8:0):0)
   -(hist.includes(e.id)&&!st?25:0)+(db.liked.includes(e.id)?14:0)-(db.rare.includes(e.id)?55:0)
   -Math.min(30,(f[e.g]||0)*6)-(e.tech&&j>0?6:0)+(st&&c.mode==='strength'&&e.db?12:0)
   -(out.some(m=>E(m.id).g===e.g)&&gs.length>1?12:0)+Math.random()*(st&&!reroll?9:30);
  const best=pool.map(e=>[e,score(e)]).sort((a,b)=>b[1]-a[1])[0]?.[0];
  if(!best)break;
  used.add(best.id);out.push(move(best.id,kind,c))
 }
 if(!out.length)throw Error('Aucun mouvement compatible pour ce bloc. Vérifie le matériel, les courbatures et les exclusions.');
 return out
}

const strengthTypes={auto:'Automatique',basic:'Force classique',complex:'Complexe haltères',skill:'Gymnastique / skill'};
const finishers={auto:'Surprise adaptée',mobility:'Mobilité',stretch:'Étirements',cardio:'Cardio',muscle:'Musculation',core:'Abdos et gainage',arms:'Bras',grip:'Grip',body:'Poids du corps',run:'Course',easy:'Récupération'};
const targets={auto:'Automatique',...Object.fromEntries(Object.entries(themes).map(([k,v])=>[k,v[0]]))};
const resistance=b=>['s','a'].includes(b.kind);
const coreBlock=b=>['s','a','m'].includes(b.kind);
const eligible=(e,c)=>enabled(e,c)&&!c.sore.some(g=>involved(e).includes(g));
const canRun=c=>!(c.quiet||c.noJump||c.sore.some(g=>['gl','qu','ha','ca','en'].includes(g)));
const total=p=>p.blocks.reduce((v,b)=>v+b.mins,0);
const coreTime=p=>p.blocks.reduce((v,b)=>v+(b.kind==='f'||(b.kind==='r'&&p.c.extra)?0:b.mins),0);
let nextUid=0;
function identify(b){b.uid='u'+Date.now().toString(36)+'_'+(++nextUid);return b}
function transition(mins=1){return identify({kind:'t',title:'Transition',mins,moves:[],note:'Prépare le matériel du bloc suivant.'})}
function split(n){
 const anchors=[[10,3,3,2],[15,5,5,3],[20,6,7,5],[25,8,9,6],[30,10,11,7],[35,12,13,8],[40,14,15,9],[45,15,18,10],[60,20,22,15],[120,40,44,32]];
 const i=anchors.findIndex(a=>a[0]>=n),[lo,s,m]=anchors[Math.max(0,i-1)],hi=anchors[i],frac=(n-lo)/(hi[0]-lo||1);
 const first=Math.round(s+(hi[1]-s)*frac),mid=Math.round(m+(hi[2]-m)*frac),gap=n>=90?4:n>=55?3:2;
 return [first,Math.floor(gap/2),mid,Math.ceil(gap/2),n-first-mid-gap]
}
function focusOptions(c,used){
 const clear=id=>eligible(E(id),c)&&!used.has(id);
 const complex=[[176,2,45],[103,176,2],[176,2,180],[103,176,45]].filter(seq=>seq.every(clear));
 const skill=[52,53,54,51,50,55,135,136,154,28,24].filter(clear);
 return {complex,skill}
}
function strength(kind,mins,ctx){
 const {c,used,reroll,g,target}=ctx,accessory=kind==='a',power=!accessory&&c.mode!=='muscle';
 const {complex,skill}=focusOptions(c,used);
 let focus=power?(c.focus||'auto'):'basic';
 if(focus==='auto')focus='basic';
 let method=!accessory&&c.method!=='Auto'?c.method:power?'Séries classiques':mins>=5?'Superset':'Circuit';
 let moves,rest=c.rest,rounds;
 if(focus==='complex'||focus==='skill'){
  if(!c.technical||!c.energy)throw Error('Active les mouvements techniques avec une énergie normale ou haute pour ce choix.');
  if(!focusOptions(c,used)[focus].length)throw Error('Aucun enchaînement compatible avec les mouvements et le matériel disponibles. Essaie la force classique.');
  const skillTarget=skill.filter(id=>target==='core'?E(id).g==='co':id<55);
  const ids=focus==='complex'?pick(complex):[pick(skillTarget.length?skillTarget:skill)];
  moves=ids.map(id=>{used.add(id);return {id,n:focus==='complex'?2:E(id).sec?15:Math.min(4,E(id).n),kg:null,why:''}});
  method=focus==='complex'?'Complexe haltères':'Skill';
 }else{
  const cnt=power?(mins<10?1:mins<24?2:mins<40?3:4):(mins<4?1:mins<11?2:mins<20?3:4);
  const local={...c,method,role:kind,zone:target,mode:power?'strength':'muscle'};
  let gs=g.slice();
  if(accessory)gs=gs.filter(x=>!ctx.worked?.includes(x)).concat(gs.filter(x=>ctx.worked?.includes(x)));
  if(target==='full'&&cnt>=2){
   const lower=x=>['qu','ha','gl'].includes(x);
   const idx=gs.findIndex(x=>lower(x)!==lower(gs[0]));
   if(idx>1)gs.splice(1,0,gs.splice(idx,1)[0])
  }
  if(!gs.length)throw Error('Choisis une autre dominante musculaire.');
  moves=selectMoves('s',method==='Superset ciblé'?[gs[0]]:gs,cnt,local,used,reroll||accessory);
  moves.forEach(m=>scaleLift(m,kind,c));
  if(moves.length===1&&method.startsWith('Superset'))method='Séries classiques';
  if(accessory)rest=Math.min(45,rest);
  if(method==='EMOM force'){
   rest=0;rounds=Math.ceil(mins/moves.length);
   for(const m of moves)m.n=Math.min(m.n,E(m.id).sec?25:E(m.id).one?4:7)
  }
 }
 if(!rounds){
  const sec=moves.reduce((a,m)=>a+(E(m.id).one?2:1)*(E(m.id).sec?m.n:m.n*(method==='Tempo'?5:3))+6,0);
  rounds=cap(Math.floor((mins*60+rest)/(sec+rest*(method==='Séries classiques'?moves.length:1))),1,mins<15?5:12)
 }
 const note=focus==='complex'?'Enchaîne les mouvements dans l’ordre avec la même paire, puis récupère.':focus==='skill'?'Répète le geste avec contrôle, puis récupère entre les séries.':methods[method];
 const block=identify({kind,title:accessory?'Renfo':power?'Force':'Musculation',mins,method,focus,rest,rounds,moves,note});
 setPacing(block,c);recoveryDose(block,c);return block
}
function metcon(mins,ctx){
 const {c,g,used,reroll,target}=ctx;
 const first=!db.history.length&&!reroll&&c.mode==='auto'&&c.target==='auto'&&c.format==='Auto';
 let fmt=chooseFormat(c,mins,first);
 if(c.format==='Auto'&&ctx.strictTime&&mins%(intervalsInMinutes[fmt]||1))fmt='AMRAP';
 const cnt=fmt==='Death By'?1:fmt==='Chipper'?cap(Math.round(mins/3),3,8):fmt==='E2MOM'?2:fmt==='Buy-in / Buy-out'?5:mins>20&&fmt!=='E3MOM'?4:3;
 const gs=c.mode==='cardio'?['en','en','co','en']:['en',target==='core'?'en':'co',g[2]||g[0],g[1]||'en','gl'];
 const moves=selectMoves('m',gs,['EMOM','Intervals'].includes(fmt)?Math.min(cnt,mins):fmt==='Tabata'?Math.min(cnt,2*mins):cnt,{...c,zone:target,actualIntent:inferIntent(c,fmt,mins)},used,reroll,first&&c.intent==='auto'?[157,132,45]:[]);
 if(first&&moves[1]?.id===132&&c.energy===1&&c.level===1)moves[1].n=10;
 if(fmt==='Chipper')moves.forEach(m=>m.n*=cap(Math.floor(mins/moves.length),1,E(m.id).tech||E(m.id).impact?2:4));
 if(fmt==='Death By'||fmt.startsWith('Ladder'))moves.forEach(m=>m.n=E(m.id).sec?(fmt==='Ladder ↓'?25:10):fmt==='Ladder ↓'?10:2);
 if(fmt==='Buy-in / Buy-out'&&moves.length<3)throw Error('Choisis au moins trois mouvements disponibles pour ce format.');
 const block=identify({kind:'m',title:fmt,mins,moves,rounds:Math.max(1,Math.floor(mins/(moves.length*.9))),level:cap(c.energy+c.level-1,0,2)});
 adaptWithStyle(block,c);return block
}
function contextFor(c,target,used=new Set(),reroll=false){
 const f=fatigue();
 const g=themes[target][1].filter(x=>!c.sore.includes(x)).sort((a,b)=>f[a]-f[b]);
 return {c,used,g,target,reroll}
}
function propose(config){
 const c=setDifficulty({...defaults(),...clone(config)});
 if(c.run!=='off'&&!canRun(c))throw Error('La course est incompatible avec les restrictions du jour.');
 const run=c.run==='off'?0:c.runMin,left=c.mins-(c.extra?0:run);
 if(left<10)throw Error('Prévois au moins 10 min hors course ou ajoute la course en supplément.');
 const home=db.history.filter(h=>!h.box&&!h.partial&&!h.plan?.routine).length,f=fatigue(),options=['upper','lower','full'],rotation=options[home%3];
 const rank=k=>themes[k][1].reduce((a,g)=>a+f[g]+(c.sore.includes(g)?8:0),0)/themes[k][1].length-(k===rotation?.65:0);
 const target=c.target==='auto'?(c.focus==='complex'?'full':c.focus==='skill'?'upper':options.sort((a,b)=>rank(a)-rank(b))[0]):c.target;
 const ctx=contextFor(c,target),onlyS=['strength','muscle'].includes(c.mode),onlyM=['wod','cardio'].includes(c.mode);
 const blocks=[],running=identify({kind:'r',title:c.meters?'Run · '+c.meters+' m':'Run',mins:run,moves:[],note:c.meters?'Distance cible, dans la limite du chrono.':'Course à allure libre.'});
 if(c.run==='before')blocks.push(running);
 if(onlyS)blocks.push(strength('s',left,ctx));
 else if(onlyM){
  const block=metcon(left,ctx),extra=suggestIntervalDuration(block);
  blocks.push(block);
  if(extra)blocks.push(identify({kind:'x',mins:extra,title:'Récupération',note:'Ralentis progressivement après les intervalles.',moves:[]}))
 }
 else{
  const [s,t,m,u,a]=split(left),force=strength('s',s,ctx);
  ctx.worked=force.moves.map(m=>E(m.id).g);
  const conditioning=metcon(m,ctx),extra=suggestIntervalDuration(conditioning);
  blocks.push(force,transition(t),conditioning,transition(u),strength('a',a+extra,ctx))
 }
 if(c.run==='after')blocks.push(running);
 const busy=Object.keys(f).filter(k=>f[k]>=1.4&&k!=='en').sort((a,b)=>f[b]-f[a]).slice(0,3).map(k=>groups[k].toLowerCase());
 let reason=c.target!=='auto'?'Dominante choisie pour cette séance.':recent().length?'Priorité ajustée aux zones travaillées ces sept derniers jours, box comprise.':'Première séance du cycle. Tes résultats serviront à ajuster tes prochaines charges.';
 const slot=weekSlot(c.weekSlot);
 if(slot?.main)reason=slot.focus+'. '+weeks[c.week-1].copy;
 if(c.boxSoon)reason+=' Volume réduit avant ta séance en box.';
 if(busy.length)reason+=' Zones récemment sollicitées · '+busy.join(', ')+'.';
 return {day:day(),title:slot?.main&&!onlyS&&!onlyM?slot.name:onlyM?(c.mode==='cardio'?'Cardio & Engine':blocks.find(b=>b.kind==='m').title):themes[target][0]+(onlyS?'':' & Engine'),target,reason,c,blocks}
}
const specialMoves={mobility:[184,185,186,187,195],stretch:[188,189,190,191,194],easy:[192,193],grip:[151,152,150]};
function finisherPool(type,c,target){
 const ids=specialMoves[type];
 const zone=target==='auto'?null:themes[target]?.[1];
 return list.filter(e=>eligible(e,c)&&(ids?ids.includes(e.id):e.use!=='f'&&({
  cardio:e.g==='en'&&!e.db&&!e.tech,
  core:e.g==='co'&&!e.tech,
  arms:['bi','tr'].includes(e.g),
  body:!e.eq&&!e.tech,
  muscle:e.use!=='m'&&!e.tech&&(!zone||zone.includes(e.g))
 })[type]))
}
function makeFinisher(p,type,mins,target='auto'){
 if(type==='auto')type=pick((p.c.energy===0?['easy','mobility','stretch']:['core','mobility','cardio','stretch','muscle','body']).filter(k=>finisherPool(k,p.c,target).length));
 const run=type==='run';
 if(run&&!canRun(p.c))throw Error('La course est désactivée pour ces contraintes.');
 const pool=finisherPool(type,p.c,target),used=new Set(p.blocks.flatMap(b=>b.moves.map(m=>m.id)));
 const score=e=>Math.random()+(!used.has(e.id)?2:0)+(db.liked.includes(e.id)?.35:0)-(db.rare.includes(e.id)?1:0);
 const moves=pool.map(e=>[e,score(e)]).sort((a,b)=>b[1]-a[1]).slice(0,Math.min(mins,mins<5?2:3)).map(([e])=>({id:e.id,n:1,kg:null,seconds:true}));
 if(!run&&!moves.length)throw Error('Aucun exercice disponible pour ce finisher avec tes contraintes. Choisis une autre option.');
 const on=['easy','mobility','stretch'].includes(type)?50:['grip','muscle','arms','core'].includes(type)?30:40;
 moves.forEach(m=>m.n=on);
 return identify({kind:'f',title:finishers[type],type,target,mins,moves,on,note:run?'Course libre, dans la limite du chrono.':`Alterne les exercices, un par minute. ${on} s d’effort et ${60-on} s pour changer. À mi-temps, change de côté si nécessaire.`})
}

function details(b){
 if(b.pairPace&&b.paced)return b.rounds+(b.rounds===1?' tour':' tours')+' · départ toutes les '+(b.mins%b.rounds?Math.round(b.mins*60/b.rounds)+' s':b.mins/b.rounds+' min');
 if(b.paced){
  const span=b.mins*60/(b.rounds*b.moves.length);
  return b.rounds+(b.rounds===1?' série':' séries')+' par mouvement · départ toutes les '+(Number.isInteger(span)?'':'≈ ')+Math.round(span)+' s'
 }
 if(intervalLength(b)&&b.goalWork){
  const len=intervalLength(b);
  return b.rounds+' intervalles de '+len/60+' min · '+(len===60?'un mouvement par minute en alternance.':'tous les mouvements à chaque départ.')
 }
 if(resistance(b)){
  if(b.method==='EMOM force')return 'Une série par minute, en alternant les mouvements.';
  const count=b.rounds+(b.rounds>1?' séries':' série');
  const label=b.method==='Séries classiques'?count+(b.moves.length>1?' par mouvement':''):count+' · '+b.method;
  return label+(b.rest?' · Repos '+b.rest+' s':' · Sans repos imposé')
 }
 if(b.kind!=='m')return b.note;
 return ({EMOM:'Un mouvement par minute, en boucle. Récupère le temps restant.',AMRAP:'Cumule les tours complets et les reps restantes.',Intervals:'Alterne les exercices. '+[30,40,45][b.level]+' s d’effort par minute, puis repos.',Tabata:'Alterne les mouvements, 20 s d’effort et 10 s de repos. Pause de 1 min après 8 efforts.',Chipper:'Un passage dans l’ordre, dans la limite du chrono.','For Time':b.rounds+' tour(s) à terminer avant la fin du chrono.','E2MOM':'Reprends la liste toutes les 2 min.','E3MOM':'Reprends la liste toutes les 3 min.','Ladder ↑':'Ajoute 2 reps ou 5 s par tour terminé.','Ladder ↓':'Retire 2 reps ou 5 s par tour, minimum 2 reps ou 5 s.','Death By':'Ajoute 1 rep ou 5 s par minute. Arrête le bloc dès que la minute ne suffit plus.','Buy-in / Buy-out':'Premier exercice une fois, '+b.rounds+' tour(s) des mouvements centraux, dernier exercice une fois.'})[b.title]
}
function phase(b,t,rounds=0){
 const left=b.mins*60-t;
 let span=b.mins*60,idx=0,labels=details(b),pause=false,sec=left,all=true,delta=0;
 if(b.paced){
  const x=strengthAt(b,t);
  return {sec:x.sec,all:!!b.pairPace,idx:x.idx,pause:false,labels:'Série '+x.round+' / '+b.rounds,delta:0,left}
 }
 const name=(b.kind==='f'||b.guided)&&b.moves.length?'Intervals':resistance(b)&&b.method==='EMOM force'?'EMOM':b.title;
 if(['EMOM','Death By','Intervals','E2MOM','E3MOM','Tabata'].includes(name)){
  span=name==='Tabata'?30:name==='E2MOM'?120:name==='E3MOM'?180:60;
  const r=Math.floor(t/span);
  sec=span-t%span;
  labels='Minute '+(Math.floor(t/60)+1)+' / '+b.mins;
  if(intervalLength(b)&&b.goalWork)labels='Tour '+(r+1)+' / '+b.rounds;
  all=span>=120;idx=all?0:r%Math.max(1,b.moves.length);
  if(name==='Death By')delta=r;
  if(name==='Tabata'||name==='Intervals'){
   const tab=name==='Tabata',long=tab&&t%300>=240,on=tab?20:b.on||[30,40,45][b.level],cycle=tab?Math.floor(t/300)*8+Math.min(8,Math.floor(t%300/30)):r;
   pause=long||t%span>=on;
   sec=long?300-t%300:pause?sec:on-t%span;
   idx=(cycle+(pause&&!long?1:0))%b.moves.length
  }
  sec=Math.min(left,sec)
 }
 if(name.startsWith('Ladder'))delta=rounds*(name.includes('↑')?2:-2);
 return {sec,all,idx,pause,labels,delta,left}
}

function stimulus(b,c){
 if(b.guided)return b.stim;
 if(b.kind==='m'&&intentions[b.intent])return metconStimulus(b);
 if(b.pairPace&&b.paced)return 'Complete the sequence at each start. Leave about '+rirGoal(c)+(rirGoal(c)===1?' rep':' reps')+' in reserve and recover until the next round.';
 if(b.paced)return 'Build strength with consistent sets. Start on each signal, keep about '+rirGoal(c)+(rirGoal(c)===1?' rep':' reps')+' in reserve and use the remaining time to recover.';
 if(intervalLength(b)&&b.goalWork)return 'Aim for about '+b.goalWork+' seconds of work and '+(intervalLength(b)-b.goalWork)+' seconds of rest. Keep the same pace across all intervals. Record your actual rest to adjust the next session.';
 const pace=['easy','steady','hard but repeatable'][cap((c.energy??1)+(c.level??1)-1,0,2)];
 if(b.kind==='s'&&b.focus==='complex')return 'Build power and coordination. Use one pair you can move smoothly through the whole sequence. Aim for the same speed on the last round as on the first.';
 if(b.kind==='s'&&b.focus==='skill')return 'Practice body control. Keep each attempt short, reset between sets and finish while you can still hold the same position.';
 if(b.kind==='s'&&b.moves.every(m=>E(m.id).sec))return 'Build isometric strength. Make every hold look the same and leave a few seconds in reserve.';
 if(b.kind==='s'&&b.title!=='Musculation')return `Build strength with ${E(b.moves[0].id).name}. Keep ${c.energy===0?'three':'one or two'} clean reps in reserve. ${b.method==='EMOM force'?'Finish early enough to reset each minute.':'Use the rest to repeat the same range and speed on every set.'}`;
 if(resistance(b)){
  const area={ch:'chest',ba:'back',sh:'shoulders',bi:'biceps',tr:'triceps',qu:'quads',ha:'hamstrings',gl:'glutes',ca:'calves',co:'core'};
  const names=uniq(b.moves.map(m=>area[E(m.id).g]).filter(Boolean));
  const target=names.length?' in your '+new Intl.ListFormat('en').format(names):'';
  if(b.moves.every(m=>E(m.id).sec))return 'Build stability'+target+'. Keep breathing steadily and hold the same position until the end of each interval.';
  return 'Build muscular endurance'+target+'. Control the lowering phase. Finish each set with '+(c.rpeGoal?rirGoal(c):2)+' good '+(c.rpeGoal===9?'rep':'reps')+' left.';
 }
 if(b.kind==='r'||b.type==='run')return 'Build aerobic endurance. Settle into a conversational pace and keep your stride relaxed through the final minute.';
 if(b.kind==='f')return ({
  mobility:'Explore your range of motion. Move slowly in both directions and finish each interval with the same control.',
  stretch:'Release tension. Hold a comfortable position, breathe easily and give both sides equal time.',
  easy:'Wind down. Ease into a relaxed rhythm and let each breath settle before the next interval.',
  grip:'Build grip endurance. Keep the weight still and your posture tall. End each hold before your fingers start to open.',
  core:'Build trunk stability. Keep your ribs and pelvis steady while breathing through every rep.',
  arms:'Accumulate controlled arm work. Keep your elbows steady and maintain the same range through the final interval.',
  cardio:'Sustain a brisk pace. Match the first interval’s output in the last one and recover on each break.',
  muscle:'Add targeted volume. Choose a load you can control for the full interval and keep the last rep smooth.',
  body:'Build bodyweight endurance. Move continuously at a repeatable pace and keep the last interval as clean as the first.'
 })[b.type];
 if(b.kind==='m'){
  const intro=`Build conditioning at ${pace==='easy'?'an':'a'} ${pace} pace. `;
  return intro+({
   EMOM:'Finish each task in about 35–45 seconds. Adjust reps to leave at least 15 seconds to reset.',
   AMRAP:'Pick a sustainable opening round. Keep breaks short and aim for even splits through the final minute.',
   'For Time':'Break up long sets before you slow down. Finish inside the cap with enough left for a strong last round.',
   Intervals:'Use the full work interval. Match your first rep count on the final repeat of each movement.',
   Tabata:'Move for all 20 seconds. Pick an opening rep count you can repeat after each 10-second break.',
   Chipper:'Split larger sets early and move straight to the next task. Aim to finish the list inside the cap.',
   'E2MOM':'Complete the list with about 30 seconds to reset. Match that split every two minutes.',
   'E3MOM':'Keep the first minute controlled and leave about 45 seconds to reset before each repeat.',
   'Death By':'Start each minute calmly. Keep the same cadence as the target rises and stop at the first missed minute.',
   'Ladder ↑':'Save energy on the short sets. Keep breaks brief as the rounds grow.',
   'Ladder ↓':'Split the opening sets if needed. Move faster as the sets get shorter.',
   'Buy-in / Buy-out':'Ease through the opening task. Keep the middle rounds even and save a final push for the closing task.'
  })[b.title]
 }
 return b.kind==='t'?'Reset your breathing and set up for the next block.':b.title==='Échauffement'?'Gradually raise your pace and rehearse the first movement with a light load.':'Ease the pace until breathing feels relaxed.'
}
