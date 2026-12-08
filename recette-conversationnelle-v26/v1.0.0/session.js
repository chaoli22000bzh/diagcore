
/* Banc DHCP autonome. Aucun appel réseau, aucun stockage navigateur. */
(function(global){
'use strict';
const SCENARIO='dhcp-conversation-v1',VERSION='1.0.0',copy=v=>JSON.parse(JSON.stringify(v));
function createSession(saved){
  if(saved&&(!saved||saved.format!=='diagcore-conversation-demo'||saved.schemaVersion!==1||saved.scenarioId!==SCENARIO||saved.scenarioVersion!==VERSION))throw Error('Version de séance incompatible.');
  const tech=saved?copy(saved.technical):{service:false,lease:false,revision:0,probeRevision:null};
  if(!tech||typeof tech.service!=='boolean'||typeof tech.lease!=='boolean'||!Number.isInteger(tech.revision)||tech.revision<0||!(tech.probeRevision===null||(Number.isInteger(tech.probeRevision)&&tech.probeRevision>=0&&tech.probeRevision<=tech.revision)))throw Error('État technique incompatible.');
  let sequence=saved?saved.sequence:0;
  if(!Number.isInteger(sequence)||sequence<0)throw Error('Séquence invalide.');
  const toolHistory=saved?copy(saved.toolHistory):[];
  if(!Array.isArray(toolHistory)||toolHistory.some(x=>!x||typeof x.title!=='string'||!Number.isInteger(x.revision)||x.revision>tech.revision))throw Error('Historique technique invalide.');
  const network=()=>tech.lease;
  const observeIP=()=>({type:'command',text:'C:\\Users\\Technicien> ipconfig /all\n\nConfiguration IP de Windows\n\nAdresse IPv4 : '+(tech.lease?'192.168.1.104':'169.254.12.8')+'\nMasque de sous-réseau : '+(tech.lease?'255.255.255.0':'255.255.0.0')+'\nPasserelle par défaut : '+(tech.lease?'192.168.1.1':'')});
  const result=(observation,extra={})=>({executed:true,changed:false,revision:tech.revision,observation,...extra});
  function readIP(){return result(observeIP(),{passed:network()});}
  function ping(){if(network())tech.probeRevision=tech.revision;return result({type:'command',text:'C:\\Users\\Technicien> ping 192.168.1.1\n\n'+(network()?'Réponse de 192.168.1.1 : octets=32 temps<1 ms TTL=128':'Destination inaccessible.')},{passed:network()});}
  function service(){return result('Service DHCP : '+(tech.service?'En cours d’exécution':'Arrêté'),{passed:tech.service});}
  function setService(on){const changed=tech.service!==on;tech.service=on;if(changed)tech.revision++;return result(changed?(on?'Service DHCP démarré.':'Service DHCP arrêté. Le bail existant est conservé.'):(on?'Service déjà actif.':'Service déjà arrêté.'),{changed});}
  function renew(){const old=tech.lease;tech.lease=tech.service;const changed=old!==tech.lease;if(changed)tech.revision++;return result({type:'command',text:'C:\\Users\\Technicien> ipconfig /renew\n\n'+(tech.lease?'Bail attribué : 192.168.1.104':'Impossible de contacter le serveur DHCP. Adresse APIPA : 169.254.12.8')},{changed});}
  function refused(){return result('Accès refusé.',{executed:false});}
  const scenario={
    title:'Choisir un contrôle',groupPicker:true,minimumChecks:1,hideHypothesisUntilReady:true,
    getRevision:()=>tech.revision,
    workTitle:'Intervenir ou vérifier',workPrompt:'Vérifie si l’incident est résolu.',
    groups:[{title:'PC01',checks:[
      {id:'ip',label:'Afficher la configuration IPv4',subtitle:'ipconfig /all',observe:readIP,verify:readIP},
      {id:'ping',label:'Tester la passerelle',subtitle:'ping 192.168.1.1',observe:ping,verify:ping}]},
      {title:'Serveur DHCP',checks:[{id:'service',label:'Contrôler le service DHCP',observe:service,verify:service}]}],
    hypotheses:[{label:'Le service DHCP est arrêté',correct:true,requiredChecks:['ip'],feedback:'Hypothèse retenue. Poursuis les interventions.'},
      {label:'Le DNS est en panne',correct:false,feedback:'Une adresse APIPA indique d’abord un problème DHCP.'}],
    interventions:[
      {id:'renew',label:'Renouveler le bail',subtitle:'ipconfig /renew',execute:renew},
      {id:'start',label:'Démarrer le service DHCP',execute:async()=>{await new Promise(r=>setTimeout(r,250));const output=setService(true);queueMicrotask(()=>publish());return output;}},
      {id:'stop',label:'Arrêter le service DHCP',execute:()=>setService(false)},
      {id:'refused',label:'Essayer une action refusée',execute:refused}],
    canClose:({revision,verifications})=>{
      const verified=verifications.some(v=>v.id==='ip'&&v.revision===revision&&v.passed);
      return {allowed:tech.service&&tech.lease&&verified,feedback:!tech.service?'Le service DHCP n’est pas actif.':!tech.lease?'Le poste ne dispose pas encore d’un bail DHCP.':verified?'Incident résolu et vérifié.':'Vérifie la configuration IPv4 à la révision actuelle avant de clôturer.'};
    },success:'Diagnostic terminé : incident résolu et vérifié.'
  };
  const chatScenario={
    clientName:'Sophie Martin',typingSpeed:'normal',
    greeting:'Bonjour, je n’arrive plus à accéder au réseau depuis mon ordinateur. Pouvez-vous regarder ?',
    facts:{networkRestored:false,networkConfirmed:false},
    messages:[
      {id:'scope',text:'Est-ce que tous les ordinateurs sont concernés ?',answer:'Je ne sais pas. Mon ordinateur PC01 est concerné.'},
      {id:'when',text:'Depuis quand rencontrez-vous le problème ?',answer:'Depuis ce matin.'},
      {id:'access',text:'Puis-je effectuer des vérifications sur votre poste ?',answer:'Oui, bien sûr, vous pouvez prendre la main.'},
      {id:'check',text:'Est-ce que votre accès au réseau fonctionne maintenant ?',answer:'Je rencontre toujours le problème.',once:false,resolve:({facts})=>facts.networkConfirmed?'Oui, votre test vers la passerelle a réussi. Merci !':facts.networkRestored?'Le poste a retrouvé une adresse IP. Pouvez-vous vérifier la connexion ?':'Non, le problème n’est pas encore résolu.'},
      {id:'closing',text:'Puis-je clôturer votre demande ?',answer:'Merci de vérifier avant de clôturer.',once:false,resolve:({facts})=>facts.networkConfirmed?'Oui, le test de connexion est concluant. Merci pour votre intervention !':'Je préfère attendre un test de connexion concluant.'}
    ]
  };
  const diag=global.DiagCore.createWorkflow(scenario),chat=global.ChatCore.create(chatScenario);
  if(saved){diag.restoreState(saved.diagnostic);chat.restoreState(saved.conversation);}
  const histories=()=>({diagnostic:diag.getHistory(),conversation:chat.getState().history,tools:toolHistory});
  const order=saved?copy(saved.order):[];
  if(!Array.isArray(order))throw Error('Ordre de conversation invalide.');
  const counts={diagnostic:0,conversation:0,tools:0};
  const initial=histories();
  for(const entry of order){
    if(!entry||!Object.hasOwn(counts,entry.origin)||entry.index!==counts[entry.origin]||entry.index>=initial[entry.origin].length)throw Error('Ordre de conversation incompatible.');
    counts[entry.origin]++;
  }
  if(saved&&Object.keys(counts).some(k=>counts[k]!==initial[k].length))throw Error('Historique incomplet.');
  const listeners=new Set(),techListeners=new Set();let destroyed=false,updating=false,dirty=false;
  function collect(){const h=histories();for(const origin of ['conversation','diagnostic','tools']){if(counts[origin]>h[origin].length){for(let i=order.length-1;i>=0;i--)if(order[i].origin===origin)order.splice(i,1);counts[origin]=0;}while(counts[origin]<h[origin].length)order.push({origin,index:counts[origin]++});}}
  function history(){const h=histories();return order.map(({origin,index})=>{const x=h[origin][index];return origin==='conversation'?x:{role:'technical',id:origin+':'+index,text:(origin==='tools'?'Outil : ':'Diagnostic : ')+x.title,observation:x.observation,style:x.style};});}
  const snapshot=()=>({history:history(),resetKey:diag.getGeneration()});
  const technicalSnapshot=()=>({...tech,history:copy(toolHistory),pending:diag.getState().pending});
  function refreshFacts(){const facts=chat.getState().facts,next={networkRestored:network(),networkConfirmed:network()&&tech.probeRevision===tech.revision};if(facts.networkRestored!==next.networkRestored||facts.networkConfirmed!==next.networkConfirmed)chat.setFacts(next);}
  function publish(){
    if(destroyed)return;if(updating){dirty=true;return;}updating=true;
    try{do{dirty=false;collect();refreshFacts();collect();const state=snapshot();for(const fn of [...listeners])fn(state);const t=technicalSnapshot();for(const fn of [...techListeners])fn(t);}while(dirty);}finally{updating=false;}
  }
  const unDiag=diag.subscribe(publish),unChat=chat.subscribe(publish);
  const source={
    subscribe(fn){listeners.add(fn);fn(snapshot());return ()=>listeners.delete(fn);},
    available(){const d=diag.getState();return [...chat.available().map(x=>({...x,id:'chat/'+x.id,category:'Échanger avec Sophie'})),...d.choices.map(x=>({...x,id:'diag/'+x.id,text:x.label,category:d.title}))];},
    send(id){if(destroyed)return false;if(id.startsWith('chat/'))return chat.send(id.slice(5));if(id.startsWith('diag/'))return diag.choose(id.slice(5));return false;},
    getState:snapshot
  };
  const operations={ip:{label:'Afficher la configuration IPv4',kind:'verification',run:readIP},ping:{label:'Tester la passerelle',kind:'verification',run:ping},service:{label:'Contrôler le service DHCP',kind:'verification',run:service},renew:{label:'Renouveler le bail',kind:'intervention',run:renew},start:{label:'Démarrer le service DHCP',kind:'intervention',run:()=>setService(true)},stop:{label:'Arrêter le service DHCP',kind:'intervention',run:()=>setService(false)},refused:{label:'Essayer une action refusée',kind:'intervention',run:refused}};
  function runTool(id){
    if(destroyed||diag.getState().pending||!Object.hasOwn(operations,id))return false;
    const op=operations[id],operationId='tool-'+(++sequence),generation=diag.getGeneration(),output=op.run();
    // L'outil effectue réellement l'opération ; seul le résultat déjà produit est reporté.
    const accepted=diag.reportExternal({generation,operationId,kind:op.kind,id,result:output});
    toolHistory.push({title:op.label,observation:copy(output.observation),revision:tech.revision,operationId,accepted,executed:output.executed,changed:output.changed,passed:output.passed===true});
    // L'historique outils reste consultable. Ne pas dupliquer dans le fil un résultat déjà inscrit par DiagCore.
    if(accepted){counts.tools++;order.push({origin:'tools',index:counts.tools-1,hidden:true});}
    publish();return {...output,accepted};
  }
  // Les références d'un résultat reporté restent dans le checkpoint, mais ne sont pas rendues deux fois.
  const sourceSnapshot=()=>({history:snapshot().history.filter((_,i)=>!order[i].hidden),resetKey:diag.getGeneration()});
  // Filtré au point de projection, sans changer l'historique des moteurs.
  const visibleSource={...source,getState:sourceSnapshot,subscribe(fn){const wrapped=()=>fn(sourceSnapshot());listeners.add(wrapped);wrapped();return ()=>listeners.delete(wrapped);}};
  return Object.freeze({diag,chat,scenario,chatScenario,source:visibleSource,runTool,
    subscribeTechnical(fn){techListeners.add(fn);fn(technicalSnapshot());return ()=>techListeners.delete(fn);},
    getTechnical:technicalSnapshot,
    checkpoint(){if(destroyed||diag.getState().pending)throw Error('Une opération est en cours.');collect();return copy({format:'diagcore-conversation-demo',schemaVersion:1,scenarioId:SCENARIO,scenarioVersion:VERSION,technical:tech,diagnostic:diag.exportState(),conversation:chat.exportState(),toolHistory,order,sequence});},
    destroy(){destroyed=true;unDiag();unChat();diag.destroy();listeners.clear();techListeners.clear();}
  });
}
global.DiagConversationDemo=Object.freeze({createSession,version:VERSION});
})(window);
