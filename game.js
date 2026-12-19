import {mountWorkshop,practice} from './workshop.js?v=68ffa71d99'
import {makeDuel,decodeDuel,partAt,inPictureOrder,artLink,decodeArt} from './duel.js?v=68ffa71d99'
import {keepFirst} from './league.js?v=68ffa71d99'
import {dailyScene} from './characters.js?v=68ffa71d99'
import {advancesGame,stepGuard,pickRegion,takeDraft,keepAttempt,replaceMix,undoMix} from './interaction.js?v=68ffa71d99'
import {artwork,scenes,exportArt} from './postcard.js?v=68ffa71d99'
import {pinned,collect,previous,remember,measurePlay,dayHistory,paintShelf,rememberMix} from './collection.js?v=68ffa71d99'
import {painted,preview,bookmark,recap,carPair} from './finish.js?v=68ffa71d99'
import {sendCoat} from './boothState.js?v=68ffa71d99'
import {pick,sharedHand,handTargets} from './engine.js?v=68ffa71d99'
import {listFor,saveTab,restoreTab} from './resume.js?v=68ffa71d99'
import {themes, initial, paints, recipes, dateKey, average, levels, modes, blend, hsl, hex, score, mixStep, direction, readRecord, record} from './engine.js?v=68ffa71d99'
import {icon, btn} from './icons.js?v=68ffa71d99'
import {picture, dollop} from './art.js?v=68ffa71d99'
import {share, show, track, tone, tell} from './site.js?v=68ffa71d99'

const $=id=>document.getElementById(id)
const button=id=>/** @type {HTMLButtonElement} */ ($(id))
const board=$('studio')
let mode, s, timer, lastPhase, topic=0
const games=new Map()
mountWorkshop()
let engaged=false,checked=false,activeStart=0,activeTime=0,reachedMinute=false
// Count visible time within 15 seconds of a real input. Ignore idle tabs.
function activePlay(){
 if(document.hidden||reachedMinute)return
 const now=performance.now()
 if(activeStart)activeTime+=Math.min(now-activeStart,15000)
 activeStart=now
 if(activeTime>=60000){track('Active Minute Played');reachedMinute=true}
}
function firstEdit(){
 if(engaged||checked)return
 engaged=true
 track('First Color Adjusted')
}
document.addEventListener('click',e=>{
 if(e.target instanceof Element&&e.target.closest('#studio,.workshop'))activePlay()
})
document.addEventListener('visibilitychange',()=>{activeStart=0})
const priorTab=restoreTab(games)
topic=priorTab?.topic??0
function interruptStudy(){
 if(s?.phase!=='study')return
 s.phase='ready'
 render()
}
$('dialog').addEventListener('opening',interruptStudy)
$('play-more').addEventListener('toggle',()=>{
 if($('play-more').hasAttribute('open'))interruptStudy()
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)interruptStudy()
 else if(s&&daily()&&s.day!==dateKey())create()
})
window.addEventListener('pagehide',()=>{
 clearInterval(timer)
 if(s?.phase==='study')s.phase='ready'
 saveTab(mode,topic,games)
})
window.addEventListener('pageshow',event=>{
 if(event.persisted&&s?.phase==='ready')render()
})
const artist=board.querySelector('.artist')
const pip=$('pip')
const landscape=matchMedia('(orientation:landscape) and (max-height:500px)')
function focusGame(){
 const rect=board.getBoundingClientRect()
 const top=rect.top+scrollY-3
 const bottom=rect.bottom+scrollY
 const end=bottom<=innerHeight?0:Math.max(0,Math.min(top,bottom+8-innerHeight))
 window.scrollTo({top:landscape.matches?top:end,behavior:'instant'})
}
const mixing=()=>mode==='mix'||mode==='daily'
const daily=()=>mode==='daily'
const memory=()=>mode==='memory'
const part=()=>partAt(s,s.index)
const partName=()=>scenes[s.scene].parts[part()]
const canReuse=()=>mode==='mix'&&!s.challenge&&!s.rival
const item=()=>s.list[part()]
const current=()=>mixing()?blend(s.drops):hsl(s.values)
const result=()=>s.phase==='result'
const scoreKey=()=>daily()?'day-'+s.day:mode+'-'+s.level+(memory()?'-'+topic:'')
const clock=()=>[6,4,2][s.level]

function create(level=0,fixed=-1,deal=null,sharedScene=0,duel=null){
 if(!duel&&location.hash.startsWith('#duel~'))history.replaceState(null,'','#'+mode)
 const oldScene=s?.scene
 if(mode==='mix'&&location.hash.startsWith('#mix-')&&!deal)history.replaceState(null,'','#mix')
 if(mode==='mix'&&location.hash.startsWith('#shade-')&&fixed===-1)history.replaceState(null,'','#mix')
 const day=dateKey()
 const seed=daily()?day:duel?.seed??Math.random().toString()
 if(!deal&&!daily()&&fixed===-1&&mode==='mix'&&level===0&&!s?.checked&&readRecord('introduced')===null)fixed=0
 const list=deal?handTargets(deal):mode==='mix'?pick('mix',level,seed,fixed,s?.ids??previous(level)):listFor(mode,{level,seed,fixed},topic)
 const ids=mode==='mix'?list.map(t=>t.id):undefined
 const scene=daily()?dailyScene(day):deal?sharedScene:oldScene===undefined?2:(oldScene+1)%scenes.length
 s={day,level,seed,fixed,scores:[],strokes:[],independent:[],index:0,list,ids,scene,
   order:[0,1,2,3,4],rival:duel?.rival,challenge:!!deal,practice:daily()&&readRecord('day-'+day)!==null}
 if(mode==='mix'&&!deal)remember(level,list)
 games.set(mode,s)
 startRound()
}
function startRound(){
 const draft=mode==='mix'?takeDraft(s):undefined
 s.drops=draft?.drops??(mixing()?[item().drops[0]]:[])
 s.history=draft?.history??[]
 s.values=mixing()?[]:initial(item(),s.level)
 s.phase=memory()?'ready':'playing'
 s.retried=false
 s.used=draft?.used??false
 s.hint=''
 s.prior=null
 s.edited=draft?.edited??false
 lastPhase=null
 render()
}
function change(key){
 clearInterval(timer)
 if(s?.phase==='study')s.phase='ready'
 mode=key
 s=games.get(mode)
 lastPhase=null
 if(!s||(daily()&&s.day!==dateKey()))create()
 else render()
}
function route(){
 const key=location.hash.slice(1)
 const gift=decodeArt(key)
 if(gift){
  if(!s)change('mix')
  interruptStudy()
  show(scenes[gift.scene].title,`<div class="gift">${artwork(gift.scene,gift.colors,'gift')}
   <p>A friend painted this with Pip. Try one of their colors on a car, or make a picture of your own.</p>
   <div class="paint-row">${gift.colors.map(c=>'<a href="/paint-swirl-car/#coat-'+c.slice(1)+'" style="background:'+c+'" aria-label="Paint a car with '+c+'">'+icon('car')+'</a>').join('')}</div>
   ${btn('gift-start','art','Paint your own','primary',true)}${btn('gift-download','save','Save PNG','secondary',true)}</div>`)
  $('gift-start').onclick=()=>{document.querySelector('dialog').close();mode='mix';create();s.scene=gift.scene;history.replaceState(null,'','#mix');render();focusGame()}
  $('gift-download').onclick=()=>exportArt(gift).catch(()=>tell('PNG export is unavailable.'))
  return
 }
 if(key==='pictures'){
   change('mix')
   history.replaceState(null,'','#mix')
   if(s.challenge||s.phase==='end')create(s.level)
   showPainting()
   return
 }
 const match=/^shade-(\d{1,2})$/.exec(key)
 const hand=sharedHand(key)
 const duel=decodeDuel(key)
 if(duel){
   clearInterval(timer)
   if(s?.phase==='study')s.phase='ready'
   if(duel.mode==='daily'){
    if(duel.day!==dateKey()){
     history.replaceState(null,'','#daily')
     change('daily')
     s.rival=null
     render()
     tell('That challenge ended. Today’s colors are ready.')
     return
    }
    change('daily')
    history.replaceState(null,'','#'+key)
    s.rival=duel.rival
    render()
   }else{
    mode=duel.mode
    if(mode==='memory')topic=duel.topic
    if(games.get(mode)?.rival?.key===key)change(mode)
    else create(duel.level,-1,duel.ids,duel.scene,duel)
   }
   focusGame()
 }else if(hand){
   clearInterval(timer)
   if(s?.phase==='study')s.phase='ready'
   mode='mix'
   const resume=games.get(mode)
   if(resume?.challenge&&resume.scene===hand.scene&&String(resume.ids)===String(hand.ids))change(mode)
   else create(hand.level,-1,hand.ids,hand.scene)
 }else if(match&&recipes[Number(match[1])]){
   const id=Number(match[1])
   clearInterval(timer)
   if(s?.phase==='study')s.phase='ready'
   mode='mix'
   const resume=games.get(mode)
   if(!s&&resume?.fixed===id&&performance.getEntriesByType('navigation')[0]?.['type']==='reload')change(mode)
   else create(recipes[id].tier,id)
 }else if(modes.includes(key))change(key)
 else if(!s)change(priorTab?.active??'mix')
 else if(!key)change('mix')
 if(match||hand||modes.includes(key)||(!key&&landscape.matches&&!scrollY))focusGame()
}
function mark(name,on){
 $(name).hidden=!on
}
function face(emotion,text){
 if(board.dataset.mood!==emotion)board.dataset.mood=emotion
 if($('speech').textContent!==text)$('speech').textContent=text
}
function advice(){
 return mixing()?mixStep(s.drops,item().drops).msg:direction(s.values,item())
}
function hint(){
 s.used=true
 const exact=advice()
 const step=mixing()?mixStep(s.drops,item().drops):null
 if(!s.hint&&step?.action==='add'&&s.drops.length&&item().id!==0){
   const guide=['Try a rosy, warm tone.','Go warmer and sunnier.','Try a cooler blue tone.','Try a greener tone.','Lighten the mix.','Make the shade deeper.']
   s.hint=guide[step.i]
   const b=button('hint')
   b.querySelector('span').textContent='Show step'
   b.setAttribute('aria-label','Show step')
   b.title='Show step'
 }else s.hint=exact
 bubble()
}
function bubble(){
 const t=item()
 if(result()){
   const n=s.value,win=n>=90
   if(mixing()&&s.scores[s.index]>n){
    face('smile','I kept your '+s.scores[s.index]+'% '+partName().toLowerCase()+'!')
    return
   }
   const tip=daily()?'':advice()
   face(win?'happy':n>=70?'smile':'think',n===100?'Perfect! You nailed it.':(win?'So close! ':n>=70?'Nice! ':'Keep going! ')+(daily()?(s.index===4?'Let’s see your score.':'On to the next shade.'):tip))
 }else if(s.hint)face('think',s.hint)
 else if(s.phase==='ready')face('smile','Remember the color I show you.')
 else if(s.phase==='study')face('think',(topic===2?['Center disc','Left stripe','Left stripe','Bottom stripe','Top stripe'][t.index]+' · ':'Look closely… ')+s.left+'s')
 else if(memory())face('think',topic===2?['Match the disc.','Match the left stripe.','Match the left stripe.','Match the bottom stripe.','Match the top stripe.'][t.index]:'Can you bring it back?')
 else if(s.retried&&!s.edited&&!mixing())face('think',advice())
 else if(!mixing())face('smile','Slide to match my sample.')
 else if(!s.drops.length)face('smile','Pick a paint to start!')
 else if(s.retried&&!s.edited)face('think',advice())
 else if(s.edited&&!daily()&&mixing()&&s.level===0&&score(current(),t.target)===100)face('happy','Perfect! Paint the '+partName().toLowerCase()+'!')
 else if(s.edited&&!daily()&&s.level===0&&score(current(),t.target)>=95)face('happy','That looks really close!')
 else if(s.edited&&!daily()&&mixing()&&s.drops.length>1&&score(current(),t.target)>score(blend(s.drops.slice(0,-1)),t.target))face('smile','Getting closer! Keep going.')
 else if(s.edited)face('smile',s.drops.length>=12?'Full palette! Undo or paint.':'Ready to paint the '+partName().toLowerCase()+'?')
 else if(s.rival)face('smile','Beat your friend’s '+s.rival.total+'%!')
 else face('smile',daily()?(s.practice?'Practice · First score stays.':'Five shades. One try each!'):t.id===0?'Try adding yellow to rose!':s.challenge?'Match your friend’s palette!':'Let’s paint the '+scenes[s.scene].parts[part()].toLowerCase()+'!')
}
function update(){
 const t=item()
 if(mixing())board.style.setProperty('--live-coat',s.drops.length?hex(current()):'#fffaf5')
 const hidden=memory()&&!['result','study'].includes(s.phase)
 const art=memory()&&topic!==0
 const preview=art&&!['ready','study'].includes(s.phase)
 $('goal').style.backgroundColor=hidden?'':art?'#f4f3fa':hex(t.target)
 $('goal').classList.toggle('hidden-color',hidden)
 $('goal').innerHTML=hidden?icon('memory'):art?picture(topic,t.index,hex(t.target)):''

 $('sample').style.backgroundColor=preview?'#f4f3fa':hex(current())
 if(!mixing())$('sample').innerHTML=preview?picture(topic,t.index,hex(current())):''
 else $('sample').replaceChildren()
 $('goal-name').textContent=hidden?'Hidden':result()?hex(t.target):mixing()||art?t.name:'Target'
 $('sample-name').textContent=result()?hex(current()):mixing()?'Your mix':'Your color'
 $('score').textContent=result()?s.value+'%':''
 if(mixing()&&!result()){
  if(!s.hint&&$('hint')){
   button('hint').querySelector('span').textContent='Get a hint'
   button('hint').setAttribute('aria-label','Get a hint')
   button('hint').title='Get a hint'
  }
  $('drops').textContent=s.drops.length+' / 12 drops'
  button('undo').disabled=!s.drops.length&&!s.history?.length
  button('reset').disabled=!s.drops.length
  button('submit').disabled=!s.drops.length
  document.querySelectorAll('button[data-paint]').forEach((el,i)=>{
    const count=s.drops.filter(n=>n===i).length
    el.toggleAttribute('disabled',s.drops.length>=12)
    el.setAttribute('aria-label',paints[i][0]+', '+count+(count===1?' drop':' drops'))
    el.querySelector('b').textContent=count||''
  })
 }
 if(!mixing()&&s.phase==='playing')syncSliders()
 bubble()
}
function syncSliders(){
   const [h,sat,l]=s.values
   const styles=['linear-gradient(to right,red,#ff0,#0f0,#0ff,#00f,#f0f,red)',`linear-gradient(to right,hsl(${h} 0% ${l}%),hsl(${h} 100% ${l}%))`,`linear-gradient(to right,black,hsl(${h} ${sat}% 50%),white)`]
   document.querySelectorAll('#sliders input').forEach((el,i)=>{
     if(el instanceof HTMLInputElement)el.style.backgroundImage=styles[i]
     const label=s.values[i]+(i===0?'°':'%')
     if($('n'+i).textContent!==label)$('n'+i).textContent=label
   })
}
function adjustColor(axis,value){
 if(mixing()||s.phase!=='playing'||axis>s.level)return
 const n=axis===0?(value+360)%360:Math.max(0,Math.min(100,value))
 if(n===s.values[axis])return
 activePlay()
 firstEdit()
 s.values[axis]=n
 s.hint=''
 s.edited=true
 const input=/** @type {HTMLInputElement} */ ($('axis'+axis))
 if(input.valueAsNumber!==n)input.valueAsNumber=n
 const color=hex(current())
 board.style.setProperty('--paint',color)
 const art=$('sample').querySelector('svg')
 if(art)art.style.color=color
 else $('sample').style.backgroundColor=color
 syncSliders()
 bubble()
}
function drawEasel(){
 const id=part(),active=partName(),colors=painted(s).colors
 const best=result()&&s.value<s.scores[s.index]
 if(!result())colors[id]='var(--live-coat)'
 const canPick=mode==='mix'&&!s.touchup&&(!s.retried||result())
 const names=scenes[s.scene].parts.map((name,k)=>{
  const done=!!s.strokes[s.order.indexOf(k)]
  return `<button type="button" data-piece="${k}" aria-pressed="${id===k}" ${!canPick||done||id===k?'disabled':''}>${done?icon('check'):''}${name}</button>`
 }).join('')
 const label=result()?(best?'Best kept':'Painted')+' · '+active:'Painting · '+active
 $('easel').innerHTML=`<div id="picture-live" aria-label="${label}">${artwork(s.scene,colors,'live',id)}</div><div class="pieces" role="group" aria-label="Picture parts">${names}</div>`
 if(canPick)for(const el of $('picture-live').querySelectorAll('[data-region]')){
  const k=Number(el.getAttribute('data-region'))
  if(k!==id&&!s.strokes[s.order.indexOf(k)])el.setAttribute('data-open','')
 }
}
function recipeText(drops){
 return paints.map(([name],i)=>{const count=drops.filter(d=>d===i).length;return count?name+' × '+count:''}).filter(Boolean).join(' · ')
}
function openPaints(){
 if(!canReuse()||s.phase!=='playing')return
 const shelf=paintShelf()
 const rows=shelf.map(({drops,favorite},i)=>`<button data-reuse="${i}" class="choice">
 <i style="background:${hex(blend(drops))}"></i><span>${hex(blend(drops))} ${favorite?'♥':''}<small>${recipeText(drops)}</small></span>${icon('arrow')}</button>`).join('')
 show('My paints',`<p>${rows?'Start with a saved or recent recipe. Undo brings back your previous mix.':'Paint your first part to keep the recipe here. Tap the heart after a round to keep a favorite.'}</p><div id="paint-shelf">${rows}</div>`)
 $('paint-shelf').onclick=e=>{
  if(!(e.target instanceof Element)||!canReuse()||s.phase!=='playing')return
  const action=e.target.closest('[data-reuse]')
  if(!action)return
  document.querySelector('dialog').close()
  replaceMix(s,shelf[Number(action.getAttribute('data-reuse'))].drops)
  s.used=true
  board.style.setProperty('--paint',hex(current()))
  update()
  track('Recipe Reused')
  tone(600,.09)
 }
}
function tools(){
 if(s.phase==='ready'&&s.index===0)return `<div class="ready"><strong>Choose a theme · ${clock()}s to remember</strong>
 <div class="themes" role="group" aria-label="Memory theme">${themes.map((name,i)=>`<button data-theme="${i}" type="button" aria-pressed="${i===topic}">${icon(['drop','face','flag'][i])}${name}</button>`).join('')}</div>
 ${btn('begin','play','Show color','primary',true)}</div>`
 if(s.phase==='ready'||s.phase==='study')return `<div class="ready"><strong>${clock()} seconds to remember</strong><span>After the color disappears, rebuild it with the sliders.</span>${s.phase==='ready'?btn('begin','play','Show color','primary',true):btn('hide','memory','Hide now','primary',true)}</div>`
 if(result()){
  const gained=s.prior===null?'':(s.value>=s.prior?' +':' ')+(s.value-s.prior)+' pts'
  const pin=mixing()?bookmark('colors',{drops:[...s.drops].sort()}):''
  const caption=s.value===100?'Exact match':s.value>=90?'Beautiful match':s.value>=70?'Nearly there':'A good start'
  const trace=mixing()?recipeText(s.drops):s.values.map((v,i)=>['H','S','L'][i]+v).join(' · ')
  const comparison=mixing()?trace:'Yours · '+trace+'<br>Target · '+item().values.map((v,i)=>['H','S','L'][i]+v).join(' · ')
  const attempt=s.attempts?.[s.index]
  const feedback=!mixing()?'H = hue, S = saturation, L = lightness.':daily()?'One try per color · '+average(s.scores)+'% so far':
   attempt?.count>1?`First ${attempt.first}% · Latest ${s.value}% · Best ${s.scores[s.index]}% on art`:
   s.value>=90?(s.saved?'Saved in your Color Book':'Storage unavailable'):s.retried?'Highest score stays on your art.':'Refine your mix or paint the next part.'
  return `<div class="result-text">${pin}<strong>${caption}${gained}</strong><span>${comparison}</span><small data-feedback><span>${feedback}</span><span role="status"></span></small></div>
  <div class="actions">${!daily()&&s.value<100?btn('retry','undo',memory()?'Look again':'Refine','secondary',true):''}${btn('next','arrow',s.touchup?'Back to art':s.index===4?'Results':'Next round','primary',true)}</div>`
 }
 const adjust=mixing()?`<div class="paints">${paints.map(([name,c],i)=>`<button type="button" data-paint="${i}" title="Add ${name}">${dollop(i,c)}<b></b><span>${name}</span></button>`).join('')}</div>`:
 `<div id="sliders">${['Hue','Saturation','Lightness'].slice(0,s.level+1).map((name,i)=>`<div class="axis"><label for="axis${i}">${name}<span id="n${i}"></span></label><button type="button" data-step="-1" data-for="${i}" aria-label="Decrease ${name}">${icon('minus')}</button><input id="axis${i}" type="range" min="0" max="${i===0?359:100}" value="${s.values[i]}" data-axis="${i}" aria-label="${name}"><button type="button" data-step="1" data-for="${i}" aria-label="Increase ${name}">${icon('plus')}</button></div>`).join('')}</div>`
 return `<div class="palette">
 <div class="palette-head"><strong>${mixing()?'Palette':'Adjust color'}</strong><span id="drops"></span>
 ${canReuse()?btn('reuse','mix','My paints','shelf-link',true):''}
 ${mixing()?btn('undo','undo','Undo last drop'):''}${btn('reset','reset',mixing()?'Clear paint':'Reset sliders')}</div>
 ${adjust}</div><div class="submit-box">${btn('submit','check',mixing()?'Paint '+partName():'Check match','primary',true)}${!daily()&&!memory()?btn('hint','hint','Get a hint','subtle',true):''}</div>`
}
function render(){
 const fromAction=document.activeElement?.closest('#work button,#finish button')
 clearInterval(timer)
 board.dataset.mode=mode
 board.dataset.phase=s.phase
 document.querySelectorAll('.modes a').forEach(a=>{
   if(a instanceof HTMLAnchorElement&&a.hash==='#'+mode)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 })
 $('round').textContent=s.phase==='end'?(s.practice?'Practice':mixing()?'5 / 5 painted':'Set complete'):s.touchup?'Repaint':s.practice?'Practice '+(s.index+1)+'/5':'Round '+(s.index+1)+' / 5'
 mark('canvas-link',mixing()&&s.phase!=='end')
 mark('easel',mixing()&&s.phase!=='end')
 board.toggleAttribute('data-painting',mixing()&&s.phase!=='end')
 if(mixing()&&s.phase!=='end'){
   const part=scenes[s.scene].parts[partAt(s,s.index)]
   const link=$('canvas-link')
   link.innerHTML=icon('art')+'<span>'+scenes[s.scene].title+'</span>'+icon('down')
   drawEasel()
   link.title=(daily()?'View painting · ':'Choose a picture or part · ')+part
   link.setAttribute('aria-label',link.title)
 }else $('easel').replaceChildren()
 $('pips').innerHTML=s.list.map((_,i)=>`<i class="${s.phase==='end'?'done':i===s.index?'now':i<s.index?'done':''}"></i>`).join('')
 $('level').innerHTML=icon(daily()?'daily':'level')+(daily()?s.day+' UTC':levels[s.level]+icon('down'))
 button('level').disabled=daily()
 $('level').title=daily()?'Same colors for everyone':memory()?'Choose difficulty or theme':'Choose difficulty'
 $('level').setAttribute('aria-label',daily()?'Daily set '+s.day:'Difficulty '+levels[s.level]+(memory()?', theme '+themes[topic]:''))
 $('pick-scene').hidden=mode!=='mix'
 $('pick-scene').querySelector('span').textContent=mode==='mix'?scenes[s.scene].title:'Pictures'
 $('versus').hidden=!s.rival||s.phase==='end'
 if(s.rival)$('versus').textContent='Friend · '+s.rival.total+'%'+(result()?'  /  This round · '+s.rival.scores[part()]+'%':'')
 mark('finish',s.phase==='end')
 mark('stage',s.phase!=='end')
 mark('work',s.phase!=='end')
 if(pip.parentElement!==artist)artist.append(pip)
 if(s.phase==='end'){$('work').replaceChildren();summary();return}
 $('finish').replaceChildren()
 $('work').innerHTML=tools()
 $('between').innerHTML=result()?'':icon('arrow')
 board.style.setProperty('--paint',mixing()?paints[s.drops.at(-1)??4][1]:hex(current()))
 update()
 if(fromAction||lastPhase&&lastPhase!==s.phase){
   const a=$('work').querySelector('#next,#begin,#hide,input,[data-paint]:not(:disabled)')||$('undo')
   if(a instanceof HTMLElement)a.focus({preventScroll:true})
 }
 lastPhase=s.phase
 // 小屏容纳不下额外滑杆时，只移动露出主按钮所需的距离。
 if((innerHeight<760||mixing())&&!landscape.matches&&!$('dialog').hasAttribute('open')&&
    (modes.includes(location.hash.slice(1))||!location.hash||s.rival||s.challenge)){
  const rect=board.getBoundingClientRect()
  if(rect.top>=0&&rect.top<innerHeight*.6&&rect.bottom>innerHeight)focusGame()
 }
}
function paint(i){
 if(s.phase!=='playing'||!mixing()||s.drops.length>=12)return
 firstEdit()
 const c=paints[i][1]
 board.style.setProperty('--paint',c)
 replaceMix(s,[...s.drops,i])
 update()
 tone(380+i*60,0.09)
 const el=$('sample')
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   // A brush stroke unfurls across the swatch, then leaves the exact, solid color.
   const spot=document.createElement('i')
   el.append(spot)
   spot.style.background=`radial-gradient(ellipse at 38% 23%,#fff9,transparent 15%),conic-gradient(from 25deg,${c},${hex(current())},${c},${hex(current())},${c})`
   const a=spot.animate([{transform:'scale(.09) rotate(-70deg)',borderRadius:'68% 32% 35% 65%',opacity:.98},{transform:'scale(.88) rotate(35deg)',borderRadius:'35% 65% 44% 56%',opacity:.73,offset:.46},{transform:'scale(1.6) rotate(100deg)',borderRadius:'65% 35% 40% 60%',opacity:0}],{duration:280,easing:'ease-out'})
   a.onfinish=()=>spot.remove()
   pip.animate([{transform:'translateY(0)'},{transform:'translateY(-4px) rotate('+((i-2)*2)+'deg)'},{transform:'translateY(0)'}],{duration:280})
   const brush=$('brush')
   brush.getAnimations().forEach(anim=>anim.cancel())
   brush.animate([{transform:'rotate(-18deg)'},{transform:'rotate(18deg)'},{transform:'rotate(0deg)'}],{duration:360})
 }
}
function submit(){
 if(s.phase!=='playing'||(mixing()&&!s.drops.length))return
 const t=item()
 if(!checked){track('First Color Checked');if(engaged)track('Adjusted Color Checked');checked=true}
 if(!s.checked){
   measurePlay('check',dateKey(),track)
   s.checked=true
 }
 s.value=score(current(),t.target)
 if(!s.retried)s.independent[s.index]=!s.used&&s.value===100
 if(mixing()){
   keepAttempt(s)
   if(canReuse())rememberMix(s.drops)
 }
 s.phase='result'
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const high=s.value>=90
  pip.animate(high?[{translate:'0 0'},{translate:'0 -13px',rotate:'6deg'},{translate:'0 0'}]:[{rotate:'0deg'},{rotate:'-7deg'},{rotate:'0deg'}],{duration:480,easing:'ease-out'})
 }
 s.scores[s.index]=Math.max(s.value,s.scores[s.index]??0)
 if(mixing()&&s.value>=90)s.saved=record('shade-'+t.id,s.value)!==null
 if(mode==='mix')record('introduced',1)
 if(s.prior!==null&&s.value>s.prior)track('Match Improved')
 track('Color Checked')
 tone(s.value>=90?830:440,.18)
 if(s.value>=90)setTimeout(()=>tone(1100,.23),120)
 if(s.value===100&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const sparks=document.createElement('div')
   sparks.className='sparks'
   sparks.setAttribute('aria-hidden','true')
   board.append(sparks)
   for(let j=0;j<14;j++){
     const leaf=document.createElement('i')
     leaf.style.background=paints[j%5][1]
     const angle=(j+1)*Math.PI/15
     const reach=(j%2?108:79)
     sparks.appendChild(leaf)
     leaf.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${Math.cos(angle)*reach}px,${-Math.sin(angle)*reach}px) rotate(175deg)`,opacity:1,offset:.57},{transform:`translate(${Math.cos(angle)*reach*1.35}px,32px) rotate(355deg)`,opacity:0}],{duration:820+j*12,easing:'ease-out'})
   }
   setTimeout(()=>sparks.remove(),1030)
 }
 render()
}
function summary(){
 for(const sparks of board.querySelectorAll('.sparks'))sparks.remove()
 const total=average(s.scores)
 const first=daily()&&!s.practice&&!s.completed&&readRecord(scoreKey())===null
 const best=record(scoreKey(),total,daily())
 if(first&&s.strokes.filter(Boolean).length===5)keepFirst('daily',s.day,s.strokes,total)
 if(!s.completed){
   if(first){
    track('Daily Picture Completed')
    if(dayHistory(s.day).prior!==null)track('Consecutive Daily Completed')
   }
   track('Game Completed')
   measurePlay('finish',s.day,track)
   s.completed=true
 }
 board.dataset.mood=total>=85?'happy':'smile'
 const finish=$('finish')
 finish.innerHTML=recap(s,mode,best)
 $('prize').prepend(pip)
 const primary=finish.querySelector('.tally .primary')
 if(primary instanceof HTMLElement)primary.focus({preventScroll:true})
}
function repaint(i){
 if(mode!=='mix'||s.phase!=='end'||!s.strokes[i])return
 s.index=i
 s.touchup=true
 s.drops=s.strokes[i].slice()
 s.history=[]
 s.prior=s.scores[i]
 s.value=s.prior
 s.edited=false
 s.phase='playing'
 s.hint=''
 s.retried=true
 track('Repaint Started')
 render()
 focusGame()
}
function save(b,kind,entry){
 const remove=pinned(kind,entry)
 if(!collect(kind,entry,remove)){tell('This browser can’t save right now.');return}
 const id=b.id
 b.outerHTML=bookmark(kind,entry)
 $(id).focus({preventScroll:true})
 tell(remove?'Removed from My studio':'Saved in Color Book · My studio')
 if(!remove)track(kind==='works'?'Painting Saved':'Mix Saved')
}
function chooseRegion(id){
 if(mode!=='mix'||id<0||id>4)return
 if(s.phase==='end')return repaint(s.order.indexOf(id))
 if(!pickRegion(s,id))return
 startRound()
 focusGame()
}
function showPainting(){
 const {title,parts}=scenes[s.scene]
 const streak=daily()?dayHistory(s.day):null
 const count=s.strokes.filter(Boolean).length
 const note=streak?`<p>${streak.streak} day${streak.streak===1?'':'s'} in a row · ${streak.prior===null?'No score yesterday':'Yesterday '+streak.prior+'%'}</p>`:''
 const active=part()
 const choices=mode==='mix'&&!s.touchup?`<div class="part-grid">${parts.map((name,id)=>{
  const index=s.order.indexOf(id)
  const done=!!s.strokes[index]
  return `<button data-part="${id}" class="secondary" ${done&&s.phase!=='end'||s.retried&&s.phase==='playing'?'disabled':''} aria-pressed="${id===active}">${icon(done?'check':'drop')}${name}</button>`
 }).join('')}</div>`:''
 const selector=mode==='mix'&&!s.challenge?`<h3>Pick a picture</h3><p>Your colors stay on the same five layers.</p><div class="scene-grid">${scenes.map((scene,i)=>`<button data-scene="${i}" aria-pressed="${s.scene===i}">${artwork(i,['#ff8583','#fccc4c','#70bfe9','#c6a5ef','#77d1a9'].map((_,k,a)=>a[(i+k)%5]),'choice'+i)}<span>${scene.title}</span></button>`).join('')}</div>`:''
 show(title,`<div class="in-progress" id="scene-picker">${artwork(s.scene,painted(s).colors,'window',active)}</div><p>${count} / 5 painted · ${s.phase==='end'&&mode==='mix'?'Choose a part to repaint.':s.touchup||s.retried&&!result()?'Finish refining this color.':choices&&count<5?'Tap a part to paint next.':parts[active]+' · Your best mix stays.'}</p>${choices}${selector}${note}`)
 const picker=$('scene-picker')
 if(choices)picker.onclick=e=>{
  if(!(e.target instanceof Element))return
  const group=e.target.closest('[data-region]')
  if(group)document.querySelector('#dialog-body button[data-part="'+group.getAttribute('data-region')+'"]')?.['click']()
 }
}
function study(){
 s.phase='study'
 s.left=clock()
 const until=Date.now()+clock()*1000
 render()
 timer=setInterval(()=>{
   const remaining=Math.ceil((until-Date.now())/1000)
   if(remaining===s.left)return
   s.left=remaining
   if(s.left<=0){s.phase='playing';render()}
   else bubble()
 },100)
}
function difficulty(){
 interruptStudy()
 show(memory()?'Memory options':'Choose difficulty',`<p>Changing ${memory()?'the theme or ':''}difficulty starts a fresh set of five rounds.</p>${memory()?btn('change-theme','memory','Change theme · '+themes[topic],'secondary',true):''}${levels.map((l,i)=>`<button class="choice" data-level="${i}" aria-pressed="${s.level===i}">${icon(s.level===i?'check':'level')}<span>${l}<small>${mixing()?['Simple pairs, then two longer recipes','Three to six drops','Subtle blends, up to ten drops'][i]:['Hue only','Hue and saturation','All three sliders'][i]+(memory()?' · '+[6,4,2][i]+' seconds':'')}</small></span></button>`).join('')}`)
}
$('dialog').addEventListener('click',e=>{
 if(!(e.target instanceof Element))return
 const option=e.target.closest('button')
 if(option?.dataset.scene!==undefined&&mode==='mix'&&!s.challenge){
   s.scene=+option.dataset.scene
   render()
   showPainting()
   track('Picture Selected')
   return
 }
 if(option?.dataset.part!==undefined){
   document.querySelector('dialog').close()
   const id=+option.dataset.part
   if(part()!==id||s.phase==='end')chooseRegion(id)
   return
 }
 if(e.target.closest('#change-theme')&&memory()){
  document.querySelector('dialog').close()
  create(s.level)
  $('begin').focus({preventScroll:true})
  return
 }
 const b=/** @type {HTMLButtonElement} */ (e.target.closest('[data-level]'))
 if(b){document.querySelector('dialog').close();if(s.level!==+b.dataset.level)create(+b.dataset.level)}
})
$('pick-scene').onclick=()=>showPainting()
const repeatedStep=stepGuard()
board.addEventListener('keydown',e=>{
 if(!(e.target instanceof Element)||!e.repeat||!['Enter',' '].includes(e.key))return
 const button=e.target.closest('button')
 if(button&&advancesGame(button))e.preventDefault()
})
board.addEventListener('click',async e=>{
 if(!(e.target instanceof Element))return
 const region=e.target.closest('#picture-live [data-open],button[data-piece]:enabled')
 if(region)return chooseRegion(Number(region.getAttribute('data-region')??region.getAttribute('data-piece')))
 const b=e.target.closest('button')
 if(!b||b.disabled||repeatedStep(b,e))return
 if(daily()&&s.day!==dateKey()){create();tell('A new Daily set is ready.');return}
 if(b.dataset.paint!==undefined)return paint(+b.dataset.paint)
 if(b.dataset.step){
   const axis=+b.dataset.for
   adjustColor(axis,s.values[axis]+Number(b.dataset.step))
   return
 }
 if(b.dataset.theme!==undefined){
   if(topic===+b.dataset.theme)return
   topic=+b.dataset.theme
   create(s.level)
   const active=board.querySelector('.themes [aria-pressed=true]')
   if(active instanceof HTMLElement)active.focus({preventScroll:true})
   return
 }
 if(b.dataset.coat){
   location.href='/paint-swirl-car/#coat-'+b.dataset.coat
   return
 }
 if(b.dataset.repaint!==undefined)return repaint(+b.dataset.repaint)
 if(b.dataset.coatId!==undefined){
   const id=+b.dataset.coatId
   for(const el of board.querySelectorAll('[data-coat-id]'))el.setAttribute('aria-pressed',String(el===b))
   $('car-pair').innerHTML=carPair(s,id)
   const label='Spray my '+scenes[s.scene].parts[id]+' color'
   $('paint-car').querySelector('span').textContent=label
   $('paint-car').setAttribute('aria-label',label)
   $('paint-car').title=label
   return
 }
 switch(b.id){
  case 'jump-car':{
    const selected=board.querySelector('[data-coat-id][aria-pressed=true]')
    if(selected instanceof HTMLElement)selected.focus({preventScroll:true})
    $('paint-car').closest('.bridge-car').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
    break
  }
  case 'paint-car':{
    const {colors}=painted(s)
    const id=Number(board.querySelector('[data-coat-id][aria-pressed=true]').getAttribute('data-coat-id'))
    saveTab(mode,topic,games)
    sendCoat(mode,colors[id])
    track('Painting To Car')
    location.href='/paint-swirl-car/#coat-'+colors[id].slice(1)
    break
  }
  case 'reuse':openPaints();break
  case 'canvas-link':showPainting();break
  case 'compare':{
    show(scenes[s.scene].title,preview(s,'zoom'))
    break
  }
  case 'keep-mix':save(b,'colors',{drops:[...s.drops].sort()});break
  case 'keep-art':save(b,'works',painted(s));break
  case 'share-art':
   await share('Here’s my '+scenes[s.scene].title+' painting. Try my five colors!',artLink(painted(s)),true)
   break
  case 'download':
    try{await exportArt(painted(s));track('Painting Downloaded')}catch{tell('This browser could not create a PNG.')}
    break
  case 'drill-now':if(daily()&&s.phase==='end')practice(s.day,s.strokes);break
  case 'end-week':$('my-week').click();break
  case 'end-rush':$('sprint').click();break
  case 'improve':repaint(s.scores.indexOf(Math.min(...s.scores)));break
  case 'level':difficulty();break
  case 'submit':submit();break
  case 'begin':study();break
  case 'hide':s.phase='playing';render();break
  case 'reset':
    if(mixing())replaceMix(s,[])
    else s.values=initial(item(),s.level)
    s.hint='';s.edited=false;render();break
  case 'undo':
    undoMix(s)
    s.edited=s.drops.length>1||s.drops[0]!==item().drops[0]
    $('brush').getAnimations().forEach(anim=>anim.cancel())
    board.style.setProperty('--paint',paints[s.drops.at(-1)??4][1])
    update()
    break
  case 'hint':if(!daily())hint();break
  case 'retry':
    if(daily())return
    s.retried=true;s.prior=s.value;s.edited=false;s.hint=''
    if(memory()){s.values=initial(item(),s.level);study()}
    else{s.phase='playing';render()}
    break
  case 'next':
    if(s.index===4||s.touchup){s.touchup=false;s.index=4;s.phase='end';render();focusGame()}else{s.index++;startRound()}
    break
  case 'again':create(s.level);focusGame();break
  case 'up':create(s.level+1);focusGame();break
  case 'share':{
    const key=makeDuel(mode,s,topic)
    const tag=daily()?(s.practice?'Daily practice · ':'Daily · ')+s.day+' UTC':mode+' / '+(memory()?themes[topic]+' / ':'')+levels[s.level]
    await share(`I scored ${average(s.scores)}% in Color Matching Game · ${tag} · ${inPictureOrder(s,s.scores).join(' · ')}. ${mode==='mix'?'Try these five colors!':'Try it!'}`,key)
    break
  }
 }
})
board.addEventListener('input',e=>{
 const input=e.target
 if(!(input instanceof HTMLInputElement)||input.dataset.axis===undefined)return
 adjustColor(+input.dataset.axis,input.valueAsNumber)
})
let follow
board.addEventListener('pointermove',e=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 cancelAnimationFrame(follow)
 follow=requestAnimationFrame(()=>{
   const r=pip.getBoundingClientRect()
   if(!r.width)return
   const x=Math.max(-4,Math.min(5,(e.clientX-r.left-r.width/2)/46))
   const y=Math.max(-3,Math.min(4,(e.clientY-r.top-r.height/2)/45))
   $('look').style.transform=`translate(${x}px,${y}px)`
 })
})
document.addEventListener('click',e=>{
 if(!(e.target instanceof Element))return
 const a=e.target.closest('a')
 if(a?.getAttribute('aria-label')==='Play'&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
   e.preventDefault()
   history.replaceState(null,'','#'+mode)
   focusGame()
 }
 if(a?.hash==='#guide'||a?.hash==='#color-matcher')interruptStudy()
 if(a?.hash===location.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
   if(modes.includes(a.hash.slice(1)))focusGame()
   else if(/^#shade-\d+$/.test(a.hash)){e.preventDefault();route()}
 }
})
// 只吸附正在玩的游戏。横屏内跨断点缩放时导航高度也会变化。
let wasLandscape=landscape.matches
window.addEventListener('resize',()=>{
 const rotated=wasLandscape!==landscape.matches
 wasLandscape=landscape.matches
 if((!rotated&&!wasLandscape&&s?.phase!=='end')||$('dialog').hasAttribute('open'))return
 const rect=board.getBoundingClientRect()
 if(rect.top>=innerHeight||rect.bottom<innerHeight/2)return
 if(rotated||Math.abs(rect.top-3)<64||scrollY===0)focusGame()
})
window.addEventListener('hashchange',route)
route()
