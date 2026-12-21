const formats=['Auto','EMOM','AMRAP','For Time','Intervals','Tabata','Chipper','Ladder ↑','Ladder ↓','E2MOM','E3MOM','Death By','Buy-in / Buy-out'];
const methods={'Auto':'','Superset':'Enchaîne les mouvements, puis récupère.','Séries classiques':'Termine les séries d’un mouvement avant de passer au suivant.','Tempo':'Descente contrôlée en 3 secondes.','Circuit':'Enchaîne les mouvements à allure régulière.','Pyramide':'Retire une répétition à chaque série. Ajuste la charge si nécessaire.','Drop set':'Dernière série uniquement, baisse la charge et ajoute 4 à 6 reps propres.','Rest-pause':'Dernière série, repose-toi 20 s puis ajoute 2 ou 3 reps si tu as de la marge.','EMOM force':'Une série par minute en alternance. Récupère le temps restant.','Superset ciblé':'Deux mouvements pour le même groupe avant le repos.'};
const themes={upper:['Upper Body',['ch','ba','sh','tr','bi']],lower:['Lower Body',['qu','ha','gl','ca']],full:['Full Body',['gl','sh','ba','qu','ch','co']],core:['Core',['co']],arms:['Arms',['bi','tr','sh']]};
const modes={auto:'Automatique',mix:'Hybride équilibré',muscle:'Musculation seule',strength:'Force seule',wod:'WOD seul',cardio:'Cardio & endurance'};
const defaults=()=>({mins:35,mode:'auto',target:'auto',level:1,energy:1,format:'Auto',method:'Auto',rest:75,run:'off',runMin:8,meters:0,extra:false,rope:false,noJump:false,technical:true,off:[],sore:[],quiet:false});
const init=()=>({name:'Mathieu',goal:3,gear:Object.keys(gear).filter(k=>!['W','F'].includes(k)),except:[],liked:[],rare:[],saved:[],history:[],sound:true,config:defaults(),plan:null});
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
 const avail=list.filter(e=>enabled(e,c)&&e.use!==(st?'m':'s')&&!c.sore.some(g=>involved(e).includes(g))&&
   !(c.mode==='cardio'&&(e.db||e.eq.includes('K')))&&!(c.method==='Drop set'&&st&&!e.db));
 for(let j=0;j<count;j++){
  const g=gs[j%gs.length], pool=avail.filter(e=>!used.has(e.id)&&!(out.some(m=>E(m.id).tech)&&e.tech)&&(!st||gs.length!==1||e.g===g)&&!(c.mode==='cardio'&&e.eq.includes('K'))&&!(out.some(m=>E(m.id).eq.includes('R'))&&e.eq.includes('R')));
  const score=e=>(e.g===g?90:gs.includes(e.g)?8:0)+(preferred[j]===e.id&&!db.rare.includes(e.id)?200:0)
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
function propose(c,previous=null,part=''){
 c=clone(c);
 if(c.run!=='off'&&(c.quiet||c.noJump||c.sore.some(g=>['gl','qu','ha','ca'].includes(g))))throw Error('La course est incompatible avec les restrictions du jour. Désactive-la pour continuer.');
 const run=c.run==='off'?0:c.runMin;
 const left=c.mins-(c.extra?0:run);
 if(left<10)throw Error('Prévois au moins 10 min pour la séance hors course ou ajoute la course en supplément.');
 const home=db.history.filter(h=>!h.box&&!h.partial).length, f=fatigue();
 let options=['upper','lower','full'];
 const rotation=options[home%3];
 const rank=k=>themes[k][1].reduce((a,g)=>a+f[g]+(c.sore.includes(g)?8:0),0)/themes[k][1].length-(k===rotation?.65:0);
 let target=c.target==='auto'?options.sort((a,b)=>rank(a)-rank(b))[0]:c.target;
 let [title,g]=themes[target];g=g.filter(x=>!c.sore.includes(x)).slice().sort((a,b)=>f[a]-f[b]);
 if(!g.length&&!['wod','cardio'].includes(c.mode))throw Error('Cette zone est exclue aujourd’hui. Essaie une autre dominante.');
 const onlyS=['strength','muscle'].includes(c.mode),onlyM=['wod','cardio'].includes(c.mode),gap=onlyS||onlyM?0:left<23?1:2;
 const ratio=c.mode==='auto'?[.54,.63,.43,.55][home%4]:.5;
 const st=onlyS?left:onlyM?0:Math.round((left-gap)*ratio),met=left-st-gap;
 const keep=k=>previous?.blocks.find(b=>b.kind===k&&(b.lock||(part&&part!==k)));
 const used=new Set(['s','m'].flatMap(k=>keep(k)?.moves.map(m=>m.id)||[]));
 const blocks=[],running={kind:'r',title:c.meters?'Run · '+c.meters+' m':'Run',mins:run,moves:[],note:c.meters?'Distance cible, dans la limite du chrono.':'Course à allure libre.'};
 if(c.run==='before')blocks.push(running);
 if(st){
  if(keep('s'))blocks.push(clone(keep('s')));
  else{
   let method=c.method==='Auto'?(c.mode==='strength'?'Séries classiques':st>25?'Circuit':'Superset'):c.method;
   const cnt=st<8?1:st<23?2:st<36?3:st<50?4:6;
   if(target==='full'&&cnt>=2){
    let idx=g.findIndex(x=>['qu','ha','gl'].includes(x)!==['qu','ha','gl'].includes(g[0]));
    if(idx>1)g.splice(1,0,g.splice(idx,1)[0])
   }
   const moves=selectMoves('s',method==='Superset ciblé'?[g[0]]:g,cnt,c,used,!!previous);
   if(moves.length===1&&method.startsWith('Superset'))method='Séries classiques';
   const rest=method==='EMOM force'?0:c.rest;
   const classic=method==='Séries classiques';
   let rounds=method==='EMOM force'?Math.ceil(st/moves.length):cap(Math.floor((st*60+rest)/(moves.length*(method==='Tempo'?78:65)+rest*(classic?moves.length:1))),1,st<25?4:6);
   if(method==='EMOM force')for(const m of moves)m.n=Math.min(m.n,E(m.id).sec?25:E(m.id).one?4:7);
   blocks.push({kind:'s',title:c.mode==='strength'?'Force':'Strength',mins:st,method,rest,rounds,moves,note:methods[method]})
  }
 }
 if(gap)blocks.push({kind:'t',title:'Transition',mins:gap,moves:[],note:'Prépare le matériel du bloc suivant.'});
 if(met){
  if(keep('m'))blocks.push(clone(keep('m')));
  else{
   const first=!db.history.length&&!previous&&c.mode==='auto'&&c.target==='auto'&&c.format==='Auto';
   const fmt=c.format!=='Auto'?c.format:first?'EMOM':pick(met<8?['AMRAP','EMOM','Intervals']:['EMOM','AMRAP','For Time','Intervals','Ladder ↑','Chipper','E2MOM'].filter(x=>x!==db.history[0]?.plan?.blocks.find(b=>b.kind==='m')?.title));
   const cnt=fmt==='Death By'?1:fmt==='Chipper'?cap(Math.round(met/3),3,8):fmt.startsWith('E2')?2:fmt==='Buy-in / Buy-out'?5:met>20&&!fmt.startsWith('E3')?4:3;
   let gs=c.mode==='cardio'?['en','en','co','en']:['en',target==='core'?'en':'co',g[2]||g[0],g[1]||'en','gl'];
   const moves=selectMoves('m',gs,cnt,c,used,!!previous,first?[157,132,45]:[]);
   if(first&&moves[1]?.id===132&&c.energy===1&&c.level===1)moves[1].n=10;
   if(fmt==='Chipper')moves.forEach(m=>m.n*=cap(Math.floor(met/moves.length),1,E(m.id).tech||E(m.id).impact?2:4));
   if(fmt==='Death By'||fmt.startsWith('Ladder'))moves.forEach(m=>m.n=E(m.id).sec?(fmt==='Ladder ↓'?25:10):fmt==='Ladder ↓'?10:2);
   if(fmt==='Buy-in / Buy-out'&&moves.length<3)throw Error('Choisis au moins trois mouvements disponibles pour ce format.');
   blocks.push({kind:'m',title:fmt,mins:met,moves,rounds:Math.max(1,Math.floor(met/(moves.length*.9))),level:cap(c.energy+c.level-1,0,2)})
  }
 }
 if(c.run==='after')blocks.push(running);
 const busy=Object.keys(f).filter(k=>f[k]>=1.4&&k!=='en').sort((a,b)=>f[b]-f[a]).slice(0,3).map(k=>groups[k].toLowerCase());
 const chosen=blocks.find(b=>b.kind==='s')?.moves.map(m=>groups[E(m.id).g].toLowerCase());
 let reason=c.target!=='auto'?'Dominante choisie pour cette séance.':recent().length?'Priorité ajustée aux zones travaillées ces sept derniers jours, box comprise.':'Première séance du cycle. Tes résultats serviront à ajuster tes prochaines charges.';
 if(chosen)reason+=' Le renforcement cible '+uniq(chosen).join(', ')+'.';
 if(busy.length)reason+=' Zones récemment sollicitées · '+busy.join(', ')+'.';
 return {day:day(),title:onlyM?(c.mode==='cardio'?'Cardio & Engine':blocks.find(b=>b.kind==='m').title):title+(onlyS?'':' & Engine'),target,reason,c,blocks}
}
const total=p=>p.blocks.reduce((v,b)=>v+b.mins,0);
function details(b){
 if(b.kind==='s')return b.method==='EMOM force'?'Alterne les exercices à chaque minute.':b.rounds+' série'+(b.rounds>1?'s':'')+' · '+b.method+' · Repos '+b.rest+' s';
 if(b.kind!=='m')return b.note;
 return ({EMOM:'Un mouvement par minute, en boucle. Récupère le temps restant.',AMRAP:'Cumule les tours complets et les reps restantes.',Intervals:'Alterne les exercices. '+[30,40,45][b.level]+' s d’effort par minute, puis repos.',Tabata:'Alterne les mouvements, 20 s d’effort et 10 s de repos. Pause de 1 min après 8 efforts.',Chipper:'Un passage dans l’ordre, dans la limite du chrono.','For Time':b.rounds+' tour(s) à terminer avant la fin du chrono.','E2MOM':'Reprends la liste toutes les 2 min.','E3MOM':'Reprends la liste toutes les 3 min.','Ladder ↑':'Ajoute 2 reps ou 5 s par tour terminé.','Ladder ↓':'Retire 2 reps ou 5 s par tour, minimum 2 reps ou 5 s.','Death By':'Ajoute 1 rep ou 5 s par minute. Arrête le bloc dès que la minute ne suffit plus.','Buy-in / Buy-out':'Premier exercice une fois, '+b.rounds+' tour(s) des mouvements centraux, dernier exercice une fois.'})[b.title]
}
function phase(b,t,rounds=0){
 const left=b.mins*60-t;
 let span=b.mins*60,idx=0,labels=details(b),pause=false,sec=left,all=true,delta=0;
 const name=b.kind==='s'&&b.method==='EMOM force'?'EMOM':b.title;
 if(['EMOM','Death By','Intervals','E2MOM','E3MOM','Tabata'].includes(name)){
  span=name==='Tabata'?30:name==='E2MOM'?120:name==='E3MOM'?180:60;
  const r=Math.floor(t/span);
  sec=span-t%span;
  labels='Minute '+(Math.floor(t/60)+1)+' / '+b.mins;
  all=span>=120;idx=all?0:r%Math.max(1,b.moves.length);
  if(name==='Death By')delta=r;
  if(name==='Tabata'||name==='Intervals'){
   const tab=name==='Tabata',long=tab&&t%300>=240,on=tab?20:[30,40,45][b.level],cycle=tab?Math.floor(t/300)*8+Math.min(8,Math.floor(t%300/30)):r;
   pause=long||t%span>=on;
   sec=long?300-t%300:pause?sec:on-t%span;
   idx=(cycle+(pause&&!long?1:0))%b.moves.length
  }
  sec=Math.min(left,sec)
 }
 if(name.startsWith('Ladder'))delta=rounds*(name.includes('↑')?2:-2);
 return {sec,all,idx,pause,labels,delta,left}
}
