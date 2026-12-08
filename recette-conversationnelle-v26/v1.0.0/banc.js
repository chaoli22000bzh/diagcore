
(function(){
'use strict';
const by=id=>document.getElementById(id);
let session,chatUI,historical,unTech,checkpoint=null;
const status=text=>by('status').textContent=text;
by('theme').value=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'pure';
function theme(){document.documentElement.dataset.ctpTheme=by('theme').value;const h=by('historical');h.dataset.diagcoreTheme=by('theme').value==='dark'?'dark':'light';}
function view(){
  if(!session)return;chatUI?.destroy();historical?.destroy();chatUI=null;historical=null;
  const conversation=by('view').value==='conversation';by('chat').hidden=!conversation;by('historical').hidden=conversation;
  if(conversation)chatUI=ChatCoreUI.mount(by('chat'),session.chatScenario,{source:session.source});
  else historical=DiagCore.mount(by('historical'),session.scenario,{mode:'vertical',workflow:session.diag,theme:by('theme').value==='dark'?'dark':'light'});
}
function technical(t){
  by('tech-state').textContent='Révision technique : '+t.revision;
  const last=t.history.at(-1),value=last?.observation;
  by('tool-output').textContent=last?(Array.isArray(value)?value:[value]).map(x=>typeof x==='string'?x:x?.text||x?.caption||'').join('\n'):'Aucune commande exécutée.';
  for(const b of document.querySelectorAll('[data-tool]'))b.disabled=t.pending;
  by('capture').disabled=t.pending;by('restore').disabled=t.pending||!checkpoint;by('reset').disabled=t.pending;
}
function mount(saved){
  // Créer et valider avant de remplacer la séance courante.
  const next=DiagConversationDemo.createSession(saved);
  chatUI?.destroy();historical?.destroy();unTech?.();session?.destroy();session=next;chatUI=null;historical=null;
  view();unTech=session.subscribeTechnical(technical);
}
by('theme').onchange=theme;by('view').onchange=view;theme();
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>session.runTool(b.dataset.tool);
by('capture').onclick=()=>{try{checkpoint=session.checkpoint();by('restore').disabled=false;status('État capturé en mémoire.');}catch(e){status(e.message);}};
by('restore').onclick=()=>{try{if(checkpoint){mount(checkpoint);status('État restauré sans rejouer les opérations.');}}catch(e){status('Restauration refusée : '+e.message);}};
by('reset').onclick=()=>{mount();status(checkpoint?'Nouvelle séance. La capture précédente reste disponible.':'Nouvelle séance.');};
mount();
})();
