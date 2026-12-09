
(function(){
'use strict';
const by=id=>document.getElementById(id);
let session,chatUI,unTech,checkpoint=null,lastDevice=null;
const remote=TeamViewerHost.create({host:by('launcher'),getSession:()=>session});
const apps={pc01:'terminal','srv-dhcp':'terminal'};
const status=text=>by('status').textContent=text;
by('theme').value=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'pure';
function theme(){document.documentElement.dataset.ctpTheme=by('theme').value;}
function observation(x){return (Array.isArray(x)?x:[x]).map(v=>typeof v==='string'?v:v?.text||v?.caption||'').join('\n');}
function render(t){
  const device=t.devices.find(d=>d.id===t.selected),isConnected=t.connected.includes(device.id),server=device.id==='srv-dhcp';
  by('terminal-device').textContent=device.name;by('desktop-name').textContent=device.name;
  if(lastDevice!==device.id||isConnected){by('rds-password').value='';by('rds-feedback').textContent='';by('rds-feedback').setAttribute('role','status');}
  lastDevice=device.id;
  by('launcher').hidden=isConnected||server;by('rds').hidden=isConnected||!server;by('desktop').hidden=!isConnected;by('disconnect').hidden=!isConnected;remote.update(t);
  for(const id of ['rds-user','rds-password','rds-connect','rds-cancel'])by(id).disabled=t.pending;
  by('services-app').hidden=!server;
  const app=apps[device.id];by('terminal').hidden=app!=='terminal';by('services').hidden=app!=='services'||!server;
  for(const b of document.querySelectorAll('[data-device]')){b.setAttribute('aria-pressed',String(b.dataset.device===device.id));b.disabled=t.pending;}
  for(const b of document.querySelectorAll('[data-app]')){b.setAttribute('aria-pressed',String(b.dataset.app===app));b.disabled=t.pending;}
  const entries=t.history.filter(x=>x.deviceId===device.id),cmds=entries.filter(x=>['ipconfig /all','ping 192.168.1.1','ipconfig /renew'].includes(x.title)),services=entries.filter(x=>!cmds.includes(x));
  const terminal=by('terminal-output'),text=cmds.length?cmds.map(x=>observation(x.observation)).join('\n\n'):'Microsoft Windows\n\n'+device.name+'\n\nC:\\Users\\'+(server?'Administrateur':'Technicien')+'>';
  if(terminal.textContent!==text){terminal.textContent=text;terminal.scrollTop=terminal.scrollHeight;}
  const serviceLog=by('service-output');const log=services.length?services.map(x=>observation(x.observation)).join('\n\n'):'Aucune action effectuée.';if(serviceLog.textContent!==log){serviceLog.textContent=log;serviceLog.scrollTop=serviceLog.scrollHeight;}
  by('service-status').textContent=services.some(x=>x.executed&&['État du service DHCP','Démarrer le service DHCP','Arrêter le service DHCP'].includes(x.title))?(t.service?'En cours d’exécution':'Arrêté'):'État non consulté';
  for(const b of document.querySelectorAll('[data-command],[data-service],#command,#command-form button,#disconnect'))b.disabled=t.pending;
  by('capture').disabled=t.pending;by('restore').disabled=t.pending||!checkpoint;by('reset').disabled=t.pending;
  const d=t.diagnostic;by('diag-phase').textContent=d.phase==='finished'?'Terminé':d.phase==='work'?'Intervention / vérification':d.phase==='hypotheses'?'Hypothèse':'Contrôles';
  const actions=by('diag-choices');actions.replaceChildren();
  for(const item of d.choices.filter(x=>['hypotheses','hypothesis','close'].includes(x.kind)||x.id==='back-checks')){
    const button=document.createElement('button');button.type='button';button.textContent=item.label;button.disabled=item.disabled||t.pending;
    button.onclick=()=>session.diag.choose(item.id);actions.append(button);
  }
  const last=[...d.history].reverse().find(x=>x.kind==='hypothesis'||x.kind==='close');
  by('diag-feedback').textContent=d.phase==='finished'?d.title:last?observation(last.observation):d.hint||'Effectue les contrôles depuis les équipements.';
}
async function command(value){
  const device=session.getTechnical().selected;by('command-feedback').textContent='';
  try{const r=await session.runCommand(device,value);if(r===false)by('command-feedback').textContent='Commande indisponible dans cette session simulée.';else by('command').value='';}
  catch(e){by('command-feedback').textContent=e.message;}
}
function mount(saved){
  const next=DiagConversationDemo.createSession(saved);remote.reset();chatUI?.destroy();unTech?.();session?.destroy();session=next;
  lastDevice=null;by('rds-user').value='CYBERNET\\technicien';by('rds-password').value='';by('rds-feedback').textContent='';
  apps.pc01='terminal';apps['srv-dhcp']='terminal';by('command').value='';by('command-feedback').textContent='';
  chatUI=ChatCoreUI.mount(by('chat'),session.chatScenario,{source:session.source});unTech=session.subscribeTechnical(render);
}
by('theme').onchange=theme;theme();
for(const b of document.querySelectorAll('[data-device]'))b.onclick=()=>{by('command').value='';by('command-feedback').textContent='';session.selectDevice(b.dataset.device);};
by('disconnect').onclick=()=>session.disconnectDevice(session.getTechnical().selected);
by('rds-form').onsubmit=e=>{e.preventDefault();const password=by('rds-password');if(!session.connectRds('srv-dhcp',by('rds-user').value,password.value)){password.value='';by('rds-feedback').textContent='Vos informations d’identification n’ont pas fonctionné.';by('rds-feedback').setAttribute('role','alert');password.focus();}};
by('rds-cancel').onclick=()=>{by('rds-password').value='';by('rds-feedback').textContent='';by('rds-feedback').setAttribute('role','status');session.selectDevice('pc01');};
for(const b of document.querySelectorAll('[data-app]'))b.onclick=()=>{const t=session.getTechnical();if(b.dataset.app==='services'&&t.selected!=='srv-dhcp')return;apps[t.selected]=b.dataset.app;render(t);};
for(const b of document.querySelectorAll('[data-command]'))b.onclick=()=>command(b.dataset.command);
by('command-form').onsubmit=e=>{e.preventDefault();command(by('command').value);};
for(const b of document.querySelectorAll('[data-service]'))b.onclick=()=>session.runTool('srv-dhcp',b.dataset.service);
by('capture').onclick=()=>{try{checkpoint=session.checkpoint();by('restore').disabled=false;status('État capturé en mémoire.');}catch(e){status(e.message);}};
by('restore').onclick=()=>{try{if(checkpoint){mount(checkpoint);status('État restauré sans rejouer les opérations.');}}catch(e){status('Restauration refusée : '+e.message);}};
by('reset').onclick=()=>{mount();status(checkpoint?'Nouvelle séance. La capture précédente reste disponible.':'Nouvelle séance.');};
mount();
})();
