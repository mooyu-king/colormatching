import {listFor,saveTab,restoreTab} from './resume.js?v=04d08ec56b'
import {themes, initial, paints, recipes, dateKey, average, levels, modes, blend, hsl, hex, score, mixStep, direction, readRecord, record} from './engine.js?v=04d08ec56b'
import {icon, btn} from './icons.js?v=04d08ec56b'
import {picture, dollop} from './art.js?v=04d08ec56b'
import {share, show, track, tone} from './site.js?v=04d08ec56b'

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
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)interruptStudy()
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
function focusGame(){
 const landscape=matchMedia('(orientation:landscape) and (max-height:500px)').matches
 window.scrollTo({top:landscape?board.getBoundingClientRect().top+scrollY-3:0,behavior:'instant'})
}
const mixing=()=>mode==='mix'||mode==='daily'
const daily=()=>mode==='daily'
const memory=()=>mode==='memory'
const item=()=>s.list[s.index]
const current=()=>mixing()?blend(s.drops):hsl(s.values)
const result=()=>s.phase==='result'
const scoreKey=()=>daily()?'day-'+s.day:mode+'-'+s.level+(memory()?'-'+topic:'')
const clock=()=>[6,4,2][s.level]

function create(level=0,fixed=-1){
 const day=dateKey()
 const seed=daily()?day:Math.random().toString()
 if(!daily()&&fixed===-1&&mode==='mix'&&level===0&&readRecord('introduced')===null)fixed=0
 s={day,level,seed,fixed,scores:[],index:0,list:listFor(mode,{level,seed,fixed},topic)}
 games.set(mode,s)
 startRound()
}
function startRound(){
 s.drops=mixing()?[item().drops[0]]:[]
 s.values=mixing()?[]:initial(item(),s.level)
 s.phase=memory()?'ready':'playing'
 s.retried=false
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
 if(match&&recipes[Number(match[1])]){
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
 if(match||modes.includes(key))focusGame()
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
 else if(s.edited&&!daily()&&s.level===0&&score(current(),t.target)>=95)face('happy','That looks really close!')
 else if(s.edited)face('smile',s.drops.length>=12?'Full palette! Undo or check.':'Looking good. Ready to check?')
 else face('smile',daily()?'Five shades. One try each!':t.id===0?'Try adding yellow to rose!':'Mix paints to match my color!')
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
 else if(result()||!s.edited||$('sample').querySelector('.portrait'))$('sample').replaceChildren()
 $('goal-name').textContent=hidden?'Hidden':result()?hex(t.target):mixing()||art?t.name:'Target'
 $('sample-name').textContent=result()?hex(current()):mixing()?'Your mix':'Your color'
 $('score').textContent=result()?s.value+'%':''
 if(mixing()&&!result()){
  $('drops').textContent=s.drops.length+' / 12 drops'
  button('undo').disabled=!s.drops.length
  button('reset').disabled=!s.drops.length
  button('submit').disabled=!s.drops.length
  document.querySelectorAll('button[data-paint]').forEach((el,i)=>{
    const count=s.drops.filter(n=>n===i).length
    el.toggleAttribute('disabled',s.drops.length>=12)
    el.setAttribute('aria-label',paints[i][0]+', '+count+' drops')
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
  const caption=s.value===100?'Exact match':s.value>=90?'Beautiful match':s.value>=70?'Nearly there':'A good start'
  const trace=mixing()?paints.map(([name],i)=>{const count=s.drops.filter(d=>d===i).length;return count?name+' × '+count:''}).filter(Boolean).join(' · '):s.values.map((v,i)=>['H','S','L'][i]+v).join(' · ')
  const comparison=mixing()?trace:'Yours · '+trace+'<br>Target · '+item().values.map((v,i)=>['H','S','L'][i]+v).join(' · ')
  return `<div class="result-text"><strong>${caption}${gained}</strong><span>${comparison}</span><small>${s.retried?'Best attempt counts. ':''}${mixing()&&s.value>=90?(s.saved?'Saved in your Color Book':'Storage unavailable'):daily()?'First attempt counts.':!mixing()?'H = hue, S = saturation, L = lightness.':'Compare the two swatches.'}</small></div>
  <div class="actions">${!daily()&&s.value<100?btn('retry','undo',memory()?'Look again':'Refine','secondary',true):''}${btn('next','arrow',s.index===4?'Results':'Next round','primary',true)}</div>`
 }
 const adjust=mixing()?`<div class="paints">${paints.map(([name,c],i)=>`<button type="button" data-paint="${i}" title="Add ${name}">${dollop(i,c)}<b></b><span>${name}</span></button>`).join('')}</div>`:
 `<div id="sliders">${['Hue','Saturation','Lightness'].slice(0,s.level+1).map((name,i)=>`<div class="axis"><label for="axis${i}">${name}<span id="n${i}"></span></label><button type="button" data-step="-1" data-for="${i}" aria-label="Decrease ${name}">${icon('minus')}</button><input id="axis${i}" type="range" min="0" max="${i===0?359:100}" value="${s.values[i]}" data-axis="${i}" aria-label="${name}"><button type="button" data-step="1" data-for="${i}" aria-label="Increase ${name}">${icon('plus')}</button></div>`).join('')}</div>`
 return `<div class="palette">
 <div class="palette-head"><strong>${mixing()?'Paint palette':'Adjust color'}</strong><span id="drops"></span>
 ${mixing()?btn('undo','undo','Undo last drop'):''}${btn('reset','reset',mixing()?'Clear paint':'Reset sliders')}</div>
 ${adjust}</div><div class="submit-box">${btn('submit','check','Check match','primary',true)}${!daily()&&!memory()?btn('hint','hint','Get a hint','subtle',true):''}</div>`
}
function render(){
 clearInterval(timer)
 board.dataset.mode=mode
 board.dataset.phase=s.phase
 document.querySelectorAll('.modes a').forEach(a=>{
   if(a instanceof HTMLAnchorElement&&a.hash==='#'+mode)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 })
 $('round').textContent='Round '+(s.index+1)+' / 5'
 $('pips').innerHTML=s.list.map((_,i)=>`<i class="${i===s.index?'now':i<s.index?'done':''}"></i>`).join('')
 $('level').innerHTML=icon(daily()?'daily':'level')+(daily()?s.day+' UTC':levels[s.level]+icon('down'))
 button('level').disabled=daily()
 $('level').title=daily()?'Same colors for everyone':memory()?'Choose difficulty or theme':'Choose difficulty'
 $('level').setAttribute('aria-label',daily()?'Daily set '+s.day:'Difficulty '+levels[s.level]+(memory()?', theme '+themes[topic]:''))
 mark('finish',s.phase==='end')
 mark('stage',s.phase!=='end')
 mark('work',s.phase!=='end')
 if(pip.parentElement!==artist)artist.append(pip)
 if(s.phase==='end'){summary();return}
 $('work').innerHTML=tools()
 $('between').innerHTML=result()?'':icon('arrow')
 board.style.setProperty('--paint',mixing()?paints[s.drops.at(-1)??4][1]:hex(current()))
 update()
 if(lastPhase&&lastPhase!==s.phase){
   const a=$('work').querySelector('input,#next,#begin,#submit')
   if(a instanceof HTMLElement&&s.phase!=='study')a.focus({preventScroll:true})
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
   const spot=document.createElement('i')
   el.append(spot)
   spot.style.background=c
   const a=spot.animate([{transform:'scale(.04)',opacity:1},{transform:'scale(1.55)',opacity:0}],{duration:440,easing:'ease-out'})
   a.onfinish=()=>spot.remove()
   $('brush').animate([{transform:'rotate(-22deg)'},{transform:'rotate(12deg)'},{transform:'rotate(0deg)'}],{duration:390})
 }
}
function submit(){
 if(s.phase!=='playing'||(mixing()&&!s.drops.length))return
 const t=item()
 s.value=score(current(),t.target)
 s.phase='result'
 s.scores[s.index]=Math.max(s.value,s.scores[s.index]??0)
 if(mixing()&&s.value>=90)s.saved=record('shade-'+t.id,s.value)!==null
 if(mode==='mix')record('introduced',1)
 if(s.prior!==null&&s.value>s.prior)track('Match Improved')
 track('Color Checked')
 tone(s.value>=90?830:440,.18)
 if(s.value>=90)setTimeout(()=>tone(1100,.23),120)
 render()
}
function summary(){
 const total=average(s.scores)
 const best=record(scoreKey(),total,daily())
 if(!s.completed){track('Game Completed');s.completed=true}
 const low=s.list[s.scores.indexOf(Math.min(...s.scores))]
 const promote=!daily()&&s.level<2&&total>=85
 const challenge=promote?btn('up','level','Try '+levels[s.level+1],'link',true):mixing()&&total<100?btn('practice','mix','Practice '+low.name,'link',true):''
 board.dataset.mood=total>=85?'happy':'smile'
 $('finish').innerHTML=`<div class="trophy" id="prize">${icon('star')}</div><h2>${total}% average match</h2>
 <div class="recap">${s.list.map((r,i)=>`<div><i style="background:${hex(r.target)}"></i>${s.scores[i]}%</div>`).join('')}</div>
 <span>${best===null?'Score available this session only':(daily()?'First full run today':'Personal best · '+levels[s.level])+' · '+best+'%'}</span>
 <div class="actions">${btn('share','share','Share score','secondary',true)}${btn('again','reset',daily()?'Practice again':'Play again','primary',true)}</div>
 ${challenge||`<a class="link" href="/color-book/">${icon('book')} Open Color Book</a>`}`
 $('prize').prepend(pip)
 $('again').focus({preventScroll:true})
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
 show(memory()?'Memory options':'Choose difficulty',`<p>Changing ${memory()?'the theme or ':''}difficulty starts a fresh set of five rounds.</p>${memory()?btn('change-theme','memory','Change theme · '+themes[topic],'secondary',true):''}${levels.map((l,i)=>`<button class="choice" data-level="${i}" aria-pressed="${s.level===i}">${icon(s.level===i?'check':'level')}<span>${l}<small>${mixing()?['Two paint drops','Three to six drops','Subtle blends, up to ten drops'][i]:['Hue only','Hue and saturation','All three sliders'][i]+(memory()?' · '+[6,4,2][i]+' seconds':'')}</small></span></button>`).join('')}`)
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
board.addEventListener('click',async e=>{
 if(!(e.target instanceof Element))return
 const b=e.target.closest('button')
 if(!b||b.disabled)return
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
 switch(b.id){
  case 'level':difficulty();break
  case 'submit':submit();break
  case 'begin':study();break
  case 'hide':s.phase='playing';render();break
  case 'reset':s.hint='';s.edited=false;s.drops=[];s.values=mixing()?[]:initial(item(),s.level);render();break
  case 'undo':s.drops.pop();s.hint='';s.edited=!!s.drops.length;board.style.setProperty('--paint',paints[s.drops.at(-1)??4][1]);update();break
  case 'hint':s.hint=advice();bubble();break
  case 'retry':
    s.retried=true;s.prior=s.value;s.edited=false;s.hint=''
    if(memory()){s.values=initial(item(),s.level);study()}
    else{s.phase='playing';render()}
    break
  case 'next':
    if(s.index===4){s.phase='end';render()}else{s.index++;startRound()}
    break
  case 'again':create(s.level);break
  case 'up':create(s.level+1);break
  case 'practice':{
    const target=s.list[s.scores.indexOf(Math.min(...s.scores))]
    history.replaceState(null,'','#shade-'+target.id)
    route()
    break
  }
  case 'share':await share(`I scored ${average(s.scores)}% in Color Matching Game · ${daily()?s.day+' UTC':mode+' / '+(memory()?themes[topic]+' / ':'')+levels[s.level]} · ${s.scores.join(' · ')}. Try it!`,mode);break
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
window.addEventListener('hashchange',route)
route()
