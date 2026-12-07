'use strict';
const roles = [
 ['manager','Manager','Coordinates assignments and hands work to the next agent.','network','#7653c3','#eee8fa','Orchestration'],
 ['poster-reviewer','Poster Reviewer','Checks artwork, Marathi text and factual claims.','image','#367db3','#e5f2fc','Editorial'],
 ['marathi-caption-writer','Marathi Caption Writer','Turns reviewed facts into Marathi captions.','pen','#bd6b37','#fff0df','Editorial'],
 ['publisher','Publisher','Tracks approvals and delivery to both platforms.','send','#3e9270','#e4f5ec','Publishing'],
 ['trend-scout','Trend Scout','Finds dated examples and ideas for the academy.','radar','#bf5277','#fbe8f0','Research'],
 ['planner','Planner','Organizes ideas and assets into a weekly calendar.','calendar','#5973bd','#e9edfc','Planning'],
 ['performance-analyst','Performance Analyst','Reviews post metrics and recommends the next test.','chart','#24838b','#ddf4f2','Analytics']
];
const icons={overview:'<rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/>',network:'<rect x="9" y="2.5" width="6" height="5" rx="1.3"/><path d="M12 8v4M5 16v-4h14v4"/><rect x="2" y="16" width="6" height="5" rx="1.2"/><rect x="16" y="16" width="6" height="5" rx="1.2"/>',image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.4"/><path d="m4 17 5-5 3 3 4-5 5 6"/>',pen:'<path d="m4 20 4.5-1 12-12a2 2 0 0 0-4-4l-12 12L4 20Zm10-14 4 4"/>',send:'<path d="M21 3 3 10l7 3 3 8 8-18ZM10 13l6-6"/>',radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 8-8"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m3 0h3"/>',chart:'<path d="M3 3v17h18M7 16v-4m5 4V8m5 8V5"/>',activity:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',queue:'<path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4"/>',database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v13c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',panel:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',flag:'<path d="M5 21V3c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',check:'<path d="m4 12 5 5L20 6"/>',log:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',people:'<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2m-1-15a3 3 0 0 1 0 6m3 3c3 1 4 3 4 6"/>',play:'<path d="m7 4 13 8-13 8z"/>',bolt:'<path d="m14 2-10 12h7l-1 8 10-13h-7l1-7Z"/>',shield:'<path d="m12 2 8 3v6c0 5-4 8-8 11-4-3-8-6-8-11V5l8-3Z"/><path d="m8 11 3 3 5-6"/>',chev:'<path d="m9 5 7 7-7 7"/>',link:'<path d="m9 15 6-6m-6-2 2-2a5 5 0 0 1 7 7l-2 2m-1 3-2 2a5 5 0 0 1-7-7l2-2"/>'};
const ic=k=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+(icons[k]||icons.log)+'</svg>';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pretty=v=>String(v||'').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
const name=id=>roles.find(r=>r[0]===id)?.[1]||pretty(id);
const clock=t=>t?new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(t))+' IST':'—';
const pages={overview:['Overview','overview'],agents:['Agent directory','people'],queue:['Work queue','queue'],activity:['Activity log','activity']};
const $=id=>document.getElementById(id);
let displayKey='';
let data=null,checks=[],page='overview',filter='All',query='',agentFilter='',handle=null,mode='snapshot',fault='',selected=null,lastFile=0,polling=false;
const blocked=['blocked','failed','needs_edit','needs_clarification','needs_reconciliation','delivery_failure','partial','unknown','interrupted'];
const titleFor={ready:'Ready',assigned:'Assigned',running:'Running',attention:'Needs attention',unknown:'Check status'};
function isOpen(j){return !j.finished && j.outcome==='running'}
function active(j){return isOpen(j) && (mode==='live'||Date.now()-Date.parse(data.updated)<15*60000)}
function assignments(id){return data.items.filter(item=>item.owner===id)}
function state(id){
 const jobs=data.jobs.filter(j=>j.agent===id), last=jobs[0], rep=data.reports.find(r=>r.agent===id);
 if(jobs.some(active))return 'running';
 if(jobs.some(isOpen))return 'unknown';
 if(last&&blocked.includes(last.outcome)||rep&&blocked.includes(rep.outcome))return 'attention';
 return assignments(id).length?'assigned':'ready';
}
function badge(s){return '<span class="badge '+s+'">'+titleFor[s]+'</span>'}
function iconbox(k,color,tint){return '<span class="iconbox" style="--tone:'+color+';--tint:'+tint+'">'+ic(k)+'</span>'}
function button(txt,attrs='',cls='button'){return '<button class="'+cls+'" '+attrs+'>'+txt+'</button>'}
function pagehead(title,desc){return '<div class="pagehead"><div><h1>'+title+'</h1><p>'+desc+'</p></div></div>'}
function nextPage(p){location.hash=p; if(page===p)route(); document.querySelector('.sidebar').classList.remove('shown')}
function route(){const hash=location.hash.slice(1);page=pages[hash]?hash:'overview';filter='All';query='';agentFilter='';if(data)render()}
function agentCard(r){
 const [id,label,desc,k,color,tint,group]=r;const rep=data.reports.find(x=>x.agent===id);const st=state(id);
 return '<button class="agent" data-agent="'+id+'"><div class="cardtop">'+iconbox(k,color,tint)+badge(st)+'</div><h3>'+label+'</h3><p>'+desc+'</p><div class="cardfoot"><span>'+esc(st==='assigned'?assignments(id).length+' assigned':rep?pretty(rep.outcome):group)+'</span><span>'+ic('log')+' '+(data.counts[id]||0)+' reports</span></div></button>'
}
function filterbar(){return '<div class="toolbar"><div class="tabset" aria-label="Filter agents">'+['All','Assigned','Running','Attention'].map(x=>button(x,'data-filter="'+x+'" aria-pressed="'+(x===filter)+'"',x===filter?'on':'')).join('')+'</div></div>'}
function cards(wide=false){
 const arr=roles.filter(r=>(filter==='All'||(filter==='Attention'?['attention','unknown'].includes(state(r[0])):state(r[0])===filter.toLowerCase()))&&r.slice(0,3).join(' ').toLowerCase().includes(query.toLowerCase()));
 return arr.length?'<div class="grid '+(wide?'widegrid':'')+'">'+arr.map(agentCard).join('')+'</div>':'<div class="empty">No agents match this filter.</div>';
}
function stat(label,value,note,k,color,tint){return '<div class="stat">'+iconbox(k,color,tint)+'<span class="statLabel">'+label+'</span><strong>'+value+'</strong><small>'+note+'</small></div>'}
function stage(i){const s=i.outcome;if(['published','measured'].includes(s))return 4;if(i.owner==='publisher'||['awaiting_approval','approved','partial','delivery_failure','needs_reconciliation','in_progress'].includes(s))return 3;if(s==='ready_for_caption'||s==='awaiting_caption_check')return 2;if(['needs_edit','needs_clarification','awaiting_review'].includes(s))return 1;return 0}
const stages=[['Intake','Manager','queue'],['Artwork review','Poster Reviewer','image'],['Caption & check','Writer · Reviewer','pen'],['Approval & delivery','Publisher','send'],['Measurement','Performance Analyst','chart']];
function workflow(){return '<section class="panel"><div class="panelhead"><h2>Content pipeline</h2>'+ic('network')+'</div><div class="pipeline">'+stages.map(([n,o,k],i)=>'<div class="stage"><span class="stageicon">'+ic(k)+'</span><div><b>'+n+'</b><small>'+o+'</small></div><em>'+data.items.filter(x=>stage(x)===i).length+'</em></div>').join('')+'</div></section>'}
function checksPanel(){return '<section class="panel"><div class="panelhead"><h2>System checks</h2>'+ic('shield')+'</div>'+checks.map(c=>'<div class="event"><span class="eventIcon">'+ic(c.icon)+'</span><div><b>'+esc(c.title)+'</b><small>'+esc(c.note)+'</small></div></div>').join('')+'</section>'}
function sourceText(){return mode==='live'?'Local workflow · auto-refresh':mode==='linked'?'Linked workflow file':mode==='imported'?'Imported snapshot':'Workspace snapshot'}
function overview(){
 const waiting=data.items.filter(i=>i.outcome==='awaiting_approval'||blocked.includes(i.outcome)).length;
 return '<section class="hero"><div class="heroText"><span class="heroFlag">'+ic('network')+' '+esc(sourceText())+'</span><h1>Agent command center</h1><p>Track your team’s progress from the first content idea to the published post.</p></div><canvas id="orbit" aria-label="Seven connected agent roles"></canvas></section>'+
 '<div class="stats">'+stat('Registered agents','07','Available on demand','people','#7653c3','#eee8fa')+stat(mode==='live'?'Running now':'Running at check',roles.filter(r=>state(r[0])==='running').length,'Observed active agents','activity','#258c77','#e4f6ef')+stat('Awaiting action',waiting,'Content items','flag','#b87826','#fff3db')+stat('Agent reports',Object.values(data.counts).reduce((a,b)=>a+b,0),'Recorded by the team','log','#4c76bf','#eaf1ff')+'</div>'+
 '<div class="layout"><div><div class="sectionHead"><h2>Agent roster <span class="count">7</span></h2>'+button('View directory','data-page="agents"','textbtn')+'</div>'+filterbar()+cards()+'</div><div class="rail">'+workflow()+checksPanel()+'</div></div>'
}
function orbit(){
 const c=$('orbit');if(!c)return; const w=c.clientWidth,h=c.clientHeight,d=Math.min(2,devicePixelRatio||1);
 c.width=w*d;c.height=h*d;const ctx=c.getContext('2d');ctx.scale(d,d);const cx=w*.54,cy=h*.54,s=Math.min(w/330,h/170);
 ctx.translate(cx,cy);ctx.scale(s,s);
 for(let x=-260;x<260;x+=13)for(let y=-140;y<140;y+=13){ctx.fillStyle='rgba(199,189,248,.18)';ctx.fillRect(x,y,1,1)}
 const curves=[[-.25,138,35],[.47,115,38],[-.87,85,43]];
 function point(r,t){let [a,rx,ry]=r;return [Math.cos(a)*rx*Math.cos(t)-Math.sin(a)*ry*Math.sin(t),Math.sin(a)*rx*Math.cos(t)+Math.cos(a)*ry*Math.sin(t)]}
 curves.forEach((r,i)=>{ctx.beginPath();for(let j=0;j<=140;j++){let [x,y]=point(r,j*2*Math.PI/140);j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=['#9e94e2','#7a87c6','#7063a8'][i];ctx.lineWidth=.9;ctx.stroke()});
 [[0,.28],[0,2.85],[1,0],[1,3.75],[2,1.3],[2,3.7],[0,4.5]].forEach(([idx,t],i)=>{let [x,y]=point(curves[idx],t);ctx.beginPath();ctx.fillStyle='#3e375f';ctx.arc(x,y,8,0,7);ctx.fill();ctx.strokeStyle='#9a8dc7';ctx.stroke();ctx.beginPath();ctx.fillStyle=['#c6aff8','#a4e6d9','#ffd49d','#a6bcff'][i%4];ctx.arc(x,y,3.5,0,7);ctx.fill()});
 const grad=ctx.createRadialGradient(-8,-12,0,0,0,26);grad.addColorStop(0,'#e6dfff');grad.addColorStop(.35,'#a18adf');grad.addColorStop(.8,'#7561b0');grad.addColorStop(1,'#42396a');ctx.beginPath();ctx.arc(0,0,24,0,7);ctx.fillStyle=grad;ctx.shadowColor='#c0a7ff';ctx.shadowBlur=15;ctx.fill();ctx.shadowBlur=0;
}
function searchBox(){return '<input id="search" class="search" type="search" placeholder="Search agents" aria-label="Search agents" value="'+esc(query)+'">'}
function agentPage(){return pagehead('Agent directory','Inspect the responsibilities, status and handoffs of each agent.')+searchBox()+filterbar()+'<div id="cardresults">'+cards(true)+'</div>'}
function progress(item){
 const current=stage(item);
 return '<div class="steps" aria-hidden="true">'+stages.map((_,index)=>'<i class="'+(index<=current?'done':'')+'"></i>').join('')+'</div><small>'+esc(stages[current][0])+'</small>';
}
function queuePage(){return pagehead('Work queue','Content progress, next actions and the person or agent responsible.')+(data.items.length?'<div class="tablebox"><table><thead><tr><th>Content item</th><th>Stage</th><th>Owner</th><th>Next action</th></tr></thead><tbody>'+data.items.map(i=>'<tr><td>'+esc(i.item)+'</td><td>'+esc(pretty(i.outcome))+progress(i)+'</td><td>'+esc(name(i.owner))+'</td><td>'+esc(i.next_action)+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">No content items in this feed. Registered posters will appear here with their next action.</div>')}
function history(rows){
 return rows.length?'<div class="tablebox"><table><thead><tr><th>Agent / action</th><th>Outcome</th><th>Last update · IST</th><th>Next action</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(name(r.agent))+'<small>'+esc(r.trigger)+(r.item?' · '+esc(r.item):'')+'</small></td><td>'+esc(pretty(r.outcome))+'</td><td>'+esc(clock(r.checked_at))+'</td><td>'+esc(r.next_action)+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">No agent reports in this view. Completed handoffs and blocked requests will appear here.</div>'
}
function activityPage(){return pagehead('Activity log','Recent agent reports, with their recorded outcome and next action.')+'<div class="toolbar"><select aria-label="Filter reports by agent" id="agentFilter"><option value="">All agents</option>'+roles.map(r=>'<option value="'+r[0]+'" '+(agentFilter===r[0]?'selected':'')+'>'+r[1]+'</option>').join('')+'</select></div>'+history(data.reports.filter(x=>!agentFilter||x.agent===agentFilter))}
function render(){if(!data)return;$('crumb').textContent=pages[page][0];$('nav').innerHTML=Object.entries(pages).map(([p,[n,k]])=>button(ic(k)+n,'data-page="'+p+'"','navbtn '+(page===p?'active':''))).join('');
 $('content').innerHTML=(fault?'<div class="syncnote">'+esc(fault)+'</div>':'')+({overview,agents:agentPage,queue:queuePage,activity:activityPage}[page]())+'<div class="connection">'+ic('database')+esc(sourceText())+' · Updated '+esc(clock(data.updated))+button('Data connection','data-connect','textbtn')+'</div>';orbit();if(selected&&$('detail').open)drawDialog()}
function drawDialog(){let body='';if(selected==='connection'){
 body='<div class="dialoghead"><h2>Data connection</h2>'+closeBtn()+'</div><p class="info">'+esc(sourceText())+' · '+esc(clock(data.updated))+'</p><p class="info">The local dashboard reads the workflow database every five seconds. On the hosted dashboard, link the status file from your Baliraja project to follow new runs on this device.</p><p class="code">Baliraja-Agent-Status.json</p>'+button('Choose status file','data-choose','button primary')+(mode==='linked'||mode==='imported'?' '+button('Use workspace feed','data-reset'):'');
 }else{const r=roles.find(v=>v[0]===selected);if(!r)return;const recent=data.reports.filter(v=>v.agent===r[0]);const jobs=data.jobs.filter(v=>v.agent===r[0]);const assigned=assignments(r[0]);body='<div class="dialoghead">'+iconbox(r[3],r[4],r[5])+closeBtn()+'</div><div class="dialogbody"><h2>'+r[1]+'</h2><p class="info">'+r[2]+'</p>'+badge(state(r[0]))+(r[0]==='publisher'?'<h3>Facebook + Instagram</h3><p><a class="button primary" href="publisher.html#now">Post now</a> <a class="button" href="publisher.html#schedule">Schedule for later</a></p>':'')+'<h3>Run status</h3>'+[['Latest command',pretty(jobs[0]?.command)||'No recorded command'],['Latest result',pretty(recent[0]?.outcome)||'No report yet'],['Latest report',clock(recent[0]?.checked_at)],['Total reports',data.counts[r[0]]||0]].map(([k,v])=>'<div class="factline"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'<h3>'+(assigned.length?'Assigned work':'Next action')+'</h3>'+(assigned.length?assigned.map(i=>'<div class="assignment"><strong>'+esc(i.item)+'</strong>'+progress(i)+'<p class="info">'+esc(i.next_action)+'</p></div>').join(''):'<p class="info">'+esc(recent[0]?.next_action||'Waiting for the first recorded handoff.')+'</p>')+button('View agent reports','data-history="'+r[0]+'"')+'</div>'}
 $('dialogContent').innerHTML=body}
function closeBtn(){return '<button class="close" data-close aria-label="Close dialog">×</button>'}
function openDialog(id){selected=id;drawDialog();if(!$('detail').open)$('detail').showModal()}
function valid(v){
 const str=s=>typeof s==='string',date=s=>str(s)&&Number.isFinite(Date.parse(s)),record=o=>o&&typeof o==='object';
 if(!record(v)||v.format!=='baliraja-status-v1'||!date(v.updated)||!Array.isArray(v.jobs)||!Array.isArray(v.items)||!Array.isArray(v.reports)||!record(v.counts)||Object.values(v.counts).some(n=>!Number.isSafeInteger(n)||n<0)
 ||!v.jobs.every(j=>record(j)&&str(j.agent)&&str(j.command)&&date(j.started)&&str(j.outcome))
 ||!v.items.every(i=>record(i)&&str(i.item)&&str(i.owner)&&str(i.outcome)&&str(i.next_action))
 ||!v.reports.every(r=>record(r)&&str(r.agent)&&date(r.checked_at)&&str(r.outcome)&&str(r.trigger)&&str(r.next_action)))throw Error('Choose a valid Baliraja agent status file.');
 return v
}
async function readFile(f){if(f.size>32*1024*1024)throw Error('This file is too large. Choose the exported status JSON.');return valid(JSON.parse(await f.text()))}
function notify(text){$('toast').textContent=text;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),3500)}
async function choose(){try{if(!window.showOpenFilePicker){$('upload').click();return}
 const [h]=await showOpenFilePicker({types:[{description:'Baliraja status feed',accept:{'application/json':['.json']}}]});const f=await h.getFile();data=await readFile(f);handle=h;mode='linked';lastFile=f.lastModified;fault='';render();$('detail').close();notify('Status file linked for this session.')
 }catch(e){if(e.name!=='AbortError'){if(e.name==='SecurityError')$('upload').click();else notify(e.message)}}}
async function refresh(force=false){if(polling)return;polling=true;try{
 if(mode==='linked'){const f=await handle.getFile();if(f.lastModified!==lastFile||force){data=await readFile(f);lastFile=f.lastModified}fault=''}
 else if(mode!=='imported'){const r=await fetch('status.json',{cache:'no-store'});if(!r.ok)throw Error('Status feed unavailable');const next=valid(await r.json());mode=r.headers.get('X-Baliraja-Feed')==='live'?'live':'snapshot';data=next;fault=''}
 }catch(e){fault='Feed unavailable. Showing the last available status.';if(!data)$('content').textContent='Could not load the workspace feed. Reload to try again.'}
 finally{polling=false;if(data){const key=JSON.stringify([data.jobs,data.counts,data.items,data.reports,mode,fault]);if(force||key!==displayKey){displayKey=key;render()}else{const line=document.querySelector('.connection');if(line&&line.childNodes[1]?.nodeType===3)line.childNodes[1].nodeValue=sourceText()+' · Updated '+clock(data.updated)}}}}
document.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.page)nextPage(t.dataset.page);else if(t.dataset.agent)openDialog(t.dataset.agent);else if(t.dataset.filter){filter=t.dataset.filter;render()}
 else if(t.hasAttribute('data-close'))$('detail').close();else if(t.hasAttribute('data-connect')||t.id==='connectNav')openDialog('connection');else if(t.hasAttribute('data-choose'))await choose();
 else if(t.hasAttribute('data-reset')){handle=null;mode='snapshot';$('detail').close();await refresh(true)}
 else if(t.dataset.history){const id=t.dataset.history;location.hash='activity';page='activity';$('detail').close();setTimeout(()=>{agentFilter=id;render()},50)}
 else if(t.id==='menu')document.querySelector('.sidebar').classList.toggle('shown')});
$('detail').addEventListener('close',()=>{selected=null});$('detail').addEventListener('click',e=>{if(e.target===$('detail'))$('detail').close()});
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;$('cardresults').innerHTML=cards(true)}});document.addEventListener('change',e=>{if(e.target.id==='agentFilter'){agentFilter=e.target.value;render()}});
$('upload').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;data=await readFile(f);handle=null;mode='imported';fault='';render();$('detail').close();notify('Snapshot imported.')}catch(e){notify(e.message)}finally{$('upload').value=''}};
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=ic(e.dataset.icon)); $('date').textContent=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',weekday:'short',day:'numeric',month:'short'}).format(new Date())+' · IST';
window.addEventListener('hashchange',route);window.addEventListener('resize',orbit);
(async()=>{route();try{const v=await fetch('checks.json',{cache:'no-store'});if(v.ok)checks=await v.json()}catch{}await refresh(true);setInterval(()=>{if(!document.hidden&&(mode==='linked'||mode==='live'||fault))refresh()},5000)})();
