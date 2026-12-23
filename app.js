const $=id=>document.getElementById(id)
const paths={
  queue:'M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 15h7v6h-7z',
  trend:'M3 4v16h18 M7 14l4-5 4 3 6-8',
  log:'M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h4',
  reset:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',
  plus:'M12 4v16 M4 12h16',
  users:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M8.5 3a4 4 0 1 0 .01 8A4 4 0 0 0 8.5 3 M16 4q6 3 0 7 M18 15q4 1 4 6',
  warn:'M10.3 4Q12 1 13.7 4L22 19Q23 21 20 21H4Q1 21 2 19Z M12 9v5 M12 17v.1',
  clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M12 6v6l4 2',
  check:'M5 12l4 4 10-10',
  shield:'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6Z M8 12l3 3 5-6',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  spark:'M10 3q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9Z M19 1v6 M16 4h6',
  x:'M6 6l12 12 M18 6L6 18'
}
const icon=(name,size=17)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
const money=n=>'₹'+n.toLocaleString('en-IN')
const band=c=>c.risk>=70?'High':c.risk>=40?'Moderate':'Low'
const tone=c=>({High:'red',Moderate:'amber',Low:'green'})[band(c)]
const avatar=c=>`<b class="avatar ${['','blue','amber','green'][+c.id.slice(4)%4]}">${c.name.split(' ').map(s=>s[0]).join('')}</b>`
let data,selected='CUS-10482',page=0,tab=0,filter='Pending',query='',timer,busy=false
const current=()=>data.cases.find(c=>c.id===selected)
const visible=()=>data.cases.filter(c=>(filter==='All'||c.status===filter)&& (c.name+' '+c.id).toLowerCase().includes(query.toLowerCase().trim()))
function notify(message){
  clearTimeout(timer);$('toast').textContent=message
  timer=setTimeout(()=>$('toast').textContent='',4300)
}
async function request(body){
  if(busy)return
  busy=true
  try{
    const res=await fetch('/api',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
    const json=await res.json()
    if(!res.ok)throw Error(json.error)
    data=json
    if(body){
      $('modal').close()
      if(json.warning){const amount=offer.value;detail();offer.value=amount;policy();notify(json.warning);return}
      if(['new','reset'].includes(body.op)){
        selected=json.selected||'CUS-10482';page=tab=0;query='';filter='Pending'
      }else{
        filter='All';query='';tab=0
      }
      notify(({new:'Investigation complete',reset:'Demo restored',approve:'Approved · Action simulated',reject:'Rejected · No action taken',evaluate:'Day 30 · '+current().outcome})[body.op])
    }
    render()
  }catch(e){if($('modal').open)$('modal').close();notify(e.message)}
  finally{busy=false}
}
function metrics(){
  const cases=data.cases,done=cases.filter(c=>c.outcome),retained=done.filter(c=>c.outcome==='Retained').length
  const stats=page===1?[
    ['shield','green','Approved',cases.filter(c=>c.status==='Approved').length],
    ['clock','amber','Awaiting outcome',cases.filter(c=>c.status==='Approved'&&!c.outcome).length],
    ['users','blue','Retained',retained+' / '+done.length],
    ['trend','','Retention rate',done.length?Math.round(100*retained/done.length)+'%':'—']
  ]:[
    ['users','','Customers screened',cases.length],
    ['warn','red','High risk',cases.filter(c=>band(c)==='High').length],
    ['clock','amber','Pending review',cases.filter(c=>c.status==='Pending').length],
    ['shield','green','Actions approved',cases.filter(c=>c.status==='Approved').length]
  ]
  return '<div class="metrics card">'+stats.map(([i,t,label,n])=>`<div class="metric"><div class="tile ${t}">${icon(i,23)}</div><div><small>${label}</small><strong>${n}</strong></div></div>`).join('')+'</div>'
}
function render(){
  $('nav').innerHTML=['Review queue','Outcomes','Audit log'].map((name,i)=>`<button class="${i===page?'active':''}" onclick="go(${i})">${icon(['queue','trend','log'][i])}${name}</button>`).join('')
  $('main').innerHTML=`<div class="title between"><div><h1>${['Retention desk','Retention outcomes','Audit log'][page]}</h1>
  <p>${['Review churn signals and approve personalized retention actions.','Track simulated 30-day results for approved actions.','Inspect decisions, policy checks and simulated actions.'][page]}</p></div>
  <button class="primary" onclick="createCase()">${icon('plus',19)} New investigation</button></div>
  ${page===2?'':metrics()}
  ${page===0?`<div class="desk"><section class="card"><div class="queuehead"><div class="between"><h2>Customers <span class="count" id="count"></span></h2>
  <select aria-label="Review status" id="filter">${['Pending','Approved','Rejected','All'].map(f=>'<option>'+f+'</option>').join('')}</select></div>
  <div class="search">${icon('search')}<input id="search" type="search" placeholder="Search by name or ID" aria-label="Search by name or ID"></div></div>
  <div id="rows"></div></section><section class="card" id="detail"></section></div>`:report()}
  <footer>Synthetic banking data &nbsp;·&nbsp; Offline simulation &nbsp;·&nbsp; No customer contact</footer>`
  if(page===0){
    $('filter').value=filter;$('search').value=query
    $('filter').onchange=e=>{filter=e.target.value;tab=0;list()}
    $('search').oninput=e=>{query=e.target.value;tab=0;list()}
    list()
    const row=document.querySelector('.selected')
    if(row)$('rows').scrollTop=row.offsetTop-$('rows').firstElementChild.offsetTop
  }
}
function go(n){page=n;render()}
function openCase(id){selected=id;filter='All';query='';tab=0;go(0);window.scrollTo(0,0)}
function list(){
  const rows=visible()
  if(!rows.some(c=>c.id===selected))selected=rows[0]?.id
  $('count').textContent=rows.length
  $('rows').innerHTML=rows.map(c=>`<button class="row ${c.id===selected?'selected':''}" onclick="selected='${c.id}';tab=0;list()">
  ${avatar(c)}<span>${c.name}<small>${c.id} · ${filter==='All'?c.status:c.city}</small></span><b class="pill ${tone(c)}">${c.risk}%</b></button>`).join('')||'<p class="pad">No matching customers.</p>'
  detail()
}
function chart(c){
  const vals=c.balances,top=vals[0]*1.12
  const pts=vals.map((v,i)=>[47+52*i,112-v/top*105])
  const points=pts.map(p=>p.join(',')).join(' ')
  return `<svg class="chart" role="img" aria-label="Monthly balances from July through December" viewBox="0 0 325 140">
  <defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#7763f2" stop-opacity=".25"/><stop offset="1" stop-color="#7763f2" stop-opacity=".01"/></linearGradient></defs>
  ${[0,1,2,3].map(i=>`<path d="M47 ${112-i*35}h260" stroke="#e4e6f0" stroke-dasharray="4 3"/><text x="0" y="${116-i*35}">₹${Math.round(top*i/3000)}k</text>`).join('')}
  <polygon points="47,112 ${points} 307,112" fill="url(#fill)"/><polyline points="${points}" stroke="#6952e7" stroke-width="2.8" stroke-linejoin="round" fill="none"/>
  ${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3.5" stroke="#6952e7" fill="white" stroke-width="2"><title>${money(vals[i])}</title></circle><text x="${x}" y="135" text-anchor="middle">${['Jul','Aug','Sep','Oct','Nov','Dec'][i]}</text>`).join('')}</svg>`
}
const date=t=>new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})
function detail(){
  const c=current()
  if(!c){$('detail').innerHTML='<p class="pad">Change the search or status filter to review a case.</p>';return}
  $('detail').innerHTML=`<div class="casehead between"><div class="flex">${avatar(c)}<div><h2>${c.name}</h2><small>${c.id} &nbsp;·&nbsp; ${c.city} &nbsp;·&nbsp; ${c.years} years with bank</small></div></div>
  <div class="pill ${tone(c)}"><i></i>${c.risk}% · ${band(c)} churn risk</div></div>
  <div class="tabbar">${['Overview','Evidence','Agent trace'].map((t,i)=>`<button class="${i===tab?'active':''}" onclick="tab=${i};detail()">${t}</button>`).join('')}</div>
  <div class="content">${tab===0?overview(c):tab===1?evidence(c):`<div class="timeline">${data.events.filter(e=>e.id===selected).reverse().map(e=>`<div class="event"><div class="between"><b>${e.actor}</b><small>${date(e.time)}</small></div><p>${e.message}</p></div>`).join('')}</div>`}</div>`
}
function overview(c){
  const blocked=data.events.find(e=>e.id===c.id&&e.message.startsWith('Blocked'))
  return `<div class="evidence"><div><div class="between"><h3>Account balance</h3><b class="pill ${c.drop_pct?'red':'green'}">${c.drop_pct?'↘ ':''}${c.drop_pct}%</b></div>${chart(c)}</div>
  <div class="signals"><h3>Customer signals</h3>
  ${[['Current balance',money(c.balances[5])],['Open complaints',c.complaints],['Card activity',c.card?'Inactive':'Active'],['Salary credit',c.salary?'Missing':'Received']].map(([key,value])=>`<div class="line"><span class="muted">${key}</span><b>${value}</b></div>`).join('')}</div></div>
  <div class="rec"><div class="between"><b class="flex label">${icon('spark')} RECOMMENDATION</b><span class="pill green">${icon('shield',14)} Policy passed</span></div>
  <h3>${c.action}</h3><p>${c.detail}</p></div>
  ${c.status==='Pending'?`<form id="approval" class="actions" onsubmit="event.preventDefault();request({op:'approve',id:selected,offer:$('offer').valueAsNumber})">
  <label>Incentive (₹)<input id="offer" type="number" required min="0" max="100000" value="0" oninput="policy()"></label>
  <button type="button" onclick="reject()">${icon('x')}Reject</button><button class="primary">${icon('check')}Approve action</button></form>
  <small id="limit">Optional incentive · ₹2,000 maximum</small>
  ${blocked?'<p style="color:#b73642">Last blocked attempt · '+blocked.message+'</p>':''}`:`<div class="actions"><small>${c.status==='Rejected'?'Rejected · No action taken':'Approved · '+money(c.offer)+' incentive · Simulated'}</small>
  ${c.status==='Approved'?(c.outcome?'<b>Day 30 · '+c.outcome+'</b>':'<button class="primary" onclick="evaluateCase()">Simulate 30 days</button>'):''}
  <button onclick="filter='Pending';query='';render()">Pending queue</button></div>`}`
}
function policy(){
  const over=$('offer').valueAsNumber>2000
  const badge=document.querySelector('.rec .pill')
  badge.className='pill '+(over?'red':'green')
  badge.innerHTML=icon('shield',14)+(over?' Policy conflict':' Policy passed')
  $('limit').textContent=over?'Above ₹2,000 · Approval will be blocked and logged.':'Optional incentive · ₹2,000 maximum'
}
function evaluateCase(){request({id:selected,op:'evaluate'})}
function evidence(c){
  return `<h3>Risk drivers</h3><p>${c.drivers.join(' · ')}</p>
  <div class="rec"><h3>How the score works</h3><p>Logistic regression uses six-month balance decline, complaint count, card inactivity and missing salary credits. Drivers are ordered by their contribution to the model score. A score of 70% or higher is high risk.</p>
  <p>Trained on 3,000 synthetic examples. Accuracy on 500 held-out synthetic examples at a 50% threshold was ${(100*data.accuracy).toFixed(1)}%. These estimates have no real-world validation.</p></div>
  <h3>Open complaints</h3><p>${c.topics.join(' · ')||'None'}</p><br><h3>Monthly balances</h3>
  ${c.balances.map((b,i)=>`<div class="line">${['July','August','September','October','November','December'][i]}<b>${money(b)}</b></div>`).join('')}`
}
function report(){
  const outcomes=page===1
  const rows=outcomes?data.cases.filter(c=>c.status==='Approved').map(c=>[c.id,c.name,c.action,money(c.offer),c.outcome||'Awaiting simulation']):
  data.events.map(e=>[e.id,date(e.time),e.actor,e.message])
  return `<div class="card table"><table><thead><tr>${(outcomes?['Customer','Name','Action','Incentive','Day 30']:['Customer','Time','Actor','Event']).map(t=>'<th>'+t+'</th>').join('')}</tr></thead>
  <tbody>${rows.map(([id,...values])=>`<tr><td><button class="plain purple" style="white-space:nowrap" onclick="openCase('${id}')">${id}</button></td>${values.map(v=>'<td>'+v+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`
}
function modal(title,description,submit,fields,action){
  $('modal').innerHTML=`<h2>${title}</h2><p>${description}</p><form>${fields}<div class="actions"><button type="button" onclick="$('modal').close()">Cancel</button><button class="primary">${submit}</button></div></form>`
  $('modal').querySelector('form').onsubmit=e=>{e.preventDefault();action(new FormData(e.target))}
  $('modal').showModal()
}
function createCase(){
  modal('New investigation','Create a synthetic customer and run the model and policy checks.','Run investigation',
  `<div class="fields"><label>Balance decline (%)<input name="drop" type="number" min="0" max="100" required value="70"></label>
  <label>Open complaints<input name="count" type="number" min="0" max="4" value="3" required></label>
  <label>Card activity<select name="card"><option value="1">Inactive</option><option value="0">Active</option></select></label>
  <label>Salary credit<select name="salary"><option value="1">Missing</option><option value="0">Received</option></select></label></div>`,
  form=>request({op:'new',...Object.fromEntries([...form].map(([k,v])=>[k,Number(v)]))}))
}
function reject(){modal('Reject recommendation?','This closes the case without simulating an action.','Reject action','',()=>request({op:'reject',id:selected}))}
$('reset').innerHTML=icon('reset',19)
$('reset').onclick=()=>modal('Reset demo?','This removes your demo cases and decisions and restores the original 12 customers.','Reset demo','',()=>request({op:'reset'}))
request()

