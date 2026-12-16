import {advancesGame,stepGuard} from './interaction.js?v=78016d6ce5'
import {artwork,scenes,exportArt} from './postcard.js?v=78016d6ce5'
import {pinned,collect,previous,remember,measurePlay,dayHistory} from './collection.js?v=78016d6ce5'
import {painted,preview,bookmark,recap} from './finish.js?v=78016d6ce5'
import {pick,sharedHand,handTargets} from './engine.js?v=78016d6ce5'
import {listFor,saveTab,restoreTab} from './resume.js?v=78016d6ce5'
import {themes, initial, paints, recipes, dateKey, average, levels, modes, blend, hsl, hex, score, mixStep, direction, readRecord, record} from './engine.js?v=78016d6ce5'
import {icon, btn} from './icons.js?v=78016d6ce5'
import {picture, dollop} from './art.js?v=78016d6ce5'
import {share, show, track, tone, tell} from './site.js?v=78016d6ce5'

const $=id=>document.getElementById(id)
const button=id=>/** @type {HTMLButtonElement} */ ($(id))
const board=$('studio')
let mode, s, timer, lastPhase, topic=0
const games=new Map()
const priorTab=restoreTab(games)
topic=priorTab?.topic??0
function interruptStudy(){
 if(s?.phase!=='study')return
 s.phase='ready'
 render()
}
$('install').addEventListener('click',interruptStudy,true)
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
 const end=s.phase==='end'?Math.max(0,Math.min(top,rect.bottom+scrollY+8-innerHeight)):0
 window.scrollTo({top:landscape.matches?top:end,behavior:'instant'})
}
const mixing=()=>mode==='mix'||mode==='daily'
const daily=()=>mode==='daily'
const memory=()=>mode==='memory'
const item=()=>s.list[s.index]
const current=()=>mixing()?blend(s.drops):hsl(s.values)
const result=()=>s.phase==='result'
const scoreKey=()=>daily()?'day-'+s.day:mode+'-'+s.level+(memory()?'-'+topic:'')
const clock=()=>[6,4,2][s.level]

function create(level=0,fixed=-1,deal=null,sharedScene=0){
 const oldScene=s?.scene
 if(mode==='mix'&&location.hash.startsWith('#mix-')&&!deal)history.replaceState(null,'','#mix')
 if(mode==='mix'&&location.hash.startsWith('#shade-')&&fixed===-1)history.replaceState(null,'','#mix')
 const day=dateKey()
 const seed=daily()?day:Math.random().toString()
 if(!deal&&!daily()&&fixed===-1&&mode==='mix'&&level===0&&!s?.checked&&readRecord('introduced')===null)fixed=0
 const list=deal?handTargets(deal):mode==='mix'?pick('mix',level,seed,fixed,s?.ids??previous(level)):listFor(mode,{level,seed,fixed},topic)
 const ids=mode==='mix'?list.map(t=>t.id):undefined
 const scene=daily()?Math.floor(Date.parse(day)/86400000)%2:deal?sharedScene:oldScene===0?1:0
 s={day,level,seed,fixed,scores:[],strokes:[],independent:[],index:0,list,ids,scene,
   challenge:!!deal,practice:daily()&&readRecord('day-'+day)!==null}
 if(mode==='mix'&&!deal)remember(level,list)
 games.set(mode,s)
 startRound()
}
function startRound(){
 s.drops=mixing()?[item().drops[0]]:[]
 s.values=mixing()?[]:initial(item(),s.level)
 s.phase=memory()?'ready':'playing'
 s.retried=false
 s.used=false
 s.hint=''
 s.prior=null
 s.edited=false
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
 const match=/^shade-(\d{1,2})$/.exec(key)
 const hand=sharedHand(key)
 if(hand){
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
 else if(s.edited&&!daily()&&mixing()&&s.level===0&&score(current(),t.target)===100)face('happy','You’ve got it! Check now.')
 else if(s.edited&&!daily()&&s.level===0&&score(current(),t.target)>=95)face('happy','That looks really close!')
 else if(s.edited&&!daily()&&mixing()&&s.drops.length>1&&score(current(),t.target)>score(blend(s.drops.slice(0,-1)),t.target))face('smile','Getting closer! Keep going.')
 else if(s.edited)face('smile',s.drops.length>=12?'Full palette! Undo or check.':'Ready to check your mix?')
 else face('smile',daily()?(s.practice?'Practice · First score stays.':'Five shades. One try each!'):t.id===0?'Try adding yellow to rose!':s.challenge?'Match your friend’s palette!':s.index===0&&readRecord('introduced')?'Welcome back, painter!':'Let’s paint the '+scenes[s.scene].parts[s.index].toLowerCase()+'!')
}
function update(){
 const t=item()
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
  button('undo').disabled=!s.drops.length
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
function tools(){
 if(s.phase==='ready'&&s.index===0)return `<div class="ready"><strong>Choose a theme · ${clock()}s to remember</strong>
 <div class="themes" role="group" aria-label="Memory theme">${themes.map((name,i)=>`<button data-theme="${i}" type="button" aria-pressed="${i===topic}">${icon(['drop','face','flag'][i])}${name}</button>`).join('')}</div>
 ${btn('begin','play','Show color','primary',true)}</div>`
 if(s.phase==='ready'||s.phase==='study')return `<div class="ready"><strong>${clock()} seconds to remember</strong><span>After the color disappears, rebuild it with the sliders.</span>${s.phase==='ready'?btn('begin','play','Show color','primary',true):btn('hide','memory','Hide now','primary',true)}</div>`
 if(result()){
  const gained=s.prior===null?'':(s.value>=s.prior?' +':' ')+(s.value-s.prior)+' pts'
  const pin=mixing()?bookmark('colors',{drops:[...s.drops].sort()}):''
  const caption=s.value===100?'Exact match':s.value>=90?'Beautiful match':s.value>=70?'Nearly there':'A good start'
  const trace=mixing()?paints.map(([name],i)=>{const count=s.drops.filter(d=>d===i).length;return count?name+' × '+count:''}).filter(Boolean).join(' · '):s.values.map((v,i)=>['H','S','L'][i]+v).join(' · ')
  const comparison=mixing()?trace:'Yours · '+trace+'<br>Target · '+item().values.map((v,i)=>['H','S','L'][i]+v).join(' · ')
  const progress=mixing()?`<button id="art-progress" aria-label="See painting so far">${artwork(s.scene,painted(s).colors,'small',s.index)}<span>${s.strokes.filter(Boolean).length} / 5 painted</span></button>`:''
  return `${progress}<div class="result-text">${pin}<strong>${caption}${gained}</strong><span>${comparison}</span><small data-feedback><span>${s.retried?'Best attempt counts. ':''}${mixing()&&s.value>=90?(s.saved?'Saved in your Color Book':'Storage unavailable'):daily()?'First attempt counts.':!mixing()?'H = hue, S = saturation, L = lightness.':'Compare the two swatches.'}</span><span role="status"></span></small></div>
  <div class="actions">${!daily()&&s.value<100?btn('retry','undo',memory()?'Look again':'Refine','secondary',true):''}${btn('next','arrow',s.touchup?'Back to art':s.index===4?'Results':'Next round','primary',true)}</div>`
 }
 const adjust=mixing()?`<div class="paints">${paints.map(([name,c],i)=>`<button type="button" data-paint="${i}" title="Add ${name}">${dollop(i,c)}<b></b><span>${name}</span></button>`).join('')}</div>`:
 `<div id="sliders">${['Hue','Saturation','Lightness'].slice(0,s.level+1).map((name,i)=>`<div class="axis"><label for="axis${i}">${name}<span id="n${i}"></span></label><button type="button" data-step="-1" data-for="${i}" aria-label="Decrease ${name}">${icon('minus')}</button><input id="axis${i}" type="range" min="0" max="${i===0?359:100}" value="${s.values[i]}" data-axis="${i}" aria-label="${name}"><button type="button" data-step="1" data-for="${i}" aria-label="Increase ${name}">${icon('plus')}</button></div>`).join('')}</div>`
 return `<div class="palette">
 <div class="palette-head"><strong>${mixing()?'Paint palette':'Adjust color'}</strong><span id="drops"></span>
 ${mixing()?btn('undo','undo','Undo last drop'):''}${btn('reset','reset',mixing()?'Clear paint':'Reset sliders')}</div>
 ${adjust}</div><div class="submit-box">${btn('submit','check','Check match','primary',true)}${!daily()&&!memory()?btn('hint','hint','Get a hint','subtle',true):''}</div>`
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
 if(mixing()&&s.phase!=='end'){
   const part=scenes[s.scene].parts[s.index]
   const link=$('canvas-link')
   link.innerHTML=artwork(s.scene,painted(s).colors,'mini',result()?s.index:-1)+'<span>'+part+'</span>'
   link.title='View painting · '+part
   link.setAttribute('aria-label',link.title)
 }
 $('pips').innerHTML=s.list.map((_,i)=>`<i class="${s.phase==='end'?'done':i===s.index?'now':i<s.index?'done':''}"></i>`).join('')
 $('level').innerHTML=icon(daily()?'daily':'level')+(daily()?s.day+' UTC':levels[s.level]+icon('down'))
 button('level').disabled=daily()
 $('level').title=daily()?'Same colors for everyone':memory()?'Choose difficulty or theme':'Choose difficulty'
 $('level').setAttribute('aria-label',daily()?'Daily set '+s.day:'Difficulty '+levels[s.level]+(memory()?', theme '+themes[topic]:''))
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
}
function paint(i){
 if(s.phase!=='playing'||!mixing()||s.drops.length>=12)return
 const c=paints[i][1]
 board.style.setProperty('--paint',c)
 s.drops.push(i)
 s.edited=true
 s.hint=''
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
   const brush=$('brush')
   brush.getAnimations().forEach(anim=>anim.cancel())
   brush.animate([{transform:'rotate(-18deg)'},{transform:'rotate(18deg)'},{transform:'rotate(0deg)'}],{duration:360})
 }
}
function submit(){
 if(s.phase!=='playing'||(mixing()&&!s.drops.length))return
 const t=item()
 if(!s.checked){
   measurePlay('check',dateKey(),track)
   s.checked=true
 }
 s.value=score(current(),t.target)
 if(!s.retried)s.independent[s.index]=!s.used&&s.value===100
 if(mixing()&&s.value>=(s.scores[s.index]??0))s.strokes[s.index]=s.drops.slice()
 s.phase='result'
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
 const total=average(s.scores)
 const best=record(scoreKey(),total,daily())
 if(!s.completed){
   track('Game Completed')
   measurePlay('finish',s.day,track)
   s.completed=true
 }
 board.dataset.mood=total>=85?'happy':'smile'
 const finish=$('finish')
 finish.innerHTML=recap(s,mode,best)
 $('prize').prepend(pip)
 const primary=finish.querySelector('.primary')
 if(primary instanceof HTMLElement)primary.focus({preventScroll:true})
}
function repaint(i){
 if(mode!=='mix'||s.phase!=='end'||!s.strokes[i])return
 s.index=i
 s.touchup=true
 s.drops=s.strokes[i].slice()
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
function showPainting(){
 const {title,parts}=scenes[s.scene]
 const streak=daily()?dayHistory(s.day):null
 const count=s.strokes.filter(Boolean).length
 const note=streak?`<p>${streak.streak} day${streak.streak===1?'':'s'} in a row · ${streak.prior===null?'No score yesterday':'Yesterday '+streak.prior+'%'}</p>`:''
 show(title,`<div class="in-progress">${artwork(s.scene,painted(s).colors,'window')}</div><p>${count} of 5 painted. ${parts[s.index]} uses your best mix for this round. Finish all five to compare and save your painting.</p>${note}`)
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
 if(e.target.closest('#change-theme')&&memory()){
  document.querySelector('dialog').close()
  create(s.level)
  $('begin').focus({preventScroll:true})
  return
 }
 const b=/** @type {HTMLButtonElement} */ (e.target.closest('[data-level]'))
 if(b){document.querySelector('dialog').close();if(s.level!==+b.dataset.level)create(+b.dataset.level)}
})
const repeatedStep=stepGuard()
board.addEventListener('keydown',e=>{
 if(!(e.target instanceof Element)||!e.repeat||!['Enter',' '].includes(e.key))return
 const button=e.target.closest('button')
 if(button&&advancesGame(button))e.preventDefault()
})
board.addEventListener('click',async e=>{
 if(!(e.target instanceof Element))return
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
 if(b.dataset.repaint!==undefined)return repaint(+b.dataset.repaint)
 switch(b.id){
  case 'art-progress':case 'canvas-link':showPainting();break
  case 'compare':{
    const target=b.getAttribute('aria-pressed')!=='true'
    b.setAttribute('aria-pressed',String(target))
    b.setAttribute('aria-label',target?'Show my painting':'Show target painting')
    b.title=b.getAttribute('aria-label')
    b.querySelector('span').textContent=target?'Mine':'Target'
    $('landscape').innerHTML=preview(s,target)
    $('canvas-mode').textContent=target?'Target painting':'Your painting'
    for(const id of ['keep-art','download']){
      button(id).disabled=target
      button(id).title=target?'Switch to Mine to save your painting':button(id).getAttribute('aria-label')
    }
    break
  }
  case 'keep-mix':save(b,'colors',{drops:[...s.drops].sort()});break
  case 'keep-art':save(b,'works',painted(s));break
  case 'download':
    try{await exportArt(painted(s));track('Painting Downloaded')}catch{tell('This browser could not create a PNG.')}
    break
  case 'improve':repaint(s.scores.indexOf(Math.min(...s.scores)));break
  case 'level':difficulty();break
  case 'submit':submit();break
  case 'begin':study();break
  case 'hide':s.phase='playing';render();break
  case 'reset':s.hint='';s.edited=false;s.drops=[];s.values=mixing()?[]:initial(item(),s.level);render();break
  case 'undo':
    s.drops.pop()
    s.hint=''
    s.edited=s.drops.length>1||s.drops[0]!==item().drops[0]
    $('brush').getAnimations().forEach(anim=>anim.cancel())
    board.style.setProperty('--paint',paints[s.drops.at(-1)??4][1])
    update()
    break
  case 'hint':hint();break
  case 'retry':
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
    const key=mode==='mix'&&s.ids?'mix-'+s.level+'-'+s.ids.join('-')+'-s'+s.scene:mode
    const tag=daily()?(s.practice?'Daily practice · ':'Daily · ')+s.day+' UTC':mode+' / '+(memory()?themes[topic]+' / ':'')+levels[s.level]
    await share(`I scored ${average(s.scores)}% in Color Matching Game · ${tag} · ${s.scores.join(' · ')}. ${mode==='mix'?'Try these five colors!':'Try it!'}`,key)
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
 if(a?.hash==='#guide')interruptStudy()
 if(a?.hash===location.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
   if(modes.includes(a.hash.slice(1)))focusGame()
   else if(a.hash==='#shade-0'){e.preventDefault();route()}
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
