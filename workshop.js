import {sprint,nearby,review,recipeCards} from './challenge.js?v=68ffa71d99'
import {average,blend,dateKey,hex,paints,readRecord,record} from './engine.js?v=68ffa71d99'
import {dollop} from './art.js?v=68ffa71d99'
import {artwork,scenes} from './postcard.js?v=68ffa71d99'
import {dailyScene,portrait} from './characters.js?v=68ffa71d99'
import {dayHistory,lastDay} from './collection.js?v=68ffa71d99'
import {entry} from './league.js?v=68ffa71d99'
import {drill} from './drill.js?v=68ffa71d99'
import {btn,icon} from './icons.js?v=68ffa71d99'
import {show,tone,track} from './site.js?v=68ffa71d99'

const $=id=>document.getElementById(id)
const dialog=/** @type {HTMLDialogElement} */($('dialog'))
function studioDialog(title,body){
 show(title,'<div class="league workshop"><div data-slot="body">'+body+'</div></div>')
 dialog.scrollTop=0
 return dialog.querySelector('.workshop')
}

export function practice(day,strokes,returnTo=null){
 const report=review(day,strokes)
 if(!report)return
 const scene=dailyScene(day)
 const root=studioDialog('Color practice','')
 let checked=false,improved=false
 drill(root,{day,parts:scenes[scene].parts,scene,you:report},report.weakest,returnTo||(()=>dialog.close()),{
  original:strokes[report.weakest],back:returnTo?'My week':'Results',check:n=>{
   if(!checked){track('Practice Checked');checked=true}
   if(!improved&&n>report.rounds[report.weakest]){track('Practice Improved');improved=true}
  }
 })
 track('Picture Practice Started')
}

/** @type {[string,number][]} */
const frames=[['Paper',0],['Sunset',1],['Aurora',3]]
function frameOptions(){
 let painted=0,chosen='Paper'
 try{
  for(const key of Object.keys(localStorage)){
   if(/^pip-v1-day-\d{4}-\d\d-\d\d$/.test(key)&&readRecord(key.slice(7))!==null)painted++
   if(painted>=3)break
  }
  const saved=localStorage.getItem('pip-frame')
  if(frames.some(([label,count])=>label===saved&&painted>=count))chosen=saved
 }catch{}
 return {painted,chosen}
}
function frameControl(){
 const {painted,chosen}=frameOptions()
 return '<div class="frame-options" role="group" aria-label="Studio picture frame">'+frames.map(([label,count])=>
  '<button data-frame="'+label+'" aria-pressed="'+(label===chosen)+'" '+(painted<count?'disabled':'')+'><i></i>'+label+'</button>').join('')+'</div>'+
  '<small id="frame-note" role="status">'+(painted>=3?'All frames unlocked. Frames appear in your studio.':painted?'Complete '+(3-painted)+' more Daily picture'+(painted===2?'':'s')+' for Aurora.':'Paint today to unlock the Sunset frame.')+'</small>'
}
function openWeek(day=dateKey()){
 const today=dateKey()
 const days=[]
 for(let key=today;days.length<7;key=lastDay(key))days.unshift(key)
 if(!days.includes(day))day=today
 const streak=dayHistory(today).streak
 const tabs=days.map(d=>{
  const done=readRecord('day-'+d)!==null||!!entry('daily',d)
  return '<button data-date="'+d+'" aria-pressed="'+(day===d)+'" aria-label="'+d+(done?', painted':'')+'">'+(d===today?'Today':d.slice(8))+(done?icon('check'):'<i></i>')+'</button>'
 }).join('')
 const strokes=entry('daily',day)?.strokes
 const result=review(day,strokes)
 const scene=dailyScene(day)
 const best=result?average(result.rounds):readRecord('day-'+day)
 const label=best!==null?'First run · '+best+'%':day===today?'Five colors to paint today':'No painting saved'
 const restore=day===today?'<a href="#daily" class="lb-action" id="back-daily">'+icon('daily')+(best===null?'Paint today':'Open Daily')+'</a>':''
 const art=result?artwork(scene,result.colors,'week'):''
 const drillName=result?'Practice '+scenes[scene].parts[result.weakest]+' · '+result.rounds[result.weakest]+'%':''
 const root=studioDialog('My daily pictures',`<div class="week">
 <div class="lb-row"><b>${streak} day${streak===1?'':'s'} in a row</b><span>Last 7 days · UTC</span></div>
 <div class="dates" role="group" aria-label="Select a day">${tabs}</div>
 <div class="week-art">${art||icon('art')}</div>
 <div class="lb-row"><strong>${scenes[scene].title}</strong><span>${label}</span></div>
 ${frameControl()}
 <p>${result?'Practice keeps your original. New picture at midnight UTC.':'Finish a Daily picture to keep your first painting in this browser.'}</p>
 <div class="lb-actions">${result?btn('week-drill','mix',drillName,'lb-action',true):''}${restore||(!result?'<button id="today">Go to today</button>':'')}</div></div>`)
 const selected=root.querySelector('[aria-pressed=true]')
 if(selected instanceof HTMLElement)selected.focus({preventScroll:true})
 root.querySelector('.week').addEventListener('click',e=>{
  if(!(e.target instanceof Element))return
  const target=e.target.closest('button,a')
  if(!(target instanceof HTMLElement))return
  if(target.dataset.frame&&!target.hasAttribute('disabled')){
   const frame=target.dataset.frame
   document.body.dataset.frame=frame
   let saved=false
   try{localStorage.setItem('pip-frame',frame);saved=true}catch{}
   for(const option of root.querySelectorAll('[data-frame]'))option.setAttribute('aria-pressed',String(option===target))
   $('frame-note').textContent=frame+(saved?' frame applied to your studio.':' frame applied for this visit.')
   track('Studio Frame Chosen')
  }
  if(target.dataset.date)openWeek(target.dataset.date)
  if(target.id==='today')openWeek()
  if(target.id==='week-drill')practice(day,strokes,()=>openWeek(day))
  if(target.id==='back-daily')dialog.close()
 })
}

function rush(final=null){
 const old=readRecord('speed-best')
 const best=final?record('speed-best',Math.min(100,final.hits)):old
 const headline=final?final.hits+' matched · '+final.skips+' skipped':'How many shades can you mix?'
 const detail=final?(final.hits>0&&(old===null||final.hits>old)?'Personal best! ':'')+'Bonus time earned · '+final.bonus+'s':'The clock starts when you press Start.'
 const root=studioDialog('60-second sprint',`<section class="rush-intro">
 ${portrait(2,0,'#fc96aa')}<h3>${headline}</h3>
 <p>${detail}</p>
 <p>Start with one drop. Add paint and check your mix. Hit 85% to move on. Missed? Keep adjusting. Skip costs 3 seconds. Three hits in a row earn 2 extra seconds, up to 10.</p>
 <div class="lb-actions">${btn('rush-start','play',final?'Play again':'Start sprint','lb-action',true)}</div>
 <small>${best===null?'Your picture stays safe.':'Best on this device · '+best+(best===100?'+':'')+' matches'}</small></section>`)
 $('rush-start').focus({preventScroll:true})
 $('rush-start').onclick=()=>run(root)
}

function run(root){
 const {state,tick,move}=sprint(performance.now())
 root.innerHTML=`<section class="lb-drill rush">
 <div class="lb-row"><strong id="seconds" role="timer">60s</strong><b id="hits"></b><button data-move="skip">Skip −3s ${icon('arrow')}</button></div>
 <div class="lb-swatches"><div><i id="rush-target"></i><b id="rush-name"></b></div>${portrait(2,0,'var(--mix)')}<div><i style="background:var(--mix)"></i>Your mix</div></div>
 <div class="lb-row"><b id="rush-count"></b><button data-move="undo" aria-label="Undo last drop">${icon('undo')}</button><button data-move="reset" aria-label="Reset to first drop">${icon('reset')}</button></div>
 <div class="lb-paints">${paints.map(([name,c],i)=>'<button data-move="paint" data-ink="'+i+'">'+dollop('rush'+i,c)+'<b></b>'+name+'</button>').join('')}</div>
 <div class="lb-tip" role="status" id="rush-note"></div>
 <div class="lb-actions"><button class="lb-action" data-move="check">${icon('check')} Check mix</button></div></section>`
 const panel=root.querySelector('.rush')
 const inks=[...panel.querySelectorAll('[data-ink]')]
 const check=panel.querySelector('[data-move=check]')
 const stop=()=>{
  clearInterval(timer)
  dialog.removeEventListener('close',stop)
 }
 function clock(){
  if(!dialog.open||!panel.isConnected){stop();return false}
  if(!tick(performance.now())){
   stop()
   track('Sprint Completed')
   rush(state)
   return false
  }
  const time=state.seconds+'s'
  if($('seconds').textContent!==time)$('seconds').textContent=time
  return true
 }
 function draw(){
  if(!clock())return
  $('hits').textContent=state.hits+' matched'
  $('rush-name').textContent=state.recipe.name
  $('rush-target').style.background=hex(blend(state.recipe.drops))
  panel.style.setProperty('--mix',hex(blend(state.drops)))
  $('rush-count').textContent=state.drops.length+' / 12 drops'
  for(const [i,el] of inks.entries()){
   const n=state.drops.filter(p=>p===i).length
   el.querySelector('b').textContent=n||''
   el.setAttribute('aria-label',paints[i][0]+', '+n+' drops')
   el.disabled=state.drops.length===12
  }
  check.disabled=state.drops.length<2
  for(const el of panel.querySelectorAll('[data-move=undo],[data-move=reset]'))el.disabled=check.disabled
  $('rush-note').textContent=state.note||(state.drops.length===12?'Full palette. Undo or check your mix.':'Aim for 85% · '+state.chain+' in a row')
 }
 panel.onclick=e=>{
  const control=e.target.closest('[data-move]')
  if(!control||control.disabled||!clock())return
  const hits=state.hits
  move(performance.now(),control.dataset.move,+control.dataset.ink)
  if(state.hits>hits)tone(820,.1)
  draw()
  if(panel.isConnected&&control.disabled)(check.disabled?inks[0]:check).focus({preventScroll:true})
 }
 panel.onkeydown=e=>{if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault()}
 const timer=setInterval(clock,200)
 dialog.addEventListener('close',stop)
 draw()
 inks[0].focus({preventScroll:true})
 track('Sprint Started')
}

export function mountWorkshop(){
 document.body.dataset.frame=frameOptions().chosen
 $('sprint').onclick=()=>rush()
 $('my-week').onclick=()=>{openWeek();track('Daily Album Viewed')}
 const input=/** @type {HTMLInputElement} */($('hex-code'))
 const picker=/** @type {HTMLInputElement} */($('choose-color'))
 const results=$('nearby')
 function find(log){
  const match=nearby(input.value)
  input.setAttribute('aria-invalid',String(!match))
  $('hex-error').textContent=match?'':'Enter 3 or 6 hex digits, like #FA8 or #FFAA88.'
  results.hidden=!match
  if(!match){input.focus();return}
  input.value=match.color
  picker.value=match.color
  results.innerHTML=recipeCards(match)
  if(log)track('Color Match Found')
 }
 $('hex-form').onsubmit=e=>{e.preventDefault();find(true)}
 picker.onchange=()=>{input.value=picker.value;find(true)}
 input.oninput=()=>{results.hidden=true;input.removeAttribute('aria-invalid');$('hex-error').textContent=''}
 results.onclick=e=>{if(e.target instanceof Element&&e.target.closest('a'))track('Color Match Practiced')}
 find(false)
}
