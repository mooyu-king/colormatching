import {icon,btn} from './icons.js?v=68ffa71d99'
import {show,track,tone,tell,copy} from './site.js?v=68ffa71d99'
import {entry,keepFirst} from './league.js?v=68ffa71d99'
import {dateKey} from './engine.js?v=68ffa71d99'
import {verdict} from './duel.js?v=68ffa71d99'
import {openBooth,validHex,takeCoat} from './boothState.js?v=68ffa71d99'
const $=id=>document.getElementById(id)
const canvas=/** @type {HTMLCanvasElement} */ ($('booth'))
const input=/** @type {HTMLInputElement} */ ($('hex-input'))
const picker=/** @type {HTMLInputElement} */ ($('picker'))
const still=matchMedia('(prefers-reduced-motion:reduce)')
const key='pip-garage-v1'
const modes=['free','mix','daily']
const scenePath='/garage/studio.js',paintPath='/garage/pigments.js'
const {pigments,grade,getChallenge,mixPaint,trainingDeck}=await import(paintPath)
const book=openBooth()
const transfer=takeCoat(location.hash)
let applying=!!transfer,fromPainting=false
const practice=trainingDeck(Math.random,book.seen)
let stored
try{stored=JSON.parse(localStorage.getItem(key))}catch{}
let coat=validHex(stored?.coat)?stored.coat:'#8354EE'
let model=stored?.model==='g-class'?'g-class':'chiron'
let room,mode='free',day=dateKey(),drops=[],opponent=null,target=null,finished=false,locked=false
let hex=coat,contact=null,lastX=0,attempt=null
let first=false,started=false,pendingRoute=false
const swatches=['#FD833D','#00B7AE','#FF4B76','#7F68F5','#267BDB','#F5D55C']
function say(text,happy=false){
 $('pit-tip').textContent=text
 $('pit-pip').dataset.mood=happy?'happy':'smile'
}
function recipe(){return pigments.map((_,i)=>drops.filter(n=>n===i).length)}
function updateScene(){
 room?.mix({recipe:recipe(),hex:mixPaint(recipe()),progress:drops.length ? .01 : 0,angle:0})
}
function sync(){
 const free=mode==='free'
 const counts=recipe()
 const mixed=free?hex:mixPaint(counts)
 input.disabled=picker.disabled=locked
 for(const b of document.querySelectorAll('#garage button')){
  if(!(b instanceof HTMLButtonElement))continue
  b.disabled=locked&&!b.hasAttribute('data-spin')&&b.id!=='wide'
  if(b.dataset.mode)b.setAttribute('aria-pressed',String(b.dataset.mode===(mode==='duel'?'mix':mode)))
  if(b.dataset.model)b.setAttribute('aria-pressed',String(b.dataset.model===model))
  if(b.dataset.ink!==undefined){
   const n=+b.dataset.ink
   const label=counts[n]?String(counts[n]):''
   const counter=b.querySelector('b')
   if(counter.textContent!==label)counter.textContent=label
   b.setAttribute('aria-label',pigments[n].name+' · '+counts[n]+' drops')
   b.disabled=locked||drops.length>=30
  }
 }
 $('free-tools').hidden=!free||finished
 $('mix-tools').hidden=free||finished
 $('finish-coat').hidden=!finished
 $('spray').hidden=finished
 $('guide-line').hidden=!target
 $('chosen-hex').textContent=coat
 $('base-chip').style.background=coat
 $('flat').style.color=coat
 $('mix-code').textContent=mixed||'Empty'
 $('mix-chip').style.background=mixed||'#eeeef5'
 $('drop-count').textContent=drops.length+' / 30'
 for(const id of ['wipe','take-back'])$(id).toggleAttribute('disabled',locked||!drops.length)
 $('spray').toggleAttribute('disabled',locked||!mixed)
 $('spray').querySelector('span').textContent=locked?'Spraying…':free?'Spray color':mode==='daily'&&!attempt?'Spray daily coat':'Mix & spray'
 if(target){
  $('target-chip').style.background=target.hex
  $('target-code').textContent=target.hex
  $('coat-label').textContent=mode==='daily'?(attempt&&!first?'Practice · ':'One shot · ')+day+' UTC':opponent!==null?'Beat '+opponent+'%':target.level+' · '+target.recipe.filter(Boolean).length+' paints'
 }
}
function fill(color){
 hex=color.toUpperCase()
 input.value=hex
 picker.value=hex
 input.removeAttribute('aria-invalid')
 $('picker-error').hidden=true
 sync()
}
function rememberMode(leaving=false){
 if(!started)return
 const done=locked||finished
 if((mode==='free'&&(!hex||hex===coat||locked))||(leaving&&done)){
  book.store(mode,null)
  return
 }
 book.store(mode,{day,drops:drops.slice(),recipe:target?.recipe,rival:opponent,hex:mode==='free'?hex:coat,finished:done,first})
}
function fitActions(){
 const action=finished?$('finish-coat'):$('spray')
 const outer=$('garage')
 if(outer.matches('.expanded,:fullscreen')||document.querySelector('dialog[open]'))return
 const top=outer.getBoundingClientRect().top
 const offset=action.getBoundingClientRect().bottom+8-innerHeight
 if(offset>0&&top>=0&&top<innerHeight*.55)window.scrollBy({top:Math.max(0,top-4),behavior:'instant'})
}
function loadMode(next,restart=false,rival=null){
 if(locked)return
 rememberMode(true)
 started=true
 mode=next
 opponent=rival
 day=dateKey()
 attempt=entry('car',day)
 if(restart)book.store(mode,null)
 const slot=book.read(mode,day,opponent)
 if(mode==='mix'){
  target=slot?.target?{...slot.target,hex:mixPaint(slot.target.recipe)}:practice()
 }else target=mode==='free'?null:getChallenge('car',day)
 drops=slot?.drops??[]
 finished=!!slot?.finished
 first=finished&&mode==='daily'&&slot.first
 if(finished)coat=mixPaint(recipe())
 room?.setCarTarget(coat)
 $('pit-status').textContent=''
 say(next==='daily'?(attempt?'Your first coat scored '+attempt.total+'%. Practice freely.':'Match the chip. Your first spray counts!'):next==='duel'?'Try the same shade as your friend.':next==='mix'?target.level==='Hard'?'Three colors plus White or Black. Start with small drops.':target.level==='Medium'?'Mix two colors, then add White or Black.':'Try equal drops of two colors.':'Choose a color. I’ll grab the sprayer!')
 fill(mode==='free'&&slot?.hex?slot.hex:coat)
 updateScene()
 if(finished)showScore(grade(target.hex,coat))
 else if(drops.length)say('Your mix is ready. Keep adding drops or spray!')
 fitActions()
}
function route(){
 const code=location.hash.slice(1)
 const practiceDay=code==='practice-daily'
 const custom=/^coat-([a-f0-9]{6})(?:-(chiron|g-class))?$/i.exec(code)
 const duel=/^race-(\d{4}-\d\d-\d\d)-(\d{1,3}(?:\.\d)?)$/.exec(code)
 if(locked){
  pendingRoute=!!custom||!!duel||practiceDay||modes.includes(code)
  return
 }
 if(practiceDay){
  history.replaceState(null,'','#daily')
  loadMode('daily')
  if(finished&&attempt)loadMode('daily',true)
  fitActions()
 }else if(custom){
  if(custom[2])model=custom[2].toLowerCase()
  loadMode('free',true)
  fill('#'+custom[1])
  room?.selectCar(model)
  say('Your color is ready. Tap Spray color!')
 }else if(duel&&duel[1]===dateKey()&&+duel[2]<=100){
  loadMode('duel',false,+duel[2])
 }else{
  if(started&&!duel&&!modes.includes(code))return
  loadMode(duel?'daily':modes.includes(code)?code:'free')
  if(duel)say('That race ended. Try today’s car color.')
 }
}
function save(color=coat){
 try{localStorage.setItem(key,JSON.stringify({coat:color,model}))}catch{}
}
function spray(){
 if(locked||finished)return
 applying=false
 if((mode==='daily'||mode==='duel')&&day!==dateKey()){newDay();return}
 const color=mode==='free'?hex:mixPaint(recipe())
 if(!color)return
 locked=true
 const answer=target?grade(target.hex,color):null
 if(mode==='daily')attempt=entry('car',day)
 first=mode==='daily'&&!attempt
 if(first)keepFirst('car',day,recipe(),answer.score,[color,target.hex])
 // 点下喷涂即提交，动画期间刷新也可恢复本次车色和结果。
 save(color)
 rememberMode()
 sync()
 room?.finishPour()
 room?.mix({recipe:recipe(),hex:color,progress:1,angle:0})
 const complete=()=>{
  if(!locked)return
  locked=false
  coat=color
  finished=!!answer
  if(pendingRoute){pendingRoute=false;route();return}
  if(!answer){
   say(room?.carReady()?'Nice finish! Drag to see the reflections.':'Great color! Your paint code is ready.',true)
   $('pit-status').textContent='Applied '+coat
  }else showScore(answer)
  sync()
  if(!['#how','#faq'].includes(location.hash))fitActions()
  tone(660,.16)
  track('Car Painted')
  if(transfer&&mode==='free'){
   if(!fromPainting&&coat===transfer.color){track('Painting Color Applied');fromPainting=true}
   else if(fromPainting&&coat!==transfer.color){track('Painting Color Remixed');fromPainting=false}
  }
 }
 if(room?.carReady()&&!still.matches){
  room.sprayCar(color,complete)
 }else{room?.setCarTarget(color);complete()}
}
function showScore(answer){
   const result=$('finish-coat')
   const line=first?'Daily score':opponent!==null?verdict(answer.score,opponent):'Practice score'
   const formula=target.recipe.map((v,i)=>v?pigments[i].name+' × '+v:'').filter(Boolean).join(' · ')
   result.innerHTML=`<strong>${answer.score}% · ${line}</strong><small>${answer.notes}</small><p>Target recipe · ${formula}</p>
   <div class="pair">${btn('repeat-coat','reset',mode==='daily'?'Practice':'Play again','secondary',true)}${btn('use-coat','drop','Use color','primary',true)}</div>`
   if(mode==='daily'||mode==='duel')result.innerHTML+=`<div class="pair"><button class="link" data-ranks="car">${icon('rank')}Leaderboard</button>${btn('race','duel','Challenge','link',true)}</div>`
   say(answer.score>=90?'That belongs in a showroom!':'Compare the base colors under the same light.',answer.score>=90)
   $('pit-status').textContent='Applied '+coat
}
function spin(n){room?.rotate(n,!still.matches)}
// 只拦截转动车身时的水平滑动。竖向滚动和双指缩放仍由浏览器处理。
let dragX=0,dragY=0
canvas.addEventListener('touchstart',e=>{
 const point=e.touches[0]
 dragX=point.clientX
 dragY=point.clientY
},{passive:true})
canvas.addEventListener('touchmove',e=>{
 if(!e.cancelable||e.touches.length!==1||!room?.carReady())return
 const point=e.touches[0]
 if(Math.abs(point.clientX-dragX)>Math.abs(point.clientY-dragY))e.preventDefault()
},{passive:false})
canvas.onpointerdown=e=>{
 if(contact!==null||!room?.carReady())return
 canvas.setPointerCapture(e.pointerId)
 contact=e.pointerId
 lastX=e.clientX
}
canvas.onpointermove=e=>{
 if(contact!==e.pointerId)return
 room?.rotate((e.clientX-lastX)*.012)
 lastX=e.clientX
}
canvas.onlostpointercapture=()=>{contact=null}
canvas.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();spin(e.key==='ArrowLeft'?-.42:.42)}
}
input.oninput=()=>{
 const candidate='#'+input.value.trim().replace(/^#/,'').toUpperCase()
 if(!validHex(candidate)){
  hex=null;input.setAttribute('aria-invalid','true')
  $('picker-error').hidden=false;sync();return
 }
 fill(candidate)
}
input.onkeydown=e=>{if(e.key==='Enter'&&hex)spray()}
picker.oninput=()=>fill(picker.value)
$('quick-colors').innerHTML=swatches.map(c=>`<button aria-label="Use ${c}" title="${c}" data-color="${c}"><i style="background:${c}"></i></button>`).join('')
$('drop-row').innerHTML=pigments.map((p,i)=>`<button data-ink="${i}" title="Add ${p.name}"><i style="background:${p.hex}"></i><b></b>${p.name}</button>`).join('')
function shareBooth(hash,title){
 const url=location.origin+'/paint-swirl-car/#'+hash
 show(title,`<p>${hash.startsWith('race')?'Your friend can race this score until midnight UTC. Challenge rounds stay off the daily board.':'Open the same model and color. Tap Spray color to apply it.'}</p><input aria-label="Share link" readonly value="${url}">${btn('copy-url','copy','Copy link','primary',true)}`)
 $('copy-url').onclick=async()=>{if(await copy(url))$('copy-url').querySelector('span').textContent='Copied'}
}
const garage=$('garage')
const wide=$('wide')
function wideLabel(){
 const expanded=document.fullscreenElement===garage||garage.classList.contains('expanded')
 wide.title=expanded?'Exit full screen':'Full screen'
 wide.setAttribute('aria-label',wide.title)
 wide.innerHTML=icon(expanded?'close':'expand')
}
function expandInPage(active){
 garage.classList.toggle('expanded',active)
 wideLabel()
 wide.focus({preventScroll:true})
}
async function toggleWide(){
 if(garage.classList.contains('expanded'))return expandInPage(false)
 if(document.fullscreenElement){await document.exitFullscreen();return}
 try{await garage.requestFullscreen()}catch{expandInPage(true)}
}
document.addEventListener('fullscreenchange',wideLabel)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&garage.classList.contains('expanded')&&!document.querySelector('dialog[open]'))expandInPage(false)
})
garage.onclick=async e=>{
 if(!(e.target instanceof Element))return
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 if(b.dataset.mode){
  history.replaceState(null,'','#'+b.dataset.mode)
  if(mode!==b.dataset.mode)loadMode(b.dataset.mode)
  return
 }
 if(b.dataset.model){model=b.dataset.model;room?.selectCar(model);save();sync();return}
 if(b.dataset.spin)return spin(+b.dataset.spin)
 if(b.dataset.color)return fill(b.dataset.color)
 if(b.dataset.ink!==undefined){
  if(drops.length>=30)return
  drops.push(+b.dataset.ink)
  say(drops.length===1?'Try a second pigment, or spray it now.':drops.length===30?'Cup full. Undo or spray!':'Compare your mix to the target before spraying.')
  if(room?.carReady()&&!still.matches)room.pourPigment(+b.dataset.ink)
  tone(390+drops.at(-1)*56,.07)
  updateScene();sync();return
 }
 switch(b.id){
  case 'wide':
   await toggleWide()
   break
  case 'take-back':case 'wipe':
   if(b.id==='wipe')drops=[];else drops.pop()
   say(drops.length?'Last drop removed. Adjust the mix or spray!':'Cup empty. Add a pigment to begin.')
   room?.finishPour();updateScene();sync();break
  case 'spray':spray();break
  case 'repeat-coat':loadMode(mode,true,opponent);break
  case 'use-coat':history.replaceState(null,'','#free');loadMode('free',true);break
  case 'race':shareBooth('race-'+day+'-'+grade(target.hex,coat).score,'Challenge a friend');break
  case 'share-coat':shareBooth('coat-'+coat.slice(1)+'-'+model,'Share this car');break
  case 'copy-coat':if(await copy(coat))tell('Paint code copied');break
 }
}
function newDay(){
 history.replaceState(null,'','#daily')
 route()
 say('New day! Check the new color before spraying.')
}
window.addEventListener('hashchange',route)
window.addEventListener('pagehide',()=>rememberMode())
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)rememberMode()
 else if((mode==='daily'||mode==='duel')&&day!==dateKey())newDay()
})
$('try-color').onclick=()=>{
 if(locked)return
 history.replaceState(null,'','#coat-FD833D')
 route()
 $('garage').scrollIntoView({block:'center'})
}
route()
const backMode=transfer?.mode??history.state?.paintingReturn
if(backMode==='mix'||backMode==='daily'){
 const back=document.querySelector('.booth-title a')
 back.setAttribute('href','/#'+backMode)
 back.innerHTML=icon('art')+' Back to art'
}
if(transfer){
 history.replaceState({...history.state,paintingReturn:transfer.mode},'')
 say('Getting your painting color ready…')
 const cancel=()=>{
   if(applying&&mode==='free')say('Choose a color, then tap Spray color.')
   applying=false
 }
 $('garage').addEventListener('input',cancel,{once:true})
 $('garage').addEventListener('click',cancel,{once:true})
 window.addEventListener('hashchange',cancel,{once:true})
}
async function load(){
 try{
  const {createStudio}=await import(scenePath)
  room=createStudio(canvas,(msg,failed)=>{
   $('model-state').textContent=msg||'Drag to rotate'
   $('flat').hidden=!msg||!failed&&!msg.includes('paused')
   if(msg&&failed)$('model-state').textContent='3D unavailable · Base color preview'
  })
  room.setCarTarget(coat)
  updateScene()
  await room.selectCar(model)
 }catch{
  $('flat').hidden=false
  $('model-state').textContent='3D unavailable · Base color preview'
 }
 if(applying&&mode==='free'&&hex===transfer.color&&location.hash==='#coat-'+hex.slice(1))spray()
}
load()
