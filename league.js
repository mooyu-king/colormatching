import {dateKey} from './engine.js?v=68ffa71d99'
import {icon} from './icons.js?v=68ffa71d99'
import {lastDay} from './collection.js?v=68ffa71d99'
import {personal,viewModel,validBoard,controls,results,rankedRows,shadeDetails} from './standings.js?v=68ffa71d99'
import {drill} from './drill.js?v=68ffa71d99'
import {openCard} from './scorecard.js?v=68ffa71d99'
const memory=new Map()
const $=id=>document.getElementById(id)
const keyFor=(mode,day)=>'pip-first-'+mode+'-'+day
function get(key){
 try{return JSON.parse(localStorage.getItem(key))??memory.get(key)}catch{return memory.get(key)}
}
function set(key,value){
 memory.set(key,value)
 try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}
export const entry=(game,day)=>get(keyFor(game,day))
export function keepFirst(game,day,strokes,total,coat=undefined){
 const key=keyFor(game,day)
 if(!get(key))set(key,{strokes:structuredClone(strokes),total,...(coat?{coat}:{})})
}
function identity(day,game){
 const key='pip-board-'+day+'-'+game
 let id=get(key)
 if(!/^[a-f0-9]{32}$/.test(id)){
  id=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
  set(key,id)
 }
 return id
}
export function mountLeague(show,copy,track){
 const standalone=$('daily-board')
 let active,request,serial=0,model,selected,limit,which,date,game,past,openedOn
 const path=()=>'/leaderboard/'+(game==='daily'&&!past?'':'?'+new URLSearchParams({game,day:past?'yesterday':'today'}))
 function focus(el){
  if(el instanceof HTMLElement)el.focus({preventScroll:true})
 }
 function content(){
  active.querySelector('[data-slot=body]').innerHTML=results(model,selected)
  if(which==='near'||limit>10)drawRows()
 }
 function drawRows(){
  for(const k of ['near','top'])button(k)?.setAttribute('aria-pressed',String(k===which))
  const slot=active.querySelector('[data-slot=rows]')
  slot.innerHTML=rankedRows(model,which,limit)
  return slot
 }
 function shell(){
  return `<div class="lb-choices">
   ${controls('Daily challenge',[['daily','Five colors','mix'],['car','Car paint','car']],game)}
   ${controls('Ranking day',[['today','Today'],['yesterday','Yesterday']],past?'yesterday':'today')}
   </div><div class="lb-row lb-date"><span>${icon('daily')}${date} UTC</span><button data-lb="refresh" title="Refresh scores">${icon('reset')}Refresh</button>
   ${standalone?'':'<a href="'+path()+'">'+icon('expand')+'Full board</a>'}</div>
   <div role="status" class="lb-status"></div><div data-slot="body"></div>`
 }
 function button(key){return active?.querySelector('[data-lb="'+key+'"]')}
 function onPage(){
  return active?.isConnected&&(!!standalone||$('dialog').hasAttribute('open'))
 }
 async function refresh(reason='open'){
  const token=++serial
  request?.abort()
  const ctrl=new AbortController()
  request=ctrl
  const now=dateKey(),post=reason==='post'
  if(post&&(past||now!==date)){
   past=false
   return refresh('rollover')
  }
  openedOn=now
  date=past?lastDay(now):now
  const first=personal(game,date,entry(game,date))
  const prior=lastDay(date)
  const previous=personal(game,prior,entry(game,prior))
  const shouldPost=post&&!!first
  if(standalone&&reason!=='open')history.replaceState(null,'',path())
  const prev=active?.querySelector('[data-slot=body]')
  if(reason==='open'||!prev||reason==='rollover'){
   if(standalone)active.innerHTML=shell()
   else{
    show('Daily leaderboard','<div id="quick-board" class="league">'+shell()+'</div>')
    active=$('quick-board')
   }
   active.onclick=handle
  }else{
   const fresh=document.createElement('div')
   fresh.innerHTML=shell()
   active.querySelector('.lb-choices').replaceWith(fresh.querySelector('.lb-choices'))
   active.querySelector('.lb-date').replaceWith(fresh.querySelector('.lb-date'))
   focus(button(reason))
  }
  const root=active
  const status=root.querySelector('.lb-status')
  const area=root.querySelector('[data-slot=body]')
  status.textContent=shouldPost?'Checking your paints…':'Loading scores…'
  area.setAttribute('aria-busy','true')
  if(reason!=='refresh'&&!shouldPost)area.replaceChildren()
  area.setAttribute('inert','')
  const timeout=setTimeout(()=>ctrl.abort(),8500)
  let board=null
  try{
   const response=await fetch('/api/ranks?game='+game+'&day='+date,{
    method:shouldPost?'POST':'GET',headers:{'X-Player':identity(date,game),'Content-Type':'application/json'},
    cache:'no-store',body:shouldPost?JSON.stringify({strokes:first.strokes}):undefined,signal:ctrl.signal
   })
   if(response.ok){
    const data=await response.json()
    if(validBoard(data,game))board=data
   }
  }catch{/* Show the local result and keep the retry action available. */}
  finally{clearTimeout(timeout)}
  if(token!==serial||!onPage())return
  if(openedOn!==dateKey())return refresh('rollover')
  model=viewModel(game,date,first,previous,board)
  selected=model.strong>=0?model.strong:Math.max(0,model.hard)
  which='top'
  limit=10
  area.removeAttribute('inert')
  area.removeAttribute('aria-busy')
  status.textContent=!board?(shouldPost?'Could not confirm your post. Refresh to check.':'Live scores are unavailable.'):
    shouldPost&&model.mine?'Your first score is on the board.':reason==='rollover'?'A new UTC day has started.':''
  content()
  if(shouldPost&&model.mine){
   focus(button('refresh'))
   track('Daily Score Posted')
  }
  if(reason==='open')track('Leaderboard Viewed')
 }
 async function handle(e){
  if(!(e.target instanceof Element))return
  const b=e.target.closest('[data-lb]')
  if(!(b instanceof HTMLButtonElement)||b.disabled)return
  const key=b.dataset.lb
  if(dateKey()!==openedOn)return refresh('rollover')
  if(b.getAttribute('aria-pressed')==='true')return
  if(key==='daily'||key==='car'){game=key;return refresh(key)}
  if(key==='today'||key==='yesterday'){past=key==='yesterday';return refresh(key)}
  if(key==='refresh'||key==='post')return refresh(key)
  if(!model)return
  if(key==='card'&&model.you){
   active.querySelector('.lb-status').textContent=''
   track('Score Card Viewed')
   return openCard(active,model,()=>{
    content()
    focus(button('card'))
    button('card')?.scrollIntoView({block:'nearest'})
   })
  }
  if(key==='near'||key==='top'||key==='more'){
   if(key==='more')limit+=10
   else{which=key;limit=10}
   const slot=drawRows()
   if(key==='more'){
    const item=slot.querySelectorAll('li')[limit-10]
    if(item instanceof HTMLElement){item.tabIndex=-1;focus(item)}
   }
   if(key==='near')track('Nearby Ranks Viewed')
   return
  }
  if(key==='part'){
   selected=Number(b.dataset.id)
   for(const part of active.querySelectorAll('[data-lb=part]'))part.setAttribute('aria-pressed',String(part===b))
   active.querySelector('[data-slot=tip]').innerHTML=shadeDetails(model,selected)
   return
  }
  if((key==='weak'||key==='drill')&&model.you&&model.daily){
   if(key==='weak')selected=model.weak
   active.querySelector('.lb-status').textContent=''
   track('Rank Practice Started')
   drill(active,model,selected,()=>{
    content()
    const origin=active.querySelector('[data-lb=part][aria-pressed=true]')
    focus(origin)
    origin?.scrollIntoView({block:'nearest'})
   })
  }
  if(key==='challenge'&&model.you&&model.today){
   const link=model.daily?'/#duel~daily~'+date+'~'+model.you.rounds.join('-'):'/paint-swirl-car/#race-'+date+'-'+model.you.points
   show('Challenge a friend',`<p>I scored ${model.you.points}% in today’s ${model.daily?'five colors':'car paint challenge'}. Try the same challenge before midnight UTC.</p>
   <input id="rank-share" aria-label="Challenge link" readonly><button class="primary" id="rank-copy">${icon('copy')}Copy challenge link</button>`)
   const field=/** @type {HTMLInputElement} */ ($('rank-share'))
   field.value=location.origin+link
   field.onclick=()=>field.select()
   const copyButton=$('rank-copy')
   copyButton.onclick=async()=>{if(await copy(field.value))copyButton.textContent='Copied!'}
  }
 }
 function start(whichGame,yesterday=false){
  game=whichGame==='car'?'car':'daily'
  past=yesterday
  active=standalone
  refresh()
 }
 if(standalone){
  const opts=new URLSearchParams(location.search)
  start(opts.get('game'),opts.get('day')==='yesterday')
  window.addEventListener('pageshow',ev=>{if(ev.persisted)refresh('refresh')})
 }else{
  document.addEventListener('click',e=>{
   if(!(e.target instanceof Element))return
   const b=e.target.closest('[data-ranks]')
   if(!b||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   if(b instanceof HTMLAnchorElement)e.preventDefault()
   start(b.getAttribute('data-ranks'))
  })
 }
 function rollover(){
  if(onPage()&&!document.hidden&&openedOn!==dateKey())refresh('rollover')
 }
 document.addEventListener('visibilitychange',rollover)
 if(standalone||$('studio')||$('garage'))setInterval(rollover,30000)
}
