const $=s=>document.querySelector(s), main=$('main'), csrf=$('meta[name=csrf]').content
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const enc=encodeURIComponent, link=(url,label,cls='')=>`<a class="${cls}" href="#${url}">${esc(label)}</a>`
const opts=(values,current)=>values.map(v=>`<option ${v===current?'selected':''}>${esc(v)}</option>`).join('')
const select=(id,label,values,current)=>`<label>${label}<select id="${id}">${opts(values,current)}</select></label>`
const field=(id,label,max=140)=>`<label>${label}<input id="${id}" required maxlength="${max}"></label>`
const btn=(id,label,cls='')=>`<button type="button" id="${id}" class="${cls}">${label}</button>`
const grid=s=>'<div class="grid">'+s+'</div>', panel=s=>'<div class="panel">'+s+'</div>'
const types=['Reviewer','Notes','Study guide','Flashcards','Quiz']
let D,R,P,sources,historyData=JSON.parse(localStorage.studyshare||'{}')
const unit=p=>D.units.find(u=>u.programs.some(a=>a.name===p))
const theme=p=>main.style.setProperty('--c',unit(p)?.color||'#231f20')
const tracks=p=>p.tracks.length?p.tracks:['']
const page=(title,body,narrow=false)=>{document.title=title+' · StudyShare';main.innerHTML=`<div class="wrap ${narrow?'narrow':''}"><h2>${esc(title)}</h2>${body}</div>`}
async function api(path,data){
 const form=data instanceof FormData
 const res=await fetch('/'+path,data?{method:'POST',headers:{'X-CSRF-TOKEN':csrf,...(form?{}:{'Content-Type':'application/json'})},body:form?data:JSON.stringify(data)}:{})
 if(res.redirected){location.assign("/login");return new Promise(()=>{})}
 if(!res.ok)throw Error((await res.text()).slice(0,240)||'Refresh and try again')
 return data?null:res.json()
}
window.onunhandledrejection=e=>alert(e.reason.message)
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('#links').classList.toggle('open'))
const periods=['Prelims','Midterms','Finals','Whole semester']
const periodNames=['All periods',...periods]
function periodMatches(e,selected){
 return selected==='All periods'||e.period===selected
}
function meta(r){
 const e=r.entry,p=e.place
 return `<span class="tag">${esc(e.type)}</span> <span class="tag">${esc(e.period||'Period unassigned')}</span><h3>${esc(e.title)}</h3>${esc(e.subject)} · ${esc([p.program,p.track].filter(Boolean).join(' / '))}<p class="muted">${esc(e.author)} · ${r.date} · ${r.bytes?Math.ceil(r.bytes/1024)+' KB':e.items.length+' items'}</p>`
}
function saveControl(id){
 const saved=Boolean(historyData[id]?.saved)
 return `<button class="soft bookmark" type="button" data-save="${id}" aria-pressed="${saved}">${saved?'✓ Saved':'Save'}</button>`
}
main.addEventListener('click',event=>{
 const button=event.target.closest('[data-save]')
 if(!button)return
 const id=button.dataset.save,state=historyData[id]??={}
 state.saved=!state.saved
 localStorage.studyshare=JSON.stringify(historyData)
 if(location.hash==='#study'){route();return}
 for(const el of document.querySelectorAll('[data-save="'+id+'"]')){
  el.setAttribute('aria-pressed',String(state.saved))
  el.textContent=state.saved?'✓ Saved':'Save'
 }
})
function folders(list,base,rows){
 const sorted=[...list].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))
 return `<div class="row"><h3>Subjects</h3><span class="muted">${list.length} folders</span></div><div class="stack">${sorted.map(s=>{
  const count=rows(s.name).length
  const [code,...title]=s.name.split(' · ')
  return `<a class="folder" href="#${base}/${enc(s.name)}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/><path d="M2 10h20"/></svg><div><b>${esc(code)}</b><div>${esc(title.join(' · '))}</div></div><span class="muted">${count||'Empty'}${count===1?' resource':count?' resources':''}</span>›</a>`
 }).join('')}</div>`
}
function cards(rows){
 return rows.length?'<div class="stack">'+rows.map(r=>`<article class="file-row" style="--c:${unit(r.entry.place.program).color}"><div>${meta(r)}</div><div class="actions">${saveControl(r.id)}${link('resource/'+r.id,'Details →')} ${r.bytes?` · <a target="_blank" href="/pdf/${r.id}">Preview</a> · <a href="/pdf/${r.id}?download=true">Download</a>`:''}</div></article>`).join('')+'</div>':panel('No approved materials here yet. '+link('share','Share a resource →'))
}
function logo(u){
 return Object.hasOwn(sources.units,u.code)?`<img class="seal" src="/logos/${enc(u.code)}.png" alt="${esc(u.code)}">`:`<strong>${esc(u.code)}</strong>`
}
function reference(name,track){
 const ref=sources.programs[name]?.[track]
 if(!ref)return ''
 return `<div class="source"><a href="${esc(ref.url)}" target="_blank" rel="noopener">${esc(ref.label)} ↗</a> · ${ref.terms.length?'Confirm your cohort with HAU.':'Subject placements are awaiting verification.'}</div>`
}
function home(){
 main.innerHTML=$('#landing').innerHTML
 if(innerWidth<600)$('#search input').placeholder='Search the library'
 $('#units').innerHTML=D.units.map(u=>`<a class="unit" style="--c:${u.color}" href="#programs/${enc(u.code)}">${logo(u)}${esc(u.name.replace(/^(School|College) of |^HAU /,''))}</a>`).join('')
 if(R.length)$('#recent').innerHTML='<h3>Featured for study</h3>'+cards([...new Map([...R].reverse().map(r=>[r.entry.type,r])).values()].slice(0,3))+'<h3>Recently approved</h3>'+cards(R.slice(0,3))
 $('#search').onsubmit=e=>{e.preventDefault();location.hash='search/'+enc($('#search input').value)}
}
const path=(...a)=>'library/'+a.map(enc).join('/')
function programs(code='',query=''){
 page('Schools and programs',`<div class="row"><label>Search<input id="query" value="${esc(query)}"></label>${select('school','Academic unit',['All units',...D.units.map(u=>u.code)],code)}</div><div id="results"></div>`)
 function draw(){
  let q=$('#query').value.toLowerCase(),school=$('#school').value
  $('#results').innerHTML=D.units.filter(u=>school==='All units'||u.code===school).map(u=>{
   let body=u.programs.filter(p=>!p.archived&&[u.name,u.code,p.name,...p.tracks].join(' ').toLowerCase().includes(q)).map(p=>link(path(p.name,tracks(p)[0]),p.name+' · '+R.filter(r=>r.entry.place.program===p.name).length+' resources')+p.tracks.map(t=>link(path(p.name,t),'↳ '+t)).join('')).join('')
   return body?`<details style="--c:${u.color}" ${q||school===u.code?'open':''}><summary>${logo(u)}${esc(u.code)} · ${esc(u.name)}</summary>${body}</details>`:''
  }).join('')||'No matching programs.'
 }
 $('#query').oninput=$('#school').onchange=draw;draw()
}
function locationFields(p=P[0],t=tracks(p)[0],year=p.years[0],term=p.terms[0]){
 return `<div class="row">${select('program','Program',P.map(a=>a.name),p.name)}${p.tracks.length?select('track','Track',p.tracks,t):''}${select('year','Year',p.years.map(x=>x||'Unassigned'),+year||'Unassigned')}${select('term','Term',p.terms,term)}</div>`
}
const place=()=>({program:$('#program').value,track:$('#track')?.value||'',year:+$('#year').value||0,term:$('#term').value})
function subjects(){
 const loc=place()
 return D.subjects.filter(s=>s.places.some(a=>Object.keys(a).every(k=>loc[k]===a[k])))
}
function syncTerm(){
 const unassigned=$('#year').value==='Unassigned'
 const loc=place()
 const offered=new Set(D.subjects.flatMap(s=>s.places.filter(a=>a.program===loc.program&&a.track===loc.track&&a.year===loc.year).map(a=>a.term)))
 for(const o of $('#term').options){
  o.disabled=unassigned!==(o.value==='Unassigned term')||(!$('#subjectName')&&offered.size>0&&!offered.has(o.value))
 }
 if($('#term').selectedOptions[0]?.disabled)$('#term').value=Array.from($('#term').options).find(o=>!o.disabled)?.value
}
function library(name,t,y,term,subject,period){
 const p=P.find(a=>a.name===name)
 if(!p)return programs()
 if(!tracks(p).includes(t))t=tracks(p)[0]
 theme(name)
 page(name,`<p>${logo(unit(name))} ${link('programs','HAU')} / ${link('programs/'+enc(unit(name).code),unit(name).name)} / ${esc(name)}</p>${reference(name,t??tracks(p)[0])}${locationFields(p,t,y,term)}<div id="folders"></div>`)
 syncTerm()
 $('.row').onchange=e=>{syncTerm();const a=place();location.hash=e.target.id==='program'?path(a.program):path(...Object.values(a))}
 const list=subjects(),base=path(...Object.values(place())),rows=s=>R.filter(r=>r.entry.subject===s)
 if(subject&&list.some(s=>s.name===subject)){
  const selected=periodNames.includes(period)?period:'All periods'
  const folder=base+'/'+enc(subject)
  const materials=rows(subject)
  const nav=periodNames.map(label=>{
   const count=materials.filter(r=>periodMatches(r.entry,label)).length
   return `<a href="#${folder}/${enc(label)}" ${label===selected?'aria-current="page"':''}>${label} <span>${count}</span></a>`
  }).join('')
  $('#folders').innerHTML=link(base,'← Subjects')+`<h3>${esc(subject)}</h3><div class="periods" role="navigation" aria-label="Exam period">${nav}</div><div class="row">${select('type','Resource type',['All',...types])}<div id="contribute"></div></div><div id="list"></div>`
  const draw=()=>{
   const type=$('#type').value
   const visible=materials.filter(r=>periodMatches(r.entry,selected)&&(type==='All'||r.entry.type===type))
   $('#list').innerHTML=visible.length?cards(visible):panel('No materials here yet.')
   const args=[type==='All'?'Reviewer':type,...Object.values(place()),subject,selected]
   $('#contribute').innerHTML=link('share/'+args.map(enc).join('/'),'Add a resource','btn')
  }
  $('#type').onchange=draw;draw()
 }else $('#folders').innerHTML=list.length?folders(list,base,rows):panel('No subjects listed for this term yet. A moderator can add curriculum placements.')
}
function catalog(route,q=''){
 let type={flashcards:'Flashcards',quizzes:'Quiz'}[route]
 page(({reviewers:'Reviewers',quizzes:'Practice quizzes',flashcards:'Flashcards',search:'Search the library'})[route],`<div class="row">${link('share/'+(type||'Reviewer'),type==='Quiz'?'Create quiz':type?'Create deck':'Share a resource','btn')}</div><label>Search<input id="query" value="${esc(q)}"></label><details id="filters" ${innerWidth>760?'open':''}><summary>Filters</summary><div class="row">${select("period","Exam period",periodNames)}${select('program','Program',['All programs',...P.map(p=>p.name)])}${select('subject','Subject',['All subjects',...D.subjects.map(s=>s.name)])}${type?'':select('type','Type',['All types',...types.slice(0,route==='search'?5:3)])}</div></details><div id="results"></div>`)
 function draw(){
  const q=$('#query').value.toLowerCase(),p=$('#program').value,s=$('#subject').value,k=type||$('#type').value
  theme(p)
  const hits=route==='search'&&q?D.subjects.filter(x=>x.name.toLowerCase().includes(q)&&(s==='All subjects'||s===x.name)).flatMap(x=>x.places.filter(a=>p==='All programs'||a.program===p).map(a=>link(path(a.program,a.track,a.year,a.term,x.name),x.name+' · '+[a.program,a.track,a.year?'Year '+a.year:'',a.term].filter(Boolean).join(' / '),'unit'))):[]
  const matches=route==='search'&&q?P.filter(x=>[x.name,...x.tracks,unit(x.name).code,unit(x.name).name].join(' ').toLowerCase().includes(q)).map(x=>link(path(x.name),x.name,'unit')).join(''):''
  $('#results').innerHTML=grid(matches)+(hits.length?`<h3>Subject folders (${hits.length})</h3>${grid(hits.join(''))}<h3>Resources</h3>`:'')+cards(R.filter(({entry:e})=>periodMatches(e,$('#period').value)&&(p==='All programs'||e.place.program===p||D.subjects.find(x=>x.name===e.subject)?.places.some(x=>x.program===p))&&(s==='All subjects'||e.subject===s)&&(k==='All types'||k===e.type)&&(route!=='reviewers'||types.indexOf(e.type)<3)&&[e.title,e.description,e.author,e.subject,e.period,e.place.program,e.place.track,unit(e.place.program).code].join(' ').toLowerCase().includes(q)))
 }
 $('#query').oninput=$('#filters').onchange=draw;draw()
}
function bindPlace(draw){
 $('#where').onchange=e=>{
  if(e.target.id==='program')$('#where').innerHTML=locationFields(P.find(p=>p.name===e.target.value))
  syncTerm();draw()
 }
 syncTerm();draw()
}
function share(type,name,t,y,term,subject,period,editing){
 if(typeof editing!=='object')editing=null
 const program=P.find(p=>p.name===name)||P[0]
 page(editing?'Edit or move resource':'Share a resource',`<form id="submission" class="panel">${select('type','Resource type',types,type)}${select('period','Exam period',periods,periods.includes(period)?period:'Whole semester')}<div id="where">${locationFields(program,t,y,term)}</div><div id="subjectBox"></div>${field('author','Contributor display name (self-reported)',80)}${field('title','Title')}<label>Description<textarea required maxlength="1500" id="description"></textarea></label><div id="editor"></div><label><input type="checkbox" required> I own this work or have permission to share it. It contains no restricted exam material.</label><button id="submit">Submit for review</button></form>`,true)
 if(editing){
  const e=editing.entry
  $('#submission').insertAdjacentHTML('afterbegin',`<p><b>${esc(editing.status)} · #${editing.id}</b><br>${esc(locationName(e.place))} · ${esc(e.subject)} · ${esc(e.period||'Period unassigned')}</p><p>Saving keeps the current approval status. Changes to approved materials are public immediately.</p>`)
  $('#submission input[type=checkbox]').closest('label').remove()
  $('#submit').textContent='Save changes'
  $('#submit').insertAdjacentHTML('afterend',' '+btn('cancelEdit','Cancel','soft'))
  $('#cancelEdit').onclick=workspace
  for(const k of ['author','description','title'])$('#'+k).value=e[k]
  if(editing.bytes)$('#type').innerHTML=opts(types.slice(0,3),e.type)
  else $('#type').disabled=true
  if(!e.period)$('#period').innerHTML=opts(['Period unassigned',...periods],'Period unassigned')
 }
 bindPlace(()=>{
  theme(place().program)
  const names=subjects().map(s=>s.name)
  $('#subjectBox').innerHTML=reference(place().program,place().track)+(names.length?select('subject','Subject',names):panel('No subjects listed for this term. Choose another placement or ask the moderator to add a subject.'))
  if(names.includes(subject))$('#subject').value=subject
  else if(editing&&names.length){
   $('#subject').insertAdjacentHTML('afterbegin','<option value="">Choose the new subject</option>')
   $('#subject').value=''
   $('#subject').required=true
  }
  $('#submit').disabled=!names.length
 })
 function editor(){
  const t=$('#type').value
  if(types.indexOf(t)<3){
   if(editing&&!['Approved','Pending'].includes(editing.status)){
    $('#editor').textContent='Review closed. Only the file details and location can be changed.'
    return
   }
   const keep=!!editing
   $('#editor').innerHTML=`<label>${keep?'Replace PDF (optional)':'PDF'} · maximum 10 MB<input type="file" ${keep?'':'required'} id="file" accept="application/pdf,.pdf"></label>`
   return
  }
  const quiz=t==='Quiz'
  $('#editor').innerHTML='<div id="items"></div>'+btn('add',quiz?'Add question':'Add card','soft')
  function add(){
   const box=document.createElement('fieldset')
   box.className='panel'
   box.innerHTML=`<label>${quiz?'Question':'Front'}<textarea required maxlength="1500"></textarea></label>`+(quiz?[1,2,3,4].map(n=>`<label>Choice ${n}<input required maxlength="500"></label>`).join('')+'<label>Correct choice<select>'+opts([1,2,3,4])+'</select></label>':'')+`<label>${quiz?'Explanation':'Back'}<textarea required maxlength="1500"></textarea></label><button type="button" class="soft">Remove</button>`
   box.querySelector('button').onclick=()=>{if($('#items').childElementCount>1)box.remove()}
   $('#items').append(box)
  }
  $('#add').onclick=add;add()
 }
 if(!editing)$('#type').onchange=editor
 editor()
 if(editing&&!editing.bytes)editing.entry.items.forEach((item,i)=>{
  if(i)$('#add').click()
  const box=$('#items').lastElementChild
  const [q,a]=box.querySelectorAll('textarea')
  q.value=item.question
  a.value=type==='Quiz'?item.explanation:item.answer
  if(type==='Quiz'){
   box.querySelectorAll('input').forEach((input,j)=>input.value=item.choices[j])
   box.querySelector('select').value=item.choices.indexOf(item.answer)+1
  }
 })
 $('#submission').onsubmit=async e=>{
  e.preventDefault()
  const items=Array.from(document.querySelectorAll('fieldset'),box=>{
   const [q,a]=box.querySelectorAll('textarea'), choices=Array.from(box.querySelectorAll('input'),x=>x.value.trim())
   return {question:q.value.trim(),choices,answer:choices.length?choices[box.querySelector('select').value-1]:a.value.trim(),explanation:choices.length?a.value.trim():''}
  })
  const data=new FormData()
  data.append('payload',JSON.stringify({...Object.fromEntries(['type','author','title','description','subject'].map(k=>[k,$('#'+k).value.trim()])),period:$('#period').value==='Period unassigned'?null:$('#period').value,permission:true,place:place(),items}))
  if($('#file')?.files.length)data.append('file',$('#file').files[0])
  $('#submit').disabled=true
  try{
   if(editing){
    if(!confirm('Save “'+$('#title').value+'” to '+locationName(place())+' / '+$('#subject').value+' / '+$('#period').value+'?'+($('#file')?.files.length?' The current PDF will be replaced.':'')))return
    data.append('revision',editing.revision)
    await api('admin/'+editing.id+'/edit',data)
    return workspace()
   }
   await api('submit',data);page('Submitted for review',panel('Pending moderator approval. Your resource will appear in the library once approved.<p>'+link('home','Return home')+'</p>'));scrollTo(0,0)}
  finally{if($('#submit'))$('#submit').disabled=false}
 }
}
function resource(id){
 const r=R.find(r=>r.id==id)
 if(!r)return page('Resource unavailable',link('home','Home'))
 const e=r.entry,items=e.items,n=items.length
 theme(e.place.program)
 const state=historyData[id]??={};state.viewed=Date.now()
 function save(){localStorage.studyshare=JSON.stringify(historyData)}
 save()
 page(e.title,panel(saveControl(r.id)+meta(r).replace(/<h3>.*?<\/h3>/s,'')+esc(e.description))+'<div id="tool"></div>',true)
 const tool=$('#tool')
 if(r.bytes){
  tool.innerHTML=`<div class="actions"><a class="btn" target="_blank" href="/pdf/${id}">Preview PDF ↗</a><a href="/pdf/${id}?download=true">Download PDF</a>${btn('done',state.done?'Completed':'Mark complete','soft')}</div>`
  $('#done').onclick=()=>{state.done=!state.done;save();resource(id)}
  return
 }
 const content=r.studyVersion
 if((state.content&&state.content!==content)||(state.order&&state.order.length!==n)){
  delete state.order;delete state.index;delete state.answers;delete state.score;state.done=false
 }
 state.content=content
 const quiz=e.type==='Quiz'
 let order=state.order??items.map((_,i)=>i),index=state.index||0,answers=state.answers??{}
 function restart(){state.done=false;state.score=null;answers={};index=0;draw()}
 function draw(){
  Object.assign(state,{index,answers,order});save()
  if(quiz&&state.done){
   tool.innerHTML=`<h3>Score　${state.score} / ${n}</h3>${btn('reset','Try again')}`+items.map((x,i)=>panel(`<b>${answers[i]===x.answer?'Correct':'Incorrect'} · ${esc(x.question)}</b><p>Your answer — ${esc(answers[i]||'Skipped')}</p><p>Correct answer — ${esc(x.answer)}</p>${esc(x.explanation)}`)).join('')
   $('#reset').onclick=restart;return
  }
  const k=order[index],x=items[k]
  tool.innerHTML=`<div class="row"><b>${quiz?'Question':'Card'} ${index+1} / ${n}</b>${quiz?Object.keys(answers).length+' answered':Object.values(answers).filter(v=>v==='Known').length+' known'}</div><progress max="${n}" value="${index+1}"></progress>`+
   (quiz?panel('<h3>'+esc(x.question)+'</h3>'+x.choices.map((a,i)=>`<label><input type="radio" name="choice" value="${i}" ${answers[k]===a?'checked':''}> ${esc(a)}</label>`).join('')):btn('flip',esc(x.question)+'<br><small>Flip card</small>','card')+`<p>${answers[k]||'Unrated'}</p>`)+
   '<div class="row">'+btn('prev','← Previous','soft')+btn('next','Next →','soft')+'</div><div class="actions">'+(quiz?btn('finish','Submit quiz'):btn('known','Known')+btn('review','Review again','soft')+btn('shuffle','Shuffle','soft'))+btn('reset','Restart','soft')+'</div>'
  $('#prev').disabled=index===0;$('#next').disabled=index===n-1
  $('#prev').onclick=()=>{index--;draw()};$('#next').onclick=()=>{index++;draw()};$('#reset').onclick=restart
  if(quiz){
   tool.onchange=e=>{answers[k]=x.choices[e.target.value];draw()}
   $('#finish').onclick=()=>{
    if(Object.keys(answers).length<n&&!confirm('Submit with unanswered questions?'))return
    state.score=items.filter((a,i)=>a.answer===answers[i]).length;state.done=true;draw()
   }
  }else{
   let back=false
   $('#flip').onclick=()=>{$('#flip').textContent=(back=!back)?x.answer:x.question}
   for(const [id,label] of [['known','Known'],['review','Review again']])$('#'+id).onclick=()=>{
    answers[k]=label;state.done=items.every((_,i)=>answers[i]==='Known');if(index<n-1)index++;draw()
   }
   $('#shuffle').onclick=()=>{for(let i=n-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[order[j],order[i]]=[order[i],order[j]]}index=0;draw()}
  }
 }
 draw()
}
const locationName=p=>[p.program,p.track,p.year?'Year '+p.year:'',p.term].filter(Boolean).join(' / ')
const samePlace=(a,b)=>['program','track','year','term'].every(k=>a[k]===b[k])
const adminState={tab:'Pending',query:'',school:'All programs',period:'All periods',place:null}
async function workspace(){
 theme('')
 scrollTo(0,0)
 D=await api('directory')
 P=D.units.flatMap(u=>u.programs).filter(p=>!p.archived)
 await moderate()
}
function subjectEditor(subject,from,count){
 const p=P.find(x=>x.name===from.program)
 page('Edit or move subject',panel(`<p>${esc(locationName(from))}</p><p>Changes apply to this placement and its ${count} linked resources, including Trash. Other placements stay unchanged.</p>${field('subjectName','Subject code and title',300)}<h3>Destination</h3><div id="where">${locationFields(p,from.track,from.year,from.term)}</div><div class="actions">${btn('saveSubject','Save changes')}${btn('cancel','Cancel','soft')}${btn('deleteSubject','Delete placement','danger')}</div><p class="muted">${count?'Move linked resources first to enable deletion. Restore or permanently remove linked items in Trash.':'Deleting removes only this placement.'}</p>`),true)
 scrollTo(0,0)
 $('#subjectName').value=subject.name
 bindPlace(()=>theme(place().program))
 $('#cancel').onclick=workspace
 $('#deleteSubject').disabled=count>0
 async function apply(remove){
  const destination=place(),newName=$('#subjectName').value.trim()
  const message=remove?'Delete '+subject.name+' from '+locationName(from)+'?':'Save “'+newName+'” in '+locationName(destination)+' with '+count+' linked resources?'
  if(!remove&&newName!==subject.name&&D.subjects.some(x=>x.name===newName)&&!confirm('This name already exists. Link this placement to the shared subject? Students in its other placements will see the same resources.'))return
  if(!confirm(message))return
  await api('admin/subject',{name:subject.name,from,newName,destination,expected:count,remove})
  adminState.place=remove?from:destination
  adminState.query=''
  await workspace()
 }
 $('#saveSubject').onclick=()=>apply(false)
 $('#deleteSubject').onclick=()=>apply(true)
}
async function moderate(){
 const rows=await api('admin/list')
 const state=adminState
 const tabs=['Pending','Resources','Subjects','Trash']
 const total=tab=>rows.filter(r=>tab==='Trash'?r.deleted:!r.deleted&&(tab==='Resources'||r.status==='Pending')).length
 page('Moderator workspace',`<div class="row"><span class="muted">Manage shared materials and academic folders.</span><a href="/logout">Sign out</a></div><div class="periods" id="adminTabs">${tabs.map(tab=>`<button class="${state.tab===tab?'':'soft'}" aria-pressed="${state.tab===tab}" type="button" value="${tab}">${tab} ${tab==='Subjects'?'':'('+total(tab)+')'}</button>`).join('')}</div><div id="manager"></div>`,true)
 $('#adminTabs').onclick=e=>{
  if(e.target.tagName!=='BUTTON')return
  Object.assign(state,{tab:e.target.value,query:'',school:'All programs',period:'All periods'})
  moderate()
 }
 if(state.tab==='Subjects'){
  const a=state.place,p=P.find(x=>x.name===a?.program)||P[0]
  $('#manager').innerHTML=`<h3>Subject folders</h3><div id="where">${locationFields(p,a?.track,a?.year,a?.term)}</div>
   <details><summary>Add a subject or link an existing one</summary>${field('subjectName','Subject name',300)}<datalist id="names">${opts(D.subjects.map(s=>s.name))}</datalist>${btn('create','Add placement')}</details>
   <div id="placements"></div>
   <details><summary>Advanced directory settings</summary><p>Archive retired programs and keep existing placements with submissions.</p><textarea aria-label="Directory JSON" style="height:400px">${esc(JSON.stringify(D,null,2))}</textarea>${btn('update','Save directory')}</details>`
  $('#subjectName').setAttribute('list','names')
  bindPlace(()=>{
   const from=place(),list=subjects()
   state.place=from
   $('#placements').innerHTML=list.length?'<div class="stack"></div>':panel('No subjects here yet.')
   for(const s of list){
    const count=rows.filter(r=>r.entry.subject===s.name&&samePlace(r.entry.place,from)).length
    const el=document.createElement('article')
    el.className='file-row'
    el.innerHTML=`<div><b>${esc(s.name)}</b><div class="muted">${count} linked here · ${s.places.length} placements</div></div><button class="soft">Edit / Move</button>`
    el.querySelector('button').onclick=()=>subjectEditor(s,from,count)
    $('#placements .stack').append(el)
   }
  })
  async function save(d){await api('admin/directory',d);await workspace()}
  $('#update').onclick=()=>save(JSON.parse($('textarea').value))
  $('#create').onclick=()=>{
   const name=$('#subjectName').value.trim(),d=structuredClone(D)
   let s=d.subjects.find(x=>x.name===name)
   if(!s){s={name,places:[]};d.subjects.push(s)}
   if(!subjects().some(x=>x.name===name))s.places.push(place())
   return save(d)
  }
  return
 }
 const trash=state.tab==='Trash'
 $('#manager').innerHTML=`<h3>${trash?'Trash':state.tab==='Pending'?'Pending review':'All resources'}</h3>${trash?'<p>Deleted materials stay private and use storage until permanently deleted.</p>':''}
  <label>Search materials<input id="find" type="search" placeholder="Title, contributor, subject or status" value="${esc(state.query)}"></label>
  <div class="row">${select('program','Program',['All programs',...P.map(x=>x.name)],state.school)}${select('period','Exam period',periodNames,state.period)}</div><div id="pending"></div>`
 function draw(){
  const q=$('#find').value.toLowerCase().trim()
  Object.assign(state,{query:$('#find').value,school:$('#program').value,period:$('#period').value})
  $('#pending').replaceChildren()
  for(const r of rows){
   const e=r.entry,l=locationName(e.place)
   if(r.deleted!==trash||state.tab==='Pending'&&r.status!=='Pending'||state.school!=='All programs'&&state.school!==e.place.program||!periodMatches(e,state.period)||![r.status,e.title,e.author,e.type,e.subject,l].join(' ').toLowerCase().includes(q))continue
   const el=document.createElement('article')
   el.className='panel'
   const preview=r.bytes?(r.status==='Pending'||r.status==='Approved'?`<a target="_blank" rel="noopener" href="/admin/pdf/${r.id}">Inspect PDF ↗</a>`:'PDF cleared after review'):e.items.map(x=>panel([x.question,...x.choices,'Answer — '+x.answer,x.explanation].map(esc).join('<br>'))).join('')
   el.innerHTML=`<b>${esc(r.status)} · #${r.id}</b><p>${esc(l)}</p>${meta(r)}<p>${esc(e.description)}</p>${esc(r.reason)}
    ${trash?'':r.bytes?preview:'<details><summary>Review content</summary>'+preview+'</details>'}
    <div class="actions manage">${trash?'<button value="restore">Restore</button><button class="danger" value="purge">Delete permanently</button>':'<button class="soft" value="edit">Edit / Move</button><button class="danger" value="delete">Move to Trash</button>'}</div>
    ${!trash&&r.status==='Pending'?'<label>Decision reason<input maxlength="1000"></label><div class="actions"><button value="Approved">Approve</button><button class="soft" value="Changes requested">Request changes</button><button class="soft" value="Rejected">Reject</button></div>':''}`
   el.onclick=async ev=>{
    if(ev.target.tagName!=='BUTTON')return
    const action=ev.target.value
    if(action==='edit'){
     scrollTo(0,0)
     return share(e.type,e.place.program,e.place.track,e.place.year,e.place.term,e.subject,e.period,r)
    }
    if(['delete','restore','purge'].includes(action)){
     const prompt={delete:'Move to Trash and hide from the library',restore:'Restore with status '+r.status,purge:'Permanently delete this resource and its file? This cannot be undone'}[action]
     if(!confirm(prompt+' — '+e.title+' ('+e.subject+')?'))return
     await api('admin/'+r.id+'/trash',{action,revision:r.revision})
    }else await api('admin/'+r.id+'/decision',{status:action,revision:r.revision,reason:el.querySelector('input').value})
    await workspace()
   }
   $('#pending').append(el)
  }
  if(!$('#pending').children.length)$('#pending').textContent=state.tab==='Pending'&&!q?'No pending submissions.':'No matching materials.'
 }
 $('#find').oninput=$('#program').onchange=$('#period').onchange=draw
 draw()
}
async function route(){
 $('#links').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')
 main.removeAttribute('style');scrollTo(0,0);main.focus({preventScroll:true})
 const [key,...args]=location.hash.slice(1).split('/').map(decodeURIComponent)
 ;[D,R,sources]=await Promise.all([api('directory'),api('library'),api('sources.json')])
 P=D.units.flatMap(u=>u.programs).filter(p=>!p.archived)
 if(['search','reviewers','flashcards','quizzes'].includes(key))return catalog(key,...args)
 switch(key){
 case 'programs':return programs(...args)
 case 'library':return library(...args)
 case 'resource':return resource(...args)
 case 'share':return share(...args.slice(0,7))
 case 'moderate':return moderate()
 case 'study':{
  const saved=R.filter(r=>historyData[r.id]?.saved)
  const seen=R.filter(r=>historyData[r.id]?.viewed).sort((a,b)=>historyData[b.id].viewed-historyData[a.id].viewed)
  return page('My Study','<p>Progress saved on this device. Clearing browser data removes it.</p><h3>Saved</h3>'+(saved.length?cards(saved):panel('Choose Save on any resource to keep it here.'))+'<h3>Recently opened</h3>'+(seen.map(r=>{
   const s=historyData[r.id]
   return panel(link('resource/'+r.id,r.entry.title)+' · '+(s.done?'Completed':'In progress')+(s.score!=null?' · '+s.score+'/'+r.entry.items.length:''))
  }).join('')||link('programs','Browse programs →')))
 }
 case 'about':return page('About StudyShare',panel(`<h3>Study smarter. Learn together.</h3><p>StudyShare is an independent student project for Holy Angel University students. It has no university endorsement. Our goal is to make peer-created materials easy to find and study across programs.</p><p>Contribute original or permitted work, credit your sources and keep private information and restricted exams out of submissions. Contributor names are self-reported. Moderators check submissions before publication. Verify study material against your course guidance.</p><h3>Academic sources</h3><p>Department marks are from HAU. Each program links to its HAU source and shows the effective year where available. Exam periods organize student materials. They do not define official exam coverage. Elective options may vary by cohort.</p>${Object.entries(sources.units).map(([code,url])=>`<a href="${url}">${esc(code)}</a>`).join(' · ')}<h3>Campus photography</h3><p><a href="https://commons.wikimedia.org/wiki/File:Holy_Angel_University_Main_Building_(Santo_Rosario,_Angeles,_Pampanga;_05-27-2023).jpg">Main Building by Patrickroque01</a>, cropped for display under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p><a href="https://commons.wikimedia.org/wiki/File:Fountain_at_the_Holy_Angel_University_in_Angeles_City,_Pampanga,_Philippines_(2).jpg">Campus fountain by Pancit Canton Media</a> (CC0).`),true)
 default:document.title='StudyShare';home()
 }
}
window.onhashchange=route;route()
