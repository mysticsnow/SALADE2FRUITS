
// Estimations de programmation, à réviser avec les chronos et les scores.
const intentions={
 auto:['Automatique'],
 sprint:['Sprint','Work fast in short bursts. Keep your transitions sharp and stop accelerating if form slips.','Départs rapides. Garde des séries courtes et propres.','Vitesse de transition'],
 threshold:['Threshold','Hold a challenging pace that you can repeat. Make your last round as steady as the first.','Pars légèrement en retrait. Fractionne avant de ralentir.','Souffle et régularité'],
 engine:['Engine','Settle into a smooth rhythm and keep moving. Leave enough in the tank to finish evenly.','Reste régulier. Utilise de petites pauses planifiées.','Endurance'],
 endurance:['Muscular Endurance','Use repeatable sets and keep the same range of motion as fatigue builds.','Fractionne en deux séries si nécessaire. Évite l’échec musculaire.','Endurance musculaire'],
 power:['Power','Prioritize crisp, explosive reps. Reset between efforts and stop a set if speed drops.','Privilégie la vitesse du geste. Laisse la charge baisser si nécessaire.','Qualité explosive'],
 intervals:['Intervals','Repeat the same output each round. Recover before the next start.','Reproduis le même temps à chaque tour. Mesure ton repos.','Récupération entre les efforts'],
 grinder:['Grinder','Choose a manageable load and keep moving through deliberate, consistent sets.','Petites séries régulières. Prépare le matériel avant le départ.','Prise et endurance musculaire']
};
const intentOptions=Object.fromEntries(Object.entries(intentions).map(([k,a])=>[k,a[0]]));
function chooseFormat(c,mins,first){
 if(c.format!=='Auto')return c.format;
 const planned={sprint:mins<=6?'AMRAP':'Intervals',threshold:'AMRAP',engine:'AMRAP',power:'Intervals',endurance:'For Time',intervals:mins>=6?'E2MOM':'EMOM',grinder:'Chipper'};
 if(planned[c.intent])return planned[c.intent];
 if(c.light)return mins>=6?'EMOM':'Intervals';
 if(first)return 'EMOM';
 const options=mins<8?['AMRAP','EMOM','Intervals']:['EMOM','AMRAP','For Time','Intervals','Ladder ↑','Chipper','E2MOM'];
 const last=db.history.find(h=>h.plan)?.plan.blocks.find(b=>b.kind==='m')?.title;
 return pick(options.filter(x=>x!==last))
}
function inferIntent(c,fmt,mins){
 if(intentions[c.intent]&&c.intent!=='auto')return c.intent;
 if(c.light||c.mode==='cardio')return 'engine';
 if(fmt==='Intervals')return c.week===4?'power':'intervals';
 if(fmt==='Tabata'||fmt==='Death By')return 'sprint';
 if(['EMOM','E2MOM','E3MOM'].includes(fmt))return 'intervals';
 if(mins<=6)return 'sprint';
 if(fmt==='Chipper')return mins>10?'grinder':'endurance';
 if(fmt==='For Time')return 'endurance';
 return mins>=16?'engine':'threshold'
}
function cardioPriority(e,c,out){
 const style=c.actualIntent;
 const quick=[157,158,159,160,161,162,163,165,166,167,169,170,171,172,173,174,90,93];
 const explosive=[45,47,90,93,99,100,110,111,175,176,180,181];
 const loaded=e.db||e.eq.includes('K');
 // Des familles de mouvements différentes pour chaque poste du circuit.
 const metabolic=[16,19,26,28,45,47,74,75,76,81,82,83,85,88,89,90,91,92,93,94,99,100,103,110,111,132,135,136,137,138,142,146,150,151,153,155,157,158,159,160,161,162,163,165,166,167,169,170,171,173,174,175,176,177,178,179,180,181];
 const sameLoad=out.some(m=>E(m.id).db||E(m.id).eq.includes('K'));
 const position=out.length;
 let priority=metabolic.includes(e.id)?96:0;
 if(!position&&quick.includes(e.id))priority+=55;
 if(position===1&&!sameLoad&&loaded&&c.mode!=='cardio')priority+=110;
 if(position>0&&sameLoad&&loaded)priority-=134;
 if(position===2&&e.g==='co')priority+=86;
 if(e.impact&&out.some(m=>E(m.id).impact))priority-=166;
 if(out.some(m=>familyOf(e.id)&&familyOf(e.id)===familyOf(m.id)))priority-=110;
 if(c.zone==='lower'&&['qu','ha','gl'].includes(e.g)&&out.some(m=>['qu','ha','gl'].includes(E(m.id).g)))priority-=157;
 if(c.zone==='lower'&&['ch','ba','sh'].includes(e.g))priority+=38;
 if(c.zone==='upper'&&['qu','gl'].includes(e.g))priority+=35;
 if(style==='power')priority+=explosive.includes(e.id)?152:quick.includes(e.id)?30:0;
 if(style==='sprint')priority+=quick.includes(e.id)?115:0;
 if(style==='engine')priority+=quick.includes(e.id)||[74,82,88,89,132,164,183].includes(e.id)?55:0;
 if(style==='grinder'||style==='endurance'||style==='threshold'){
  if(loaded&&!out.some(m=>E(m.id).db||E(m.id).eq.includes('K')))priority+=style==='threshold'?96:148;
  if(out.some(m=>E(m.id).db)&&e.db)priority-=55
 }
 if(secondary(e))priority-=150;
 if(c.light&&(e.tech||e.impact))priority-=105;
 if(out.some(m=>E(m.id).g===e.g))priority-=42;
 return priority
}
function volumeGoal(b,c){
 const span=intervalLength(b);
 const score=c.rpeGoal||8;
 const work={60:[35,40,45,49],120:[76,85,90,96],180:[117,135,145,153]}[span][cap(score-6,0,3)];
 const factor={power:.72,sprint:.78,engine:.94,grinder:.95}[b.intent]||1;
 return Math.round(work*factor)
}
function movementCost(m,b){
 const multiplier=(secondsBased(m)?1:(b.pace||1)*repSeconds(m));
 return Math.max(1,m.n*multiplier*sides(m))
}
function lapCost(b){
 return Math.max(5,Math.round((b.moves.reduce((sum,m)=>sum+movementCost(m,b),0)+4*b.moves.length)*1.13))
}
function applyStyle(b,c){
 if(b.kind!=='m')return;
 b.intent=inferIntent(c,b.title,b.mins);
 if(b.title==='Intervals'&&['power','sprint'].includes(b.intent))b.level=0;
 if(!intervalLength(b)&&!isFixedClock(b)&&!['Ladder ↑','Ladder ↓','Death By'].includes(b.title)){
  if(c.light){
   b.moves.forEach(m=>{m.n=Math.max(1,Math.floor(m.n*.8))})
  }
  if(b.title==='For Time')b.rounds=cap(Math.floor(.92*b.mins*60/lapCost(b)),1,99);
  if(b.title==='Buy-in / Buy-out'){
   const mid=lapCost({...b,moves:b.moves.slice(1,-1)});
   b.rounds=cap(1+Math.floor((b.mins*55-lapCost(b))/mid),1,99)
  }
  if(b.title==='Chipper'){
   const mult=cap(b.mins*53/lapCost(b),.1,2.4);
   for(const m of b.moves){
    const e=E(m.id);
    const max=secondsBased(m)?90:e.tech?18:e.db||e.eq.includes('K')||e.impact?24:40;
    m.n=cap(Math.round(m.n*mult),1,Math.ceil(max/sides(m)))
   }
   b.rounds=1
  }
 }
}
const isFixedClock=b=>['Tabata','Intervals'].includes(b.title);
function paceGuide(b){
 const s=b.mins*60,span=intervalLength(b);
 if(span)return [b.rounds+' départs',mm(span)+' par tour'];
 if(b.title==='Intervals')return [b.mins+' efforts',rollTime(b)+' s / '+(60-rollTime(b))+' s'];
 if(b.title==='Tabata')return [Math.floor(b.mins/5)*8+Math.min(8,(b.mins%5)*2)+' efforts','20 s / 10 s'];
 if(b.title==='Death By')return ['Jusqu’à '+b.mins+' min','+1 rep ou 5 s / min'];
 if(b.title==='Chipper')return ['1 passage',mm(s)+' maximum'];
 if(b.title==='Buy-in / Buy-out')return [b.rounds+(b.rounds===1?' tour central':' tours centraux'),mm(s)+' avec entrée et sortie'];
 if(b.title==='For Time')return [b.rounds+(b.rounds===1?' tour':' tours'),mm(Math.floor(s/b.rounds))+' max / tour'];
 if(b.title.startsWith('Ladder')){
  let count=0,time=0;
  while(count<300){
   const work=lapCost({...b,moves:b.moves.map(m=>({...m,n:Math.max(secondsBased(m)?5:2,m.n+count*(b.title.endsWith('↑')?1:-1)*(secondsBased(m)?5:2))}))});
   if(time+work>s)break;
   count++;time+=work
  }
  return ['≈ '+count+(count>1?' tours':' tour'),'Départ ≈ '+mm(lapCost(b))]
 }
 const raw=lapCost(b),l=cap(Math.floor(s/(raw*1.1)),0,999),h=Math.max(l+1,Math.floor(s/(raw*.93)));
 return [l?l+' à '+h+' tours':'Premier tour','≈ '+mm(raw)+' / tour']
}
function setupGuide(b,i,live,done){
 if(b.kind!=='m'||!intentions[b.intent])return '';
 const [name,,strategy,limiter]=intentions[b.intent],targets=paceGuide(b);
 const parts=b.moves.filter(m=>E(m.id).db);
 const weights=parts.map(m=>loadText(m));
 const weighted=parts.length||b.moves.some(m=>E(m.id).eq.includes('K'));
 const load=weighted?`${b.moves.some(m=>E(m.id).eq.includes('K'))?'Kettlebell 20 kg. ':''}${parts.length?uniq(weights).join(' / ')+'. '+(b.intent==='power'?'Garde une charge légère et rapide.':'Choisis une charge tenable en une ou deux séries par passage.'):''}`:'Poids du corps ou matériel indiqué sous les mouvements.';
 const best=b.moves.filter(m=>!secondsBased(m)&&m.n>=8&&!isFixedClock(b)).sort((a,z)=>movementCost(z,b)-movementCost(a,b))[0];
 const split=best?`${E(best.id).name} · ${Math.ceil(best.n/2)} + ${Math.floor(best.n/2)}${sides(best)>1?' par côté':''} si besoin.`:'Privilégie des répétitions propres et régulières.';
 return `<div class="pacing"><div class="line"><strong>${name}</strong><small>Repères estimés</small></div>
 <div class="guidePair"><b>${targets[0]}</b><b>${targets[1]}</b></div>
 ${againstClock(b)?'<small>Termine toute la liste puis touche « J’ai terminé ». Le chrono se fige dès cet appui.</small>':''}
 ${b.raceNote?'<p class="small">'+esc(b.raceNote)+'</p>':''}
 <details><summary>Stratégie et variantes</summary><p>${strategy} ${esc(split)}</p>
 <small>Limite probable</small><p>${limiter}${parts.length>1?' et prise':''}</p>
 <small>Charge</small><p>${esc(load)}</p>
 ${!done&&!b.lock?`<div class="grid">${btn('plan-scale:'+i+':-1','Plus facile','secondary')}${btn('plan-scale:'+i+':1','Plus intense','secondary')}</div><small class="gap">Prévisualise les changements avant de les appliquer.</small>`:''}</details></div>`
}
function metconStimulus(b){
 const intent=intentions[b.intent]; if(!intent)return '';
 const work=b.goalWork,rest=intervalLength(b)-work;
 return intent[1]+(work?' Aim for about '+work+' seconds of work and '+rest+' seconds of rest.':'')
}
function adaptWithStyle(b,c){
 if(b.kind!=='m')return;
 // Les charges données par l’utilisateur pour ce même mouvement en metcon
 // sont des repères. Ne pas déduire une charge de WOD d’une série de force.
 for(const m of b.moves){
  if(!E(m.id).db||m.kg)continue;
  const logged=recentBlocks('m').map(x=>x.b.moves.find(y=>y.id===m.id&&validKg(y.kg))).find(Boolean);
  if(logged)m.why='Dernier metcon · '+kg(logged.kg)+' par haltère, à confirmer'
 }
 b.intent=inferIntent(c,b.title,b.mins);
 b.level=cap(c.energy+c.level-1,0,2);
 delete b.reference;
 adaptMetcon(b,c);
 applyStyle(b,c);
 calibrateRace(b,c)
}
