
// Le PIN masque l’interface. Seuls les fichiers d’export protégés sont chiffrés.
let masked=false,pendingFile=null;
const gateKey=KEY+'.pin';
function needsPin(){
 try{return !!localStorage.getItem(gateKey)}catch{return false}
}
function lockScreen(){
 if(timer)return;
 masked=true;closeModal();imported=null;pendingFile=null;window.scrollTo(0,0);
 $('#toast').textContent='';
 root.innerHTML=`<main class="v5gate"><img src="mark.svg" width="56" alt=""><h1>SALADE<span class="orange">2</span>FRUITS</h1>
 <form id="unlock" class="stack">${pinField('password','Code personnel')}${submit('Déverrouiller','lock')}</form></main>`
}
const pinField=(key,label)=>inp(key,label,'','inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required autocomplete="off" placeholder="6 chiffres"','password');
const packBytes=a=>{
 const bytes=new Uint8Array(a);let s='';
 for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(s)
};
const unpackBytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const protectedFile='SALADE2FRUITS-AES-GCM-1';
function webCrypto(){
 if(!globalThis.crypto?.subtle)throw Error('Chiffrement indisponible sur ce navigateur. Essaie un navigateur récent.');
 return globalThis.crypto
}
async function secretKey(password,salt,ops){
 const api=webCrypto().subtle;
 const material=await api.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
 return api.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,{name:'AES-GCM',length:256},false,ops)
}
async function seal(content,pass){
 const api=webCrypto(),iv=api.getRandomValues(new Uint8Array(12)),salt=api.getRandomValues(new Uint8Array(16));
 const key=await secretKey(pass,salt,['encrypt']);
 const payload=await api.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(content));
 return {kind:protectedFile,iv:packBytes(iv),salt:packBytes(salt),cipher:packBytes(payload)}
}
async function unseal(data,pass){
 if(data.kind!==protectedFile||data.iv?.length!==16||data.salt?.length!==24||typeof data.cipher!=='string')throw Error('Fichier invalide.');
 const key=await secretKey(pass,unpackBytes(data.salt),['decrypt']);
 const raw=await webCrypto().subtle.decrypt({name:'AES-GCM',iv:unpackBytes(data.iv)},key,unpackBytes(data.cipher));
 return new TextDecoder().decode(raw)
}
function privacyForm(mode){
 const pin=mode==='lock',out=mode==='export';
 const secret=pin?pinField('password',needsPin()?'Code actuel':'Choisis un code'):inp('password','Mot de passe','','required '+(out?'minlength="12" autocomplete="new-password"':'autocomplete="current-password"'),'password');
 const confirm=pin&&!needsPin()?pinField('confirm','Confirme le code'):out?inp('confirm','Confirme le mot de passe','','required autocomplete="new-password"','password'):'';
 show(pin?'Code personnel':out?'Sauvegarde chiffrée':'Ouvrir la sauvegarde',`<form id="privacy" data-mode="${mode}" class="stack">
 <p class="small">${pin?'Le code masque l’écran au prochain chargement ou au verrouillage manuel. Les données locales restent lisibles dans le stockage du navigateur. Conserve une sauvegarde séparée.':out?'Choisis un mot de passe de 12 caractères ou plus. Il sera indispensable pour restaurer le fichier. La séance en cours reste sur cet appareil.':'Saisis le mot de passe du fichier pour vérifier son contenu avant de confirmer.'}</p>
 ${secret}${confirm}${submit(pin?(needsPin()?'Désactiver le code':'Activer le code'):out?'Exporter le fichier chiffré':'Vérifier le fichier')}</form>`)
}
function exportCopy(){
 const copy=clone(db);
 for(const k of ['active','legacyIds','reference','startedPreview','plan','lastExport'])delete copy[k];
 return JSON.stringify({application:'SALADE2FRUITS',version:1,data:copy})
}
function downloadExport(text,suffix,current=true){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 a.download='SALADE2FRUITS-V5.2.1-'+suffix+day()+'.json';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 if(current){db.lastExport=Date.now();save()}
}
function plainExport(){downloadExport(exportCopy(),'');if(!imported)closeModal()}
function backupReminder(){
 return !db.active&&db.history.filter(h=>h.id>(db.lastExport||0)).length>=3?linkRow('five-export','Sauvegarder mes résultats','Au moins trois séances depuis le dernier export','save'):''
}
async function readFile(file){
 if(!file||db.active||masked)return;
 imported=null;pendingFile=null;
 try{
  if(file.size>35000000)throw Error();
  const raw=await file.text(),data=JSON.parse(raw);
  if(masked||db.active)return;
  if(data.kind===protectedFile){pendingFile=data;privacyForm('import');return}
  await restore({size:file.size,text:async()=>raw})
 }catch{toast('Sauvegarde illisible. Tes données sont conservées.')}
}
async function authSubmit(f,fd){
 const pass=fd.get('password'),mode=f.dataset.mode,unlock=f.id==='unlock',button=f.querySelector('button[type=submit]');
 if(button.disabled)return;button.disabled=true;
 try{
  if(fd.has('confirm')&&pass!==fd.get('confirm'))throw Error('Les deux saisies sont différentes.');
  webCrypto();
  if(unlock||mode==='lock'){
   if(!/^\d{6}$/.test(pass))throw Error('Saisis six chiffres.');
   const old=localStorage.getItem(gateKey);
   if(old){
    try{if(await unseal(JSON.parse(old),pass)!=='v5-screen')throw Error()}catch{throw Error('Code incorrect.')}
    if(unlock){masked=false;go('home',{},true);return}
    localStorage.removeItem(gateKey)
   }else{
    if(unlock)throw Error('Recharge la page.');
    if(!fd.has('confirm'))throw Error('Rouvre les réglages.');
    localStorage.setItem(gateKey,JSON.stringify(await seal('v5-screen',pass)))
   }
   closeModal();profile();return
  }
  if(mode==='export'){
   if(pass.length<12)throw Error('Utilise au moins douze caractères.');
   const file=await seal(exportCopy(),pass);
   if(masked||!f.isConnected)return;
   downloadExport(JSON.stringify(file),'protege-');closeModal();return
  }
  let raw;
  try{raw=await unseal(pendingFile,pass)}catch{throw Error('Mot de passe incorrect ou fichier illisible.')}
  if(masked||!f.isConnected||db.active)return;
  pendingFile=null;closeModal();await restore({size:raw.length,text:async()=>raw})
 }catch(err){
  f.querySelector('.wrong').textContent=err.message||'Opération impossible.'
 }finally{button.disabled=false}
}

