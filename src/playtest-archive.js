function playtestDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('codesoul-playtests',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('runs',{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}

async function playtestTransaction(mode,operation){
  const db=await playtestDatabase();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('runs',mode);
      const request=operation(tx.objectStore('runs'));
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error??Error('Archivtransaktion abgebrochen'));
    });
  }finally{db.close();}
}

function playtestExport(run){
  const data={...run,report:playtestReport(run.events),format:'codesoul-playtest',version:1};
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  link.href=url;
  link.download='codesoul-playtest-'+run.started.replaceAll(':','-')+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}

function playtestReport(events){
  const bugs=[],experience=[],ideas=[];
  const save=events.find(event=>event.type==='save-slot');
  if(save && !save.success){
    bugs.push({text:'Slot 2 startet nicht. '+save.reproduction+' '+(save.message??'Das Spielstandmenü bleibt offen.'),refs:[save.id]});
  }
  for(const error of events.filter(event=>event.type==='error')){
    if(error.message && error.message!==save?.message && !bugs.some(bug=>bug.text===error.message))
      bugs.push({text:error.message,refs:[error.id]});
  }
  const end=events.findLast(event=>event.type==='end');
  const coverage=end?.coverage;
  if(coverage) experience.push({text:coverage.areas+' / '+coverage.areasTotal+' Gebiete · '+
    coverage.bosses+' / '+coverage.bossesTotal+' Bosse.',refs:[]});
  for(const stuck of events.filter(event=>event.type==='stuck'))
    experience.push({text:stuck.region+' · '+stuck.message+' · '+stuck.reason,refs:[stuck.id]});
  const action=events.filter(event=>event.type==='action');
  const crossings=events.filter(event=>event.type==='region');
  const shrine=events.find(event=>event.type==='shrine');
  const deaths=events.filter(event=>event.type==='death');
  const lost=action.reduce((sum,event)=>sum+(event.damage||0),0);
  const map=events.find(event=>event.type==='map');
  if(map?.success) experience.push({text:'Die Karte ließ sich im Lauf öffnen.',refs:[map.id]});
  if(shrine) experience.push({text:'Rastschrein in '+shrine.state.region+' erreicht und aktiviert.',refs:[shrine.id]});
  for(const event of crossings) experience.push({text:event.from+' → '+event.to,refs:[event.id]});
  for(const [type,label] of [['loot','Beutefunde'],['potion','Benutzte Tränke'],['rest','Heilungen am Schrein'],['purchase','Einkäufe'],
    ['equip','Ausrüstungswechsel'],['talent','Gelernte Talente'],['boss','Besiegte Bosse']]){
    const matching=events.filter(event=>event.type===type);
    if(matching.length) experience.push({text:label+' · '+matching.length,refs:matching.map(event=>event.id)});
  }
  for(const dialogue of events.filter(event=>['dialogue','quest','companion','ending'].includes(event.type))){
    const line=dialogue.lines?.filter(value=>typeof value==='string').join(' ');
    experience.push({text:dialogue.message+(line?' · '+line:''),refs:[dialogue.id]});
  }
  for(const death of deaths) if(death.state?.fatalAttack)
    experience.push({text:death.state.region+' · Tödlicher Treffer: '+death.state.fatalAttack,refs:[death.id]});
  if(action.length) experience.push({text:action.length+' Entscheidungen · '+deaths.length+' Tode · '+Math.round(lost)+' verlorene LP.',
    refs:[action.at(-1).id]});
  if(shrine && !crossings.length) ideas.push({text:'Mit weiteren Läufen prüfen, ob Wegweiser vom ersten Schrein die Orientierung zur Furt verbessern.',refs:[shrine.id]});
  const hit=action.find(event=>event.damage>0);
  if(hit) ideas.push({text:'Den ersten Gegentreffer ansehen und mit menschlichen Spielern prüfen, ob die Vorwarnung deutlich genug war.',refs:[hit.id]});
  const healing=events.find(event=>event.type==='potion' && event.item==='heal');
  if(healing) ideas.push({text:'Die Heilpause und den Heilvorrat vor dem nächsten Boss mit einem menschlichen Testlauf vergleichen.',refs:[healing.id]});
  const status={done:'Gefunden',blocked:'Versucht, offen geblieben',noticed:'Bemerkt, offen geblieben',unseen:'Nicht bemerkt'};
  const survey=end?.survey??events.findLast(event=>event.type==='survey')?.survey;
  const exploration=Array.isArray(survey)?survey.filter(entry=>entry && Object.hasOwn(status,entry.status)).map(entry=>({
    text:entry.area+' · '+entry.name+' · '+status[entry.status],
    refs:[...new Set([events.find(event=>event.type==='survey-seen' && [entry.id,entry.clue].includes(event.target))?.id,
      events.findLast(event=>event.action?.target===entry.id || event.item===entry.id || event.target===entry.id)?.id]
      .filter(Boolean))]
  })):[];
  return {bugs,experience,ideas,exploration};
}

export function playtestComparison(events){
  const bosses=new Map(),secrets=new Set(),stalls=new Map();
  let heals=0,companionHeals=0,otherDeaths=0,hasSecretEvidence=false,boss=null;
  for(const event of events){
    const state=event.state;
    if(event.type==='action'){
      const visible=Array.isArray(state?.foes)?state.foes.find(foe=>typeof foe?.boss==='string' && foe.boss):null;
      boss=typeof state?.arenaBoss==='string'?state.arenaBoss:
        state?.arenaBoss===null?null:visible?.boss??null;
      if(boss && !bosses.has(boss)) bosses.set(boss,{deaths:0,defeated:false});
    }else if(event.type==='boss'){
      const name=typeof event.message==='string'?event.message.replace(/ besiegt$/,''):'';
      if(!name) continue;
      const stats=bosses.get(name)??{deaths:0,defeated:false};
      stats.defeated=true;
      bosses.set(name,stats);
    }else if(event.type==='death'){
      const defeatedBy=state?.arenaBoss===undefined?boss:state.arenaBoss;
      if(typeof defeatedBy==='string' && defeatedBy){
        const stats=bosses.get(defeatedBy)??{deaths:0,defeated:false};
        stats.deaths++;
        bosses.set(defeatedBy,stats);
      }else otherDeaths++;
      boss=null;
    }else if(event.type==='potion' && event.item==='heal'){
      if(event.recipient==='companion'||typeof event.message==='string' && event.message.includes('für den Kohlenfuchs')) companionHeals++;
      else heals++;
    }else if(event.type==='stuck'){
      const title=[event.region,event.message].filter(Boolean).join(' · ');
      const id=typeof event.target==='string'?event.target:title;
      const stall=stalls.get(id)??{title,count:0,ids:[]};
      stall.count++;
      stall.ids.push(event.id);
      stalls.set(id,stall);
    }
    if(Array.isArray(state?.secrets)){
      hasSecretEvidence=true;
      for(const name of state.secrets) if(typeof name==='string') secrets.add(name);
    }
    if(Array.isArray(event.survey)){
      hasSecretEvidence=true;
      for(const entry of event.survey)
        if(entry?.kind==='secret' && entry.status==='done' && typeof entry.name==='string') secrets.add(entry.name);
    }
  }
  return {bosses,secrets,stalls,heals,companionHeals,otherDeaths,hasSecretEvidence};
}

function playtestComparisonTable(left,right){
  const a=playtestComparison(left.events),b=playtestComparison(right.events);
  const keys=(x,y)=>[...new Set([...x.keys(),...y.keys()])].sort((u,v)=>u.localeCompare(v,'de'));
  const bossValue=(run,name)=>{
    const value=run.bosses.get(name);
    return value?value.deaths+' · '+(value.defeated?'besiegt':'offen'):'–';
  };
  const secretValue=(run,name)=>!run.hasSecretEvidence?'Keine Daten':run.secrets.has(name)?'Gefunden':'Offen';
  const stallValue=(run,id)=>{
    const stall=run.stalls.get(id);
    return stall?stall.count+' · '+stall.ids.map(id=>'#'+id).join(', '):'–';
  };
  const rows=[
    ['Heiltränke',a.heals,b.heals],
    ['Heiltränke für den Fuchs',a.companionHeals,b.companionHeals],
    ['Tode außerhalb erfasster Bosskämpfe',a.otherDeaths,b.otherDeaths],
    ['Gefundene Geheimnisse',a.hasSecretEvidence?a.secrets.size:'Keine Daten',b.hasSecretEvidence?b.secrets.size:'Keine Daten'],
    ['Ziele mit Wegfindungsproblemen',a.stalls.size,b.stalls.size],
    ...keys(a.bosses,b.bosses).map(name=>[name+' · Tode',bossValue(a,name),bossValue(b,name)]),
    ...keys(a.secrets,b.secrets).map(name=>[name,secretValue(a,name),secretValue(b,name)]),
    ...keys(a.stalls,b.stalls).map(id=>[(a.stalls.get(id)??b.stalls.get(id)).title,stallValue(a,id),stallValue(b,id)])
  ];
  const table=document.createElement('table');
  table.className='playtest-comparison';
  const caption=table.createCaption();
  caption.textContent='Vergleich · '+(left.mode==='explore'?'Erkundung':'Hauptpfad')+' / '+(right.mode==='explore'?'Erkundung':'Hauptpfad');
  const head=table.createTHead();
  const header=head.insertRow();
  for(const title of ['Messwert','Ausgewählter Lauf','Vergleichslauf']){
    const cell=document.createElement('th');
    cell.scope='col';
    cell.textContent=title;
    header.append(cell);
  }
  const body=table.createTBody();
  for(const [title,...values] of rows){
    const row=body.insertRow();
    const label=document.createElement('th');
    label.scope='row';
    label.textContent=title;
    row.append(label);
    for(const value of values) row.insertCell().textContent=value;
  }
  return table;
}

const playtestStatus={running:'Läuft',done:'Abgeschlossen',incomplete:'Epilog nicht erreicht',stopped:'Gestoppt',error:'Mit Fehler beendet'};

export class PlaytestPanel {
  constructor(ui){
    this.ui=ui;
    this.runs=new Map();
    this.queue=Promise.resolve();
    window.addEventListener('message',event=>this.receive(event));
  }

  persist(run){
    const snapshot=structuredClone(run);
    this.queue=this.queue.then(()=>playtestTransaction('readwrite',store=>store.put(snapshot))).catch(()=>{
      if(this.status?.isConnected) this.status.textContent='Archiv konnte nicht speichern. Du kannst den Bericht exportieren.';
    });
    return this.queue;
  }

  draw(){
    const {ui}=this;
    ui.menuDetail.textContent='Automatischer Lauf · Berichte und Ereignisprotokolle';
    this.status=document.createElement('p');
    this.status.setAttribute('role','status');
    this.status.textContent='Das Archiv liegt in diesem Browser. Exportierte Berichte kannst du in einem anderen Browser importieren.';
    this.history=document.createElement('div');
    this.detail=document.createElement('div');
    this.detail.className='playtest-report';
    this.stage=document.createElement('div');
    const actions=document.createElement('div');
    actions.className='playtest-actions';
    const start=ui.menuButton('Hauptpfad testen','Spielt die Geschichte bis zum Epilog im eigenen Testspielstand',()=>this.start());
    start.dataset.playtestStart='';
    const explore=ui.menuButton('Erkundungslauf starten','Sucht zusätzlich Hinweise, versteckte Wege und Truhen',()=>this.start('explore'));
    explore.dataset.playtestExplore='';
    const stop=ui.menuButton('Lauf stoppen','Bisherigen Bericht behalten',()=>this.finish('stopped'));
    stop.dataset.playtestStop='';
    this.startButton=start;
    this.exploreButton=explore;
    this.stopButton=stop;
    stop.hidden=true;
    const input=document.createElement('input');
    input.type='file';input.accept='.json,application/json';input.hidden=true;
    input.dataset.playtestImport='';
    const importButton=ui.menuButton('Bericht importieren','Eine exportierte JSON-Datei im Archiv öffnen',()=>input.click());
    actions.append(start,explore,stop,importButton);
    input.onchange=async()=>{
      try{
        const file=input.files[0];
        if(!file || file.size>24*1024*1024) throw Error();
        const data=JSON.parse(await file.text());
        if(data.format!=='codesoul-playtest' || data.version!==1 || !Array.isArray(data.events) ||
           typeof data.id!=='string' || typeof data.started!=='string' || !Number.isFinite(Date.parse(data.started)) ||
           !Object.hasOwn(playtestStatus,data.status) || data.events.some(event=>!event || typeof event.type!=='string' ||
             !Number.isInteger(event.id) || event.state && typeof event.state.region!=='string')) throw Error();
        const run={id:data.id,started:data.started,status:data.status,events:data.events,mode:data.mode==='explore'?'explore':'campaign'};
        playtestReport(run.events);
        const existing=this.runs.get(run.id)??await playtestTransaction('readonly',store=>store.get(run.id));
        if(!existing) await playtestTransaction('readwrite', store=>store.add(run));
        this.runs.set(run.id,existing??run);
        this.selected=run.id;
        this.refresh();
      }catch{this.status.textContent='Diese Datei enthält keinen lesbaren Codesoul-Bericht.';}
      finally{input.value='';}
    };
    ui.menuContent.append(actions,input,this.status,this.stage,this.history,this.detail);
    this.refresh();
    const history=this.history;
    playtestTransaction('readonly',store=>store.getAll()).then(runs=>{
      for(const run of runs) if(!this.runs.has(run.id)) this.runs.set(run.id,run);
      if(this.history===history && history.isConnected) this.refresh();
    }).catch(()=>{
      if(history.isConnected) this.status.textContent='Das Browserarchiv ist nicht verfügbar. Exportieren bleibt möglich.';
    });
  }

  start(mode='campaign'){
    if(this.current) return;
    const run={id:crypto.randomUUID(),started:new Date().toISOString(),status:'running',events:[],mode};
    this.current=run;
    this.runs.set(run.id,run);
    this.selected=run.id;
    this.persist(run);
    this.startButton.disabled=this.exploreButton.disabled=true;
    this.stopButton.hidden=false;
    const frame=document.createElement('iframe');
    const url=new URL(location.href);
    url.searchParams.set('playtest-frame',run.id);
    url.searchParams.set('playtest-mode',mode);
    url.hash='';
    frame.src=url.href;
    frame.title='Live-Ansicht des Spielagenten';
    frame.className='playtest-frame';
    frame.inert=true;
    frame.tabIndex=-1;
    this.frame=frame;
    this.stage.replaceChildren(frame);
    this.status.textContent='Agent startet …';
    this.lastMessage=Date.now();
    this.timeout=setInterval(()=>{
      if(Date.now()-this.lastMessage>30000 && document.visibilityState==='visible'){
        this.addEvent({type:'error',message:'Der Agent hat keine weiteren Daten gesendet.'});
        this.finish('error');
      }
    },3000);
    this.refresh();
  }

  receive(event){
    const data=event.data;
    const run=this.current;
    if(!run || event.origin!==location.origin || event.source!==this.frame?.contentWindow ||
       data?.channel!=='codesoul-playtest' || data.token!==run.id) return;
    this.lastMessage=Date.now();
    if(data.kind==='event') this.addEvent(data.event);
    if(data.kind==='finish' && ['done','incomplete','error'].includes(data.status)) this.finish(data.status);
  }

  addEvent(event){
    const {current:run}=this;
    if(!run) return;
    run.events.push({...event,id:run.events.length+1});
    if(event.state?.region) this.status.textContent='Agent läuft · '+event.state.region+' · '+run.events.length+' Ereignisse';
    if(run.events.length%100===0) this.persist(run);
    if(event.type!=='action' || run.events.length%20===0) this.updateReport();
  }

  finish(status){
    const run=this.current;
    if(!run) return;
    this.current=null;
    clearInterval(this.timeout);
    this.frame.remove();
    this.frame=null;
    run.status=status;
    this.persist(run);
    if(!this.startButton.isConnected) return;
    this.status.textContent=playtestStatus[status]+' · '+run.events.length+' Ereignisse';
    this.startButton.disabled=this.exploreButton.disabled=false;
    this.stopButton.hidden=true;
    this.refresh();
  }

  refresh(){
    this.history.replaceChildren();
    const runs=[...this.runs.values()].sort((a,b)=>b.started.localeCompare(a.started));
    if(!this.runs.has(this.selected)) this.selected=runs[0]?.id;
    this.history.className='playtest-selectors';
    const name=run=>{
      const status=run.status==='running' && run!==this.current?'Zwischenstand':playtestStatus[run.status];
      return new Date(run.started).toLocaleString('de-DE')+' · '+(run.mode==='explore'?'Erkundung':'Hauptpfad')+' · '+status;
    };
    const field=(title,attribute)=>{
      const label=document.createElement('label');
      const select=document.createElement('select');
      select.setAttribute(attribute,'');
      label.append(title,select);
      this.history.append(label);
      return select;
    };
    const select=field('Testlauf','data-playtest-history');
    select.setAttribute('aria-label','Gespeicherte Testläufe');
    for(const run of runs) select.append(new Option(name(run),run.id));
    if(!runs.length) select.append(new Option('Noch keine Testläufe',''));
    select.disabled=!runs.length;
    select.value=this.selected??'';
    select.onchange=()=>{this.selected=select.value;this.refresh();};
    if(runs.length>1){
      const compare=field('Vergleichslauf','data-playtest-compare');
      compare.append(new Option('Vergleichslauf auswählen',''));
      for(const run of runs.filter(run=>run.id!==this.selected)) compare.append(new Option(name(run),run.id));
      compare.value=this.compared!==this.selected && this.runs.has(this.compared)?this.compared:'';
      compare.onchange=()=>{this.compared=compare.value;this.updateReport();};
    }
    this.updateReport();
  }

  updateReport(){
    const keepLogsOpen=this.detail.querySelector('details')?.open;
    this.detail.replaceChildren();
    const run=this.runs.get(this.selected);
    if(!run) return;
    const comparison=this.runs.get(this.compared);
    if(comparison && comparison!==run) this.detail.append(playtestComparisonTable(run,comparison));
    const {bugs,experience,ideas,exploration}=playtestReport(run.events);
    const groups=[['Fehler',bugs],['Spielerfahrung',experience],['Verbesserungsmöglichkeiten',ideas]];
    if(exploration.length) groups.push(['Erkundung',exploration]);
    for(const [name,items] of groups){
      const heading=document.createElement('h3');
      heading.textContent=name;
      const list=document.createElement('ul');
      for(const item of items.length?items:[{text:'Keine Einträge.',refs:[]}]){
        const row=document.createElement('li');
        row.textContent=item.text+(item.refs.length?' · Log '+item.refs.map(id=>'#'+id).join(', '):'');
        list.append(row);
      }
      this.detail.append(heading,list);
    }
    const logs=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent='Ereignisprotokoll · '+run.events.length+' Einträge';
    const pre=document.createElement('pre');
    const showLogs=()=>{
      if(logs.open) pre.textContent=(run.events.length>250?'Letzte 250 Einträge · Vollständiges Protokoll im Export\n':'')+
        run.events.slice(-250).map(event=>JSON.stringify(event)).join('\n');
    };
    logs.open=Boolean(keepLogsOpen);
    logs.ontoggle=showLogs;
    showLogs();
    logs.append(summary,pre);
    const exportButton=document.createElement('button');
    exportButton.type='button';
    exportButton.dataset.playtestExport='';
    exportButton.textContent='Bericht und Logs exportieren';
    exportButton.onclick=()=>playtestExport(run);
    this.detail.append(logs,exportButton);
  }
}
