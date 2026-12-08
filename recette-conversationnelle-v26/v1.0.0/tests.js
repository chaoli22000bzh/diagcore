
(function(){
'use strict';
const assert=(v,m)=>{if(!v)throw Error(m);};
const equal=(a,b,m)=>assert(JSON.stringify(a)===JSON.stringify(b),m);
const mk=()=>DiagConversationDemo.createSession();
async function enterWork(s){s.diag.choose('group:0');await s.diag.choose('check:ip');s.diag.choose('hypotheses');s.diag.choose('hypothesis:0');}
const tests=[
 ['Outils indépendants avant hypothèse',async()=>{const s=mk();assert(s.runTool('start').executed,'Démarrage interdit');assert(!s.getTechnical().lease,'Démarrage seul a attribué un bail');assert(s.runTool('renew').changed,'Renouvellement absent');assert(s.runTool('ping').passed,'Ping attendu');assert(s.diag.getState().phase==='checks','Phase modifiée par outil');assert(s.diag.getCompleted().length===0,'Contrôle pédagogique inventé');s.destroy();}],
 ['Hypothèse incorrecte, répétition et clôture',async()=>{const s=mk();s.diag.choose('group:0');await s.diag.choose('check:ip');s.diag.choose('hypotheses');s.diag.choose('hypothesis:1');assert(s.diag.getState().phase==='checks','Hypothèse incorrecte acceptée');await enterWork(s);await s.diag.choose('intervention:renew');await s.diag.choose('intervention:start');await s.diag.choose('intervention:start');assert(!s.getTechnical().lease,'Bail imaginaire');await s.diag.choose('close');assert(s.diag.getHistory().at(-1).allowed===false,'Clôture prématurée');await s.diag.choose('intervention:renew');s.diag.choose('group:0');await s.diag.choose('check:ip');await s.diag.choose('close');assert(s.diag.getState().phase==='finished','Clôture refusée');s.destroy();}],
 ['Résultats externes uniques et révision',async()=>{const s=mk();await enterWork(s);const r=s.runTool('start');assert(r.accepted,'Action externe non reconnue');assert(s.diag.getState().interventions[0].external,'Provenance externe perdue');s.runTool('renew');s.runTool('ip');s.runTool('stop');await s.diag.choose('close');assert(!s.diag.getHistory().at(-1).allowed,'Ancienne preuve acceptée');const n=s.source.getState().history.filter(x=>x.text.includes('Démarrer le service DHCP'));assert(n.length===1,'Résultat affiché deux fois');s.destroy();}],
 ['Conversation conditionnée au test',async()=>{const s=mk();s.chat.send('check');assert(/Non/.test(s.chat.getState().history.at(-1).text),'Faux succès');s.runTool('start');s.runTool('renew');s.chat.send('check');assert(/vérifier/.test(s.chat.getState().history.at(-1).text),'Fausse vérification');s.runTool('ping');s.chat.send('check');assert(/réussi/.test(s.chat.getState().history.at(-1).text),'Test non reconnu');s.destroy();}],
 ['Capture/reprise sans rejeu et historique complet',async()=>{const s=mk();s.chat.send('when');await enterWork(s);s.runTool('start');s.runTool('renew');s.runTool('ip');const before=s.checkpoint(),old=s.diag.getGeneration(),r=DiagConversationDemo.createSession(before);equal(r.checkpoint(),before,'État restauré différent');assert(r.diag.getGeneration()!==old,'Génération réutilisée');assert(!r.diag.reportExternal({generation:old,operationId:'old',kind:'intervention',id:'start',result:{executed:true,changed:false}}),'Résultat périmé accepté');const again={generation:r.diag.getGeneration(),operationId:'tool-1',kind:'intervention',id:'start',result:{executed:true,changed:false}};assert(!r.diag.reportExternal(again),'Doublon restauré accepté');s.destroy();r.destroy();}],
 ['Capture pendant action et réinitialisation',async()=>{const s=mk();await enterWork(s);const p=s.diag.choose('intervention:start');let blocked=false;try{s.checkpoint();}catch{blocked=true;}assert(blocked,'Capture pendant attente');s.diag.restart();await p;assert(s.diag.getHistory().length===0,'Résultat tardif inscrit');assert(s.getTechnical().service,'Effet technique perdu');assert(s.checkpoint().order.every(x=>x.origin!=='diagnostic'),'Référence de diagnostic périmée');assert(s.source.getState().history.length>=1,'Fil non utilisable après redémarrage');s.destroy();}],
 ['État incompatible refusé et copies indépendantes',async()=>{const a=mk(),b=mk();a.runTool('start');assert(!b.getTechnical().service,'Copies liées');const raw=a.checkpoint();raw.schemaVersion=99;let rejected=false;try{DiagConversationDemo.createSession(raw);}catch{rejected=true;}assert(rejected,'Version inconnue acceptée');a.destroy();b.destroy();}]
];
if(typeof document!=='undefined'&&typeof ChatCoreUI!=='undefined')tests.push(
 ['Interface conversationnelle, bascule et restauration',async()=>{
  const host=document.createElement('div'),legacy=document.createElement('div');document.body.append(host,legacy);const s=mk();let ui,old,r;
  try{ui=ChatCoreUI.mount(host,s.chatScenario,{source:s.source});assert(host.querySelector('.cc-client').textContent.includes('Bonjour'),'Accueil absent');
   const question=[...host.querySelectorAll('.cc-choice')].find(x=>x.textContent.includes('Depuis quand'));question.click();
   const skip=host.querySelector('.cc-skip');if(!skip.hidden)skip.click();assert(host.querySelector('.cc-me').textContent.includes('Depuis quand'),'Envoi direct absent');
   s.runTool('ip');assert(host.querySelector('.cc-technical pre').textContent.includes('169.254'),'Observation non rendue');
   const initial=s.checkpoint();ui.destroy();ui=null;old=DiagCore.mount(legacy,s.scenario,{mode:'vertical',workflow:s.diag,theme:'dark'});
   [...legacy.querySelectorAll('button')].find(b=>b.textContent.includes('PC01')).click();await Promise.resolve();
   [...legacy.querySelectorAll('button')].find(b=>b.textContent.includes('Afficher la configuration IPv4')).click();await new Promise(r=>setTimeout(r,0));
   assert(s.diag.getCompleted().includes('ip'),'Bascule ne partage pas le moteur');old.destroy();old=null;
   ui=ChatCoreUI.mount(host,s.chatScenario,{source:s.source});assert(host.querySelector('.cc-me').textContent.includes('Depuis quand'),'Conversation perdue');assert(host.querySelectorAll('.cc-technical').length===2,'Historique technique perdu');
   ui.destroy();ui=null;r=DiagConversationDemo.createSession(initial);ui=ChatCoreUI.mount(host,r.chatScenario,{source:r.source});assert(host.querySelectorAll('.cc-technical').length===1,'Restauration graphique incorrecte');assert(host.querySelector('.cc-skip').hidden,'Historique réanimé');
  }finally{ui?.destroy();old?.destroy();r?.destroy();s.destroy();host.remove();legacy.remove();}
 }]);
globalThis.demoTests=tests;
if(typeof document!=='undefined'){
 const run=document.getElementById('run');if(run)run.onclick=async()=>{run.disabled=true;const out=document.getElementById('results');out.replaceChildren();for(const [name,test] of tests){const li=document.createElement('li');try{await test();li.textContent='OK : '+name;}catch(e){li.textContent='ÉCHEC : '+name+' ('+e.message+')';li.className='failure';}out.append(li);}run.disabled=false;};
}
})();
