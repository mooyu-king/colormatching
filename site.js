import {mountLeague} from './league.js?v=68ffa71d99'
import {enableGallery} from './gallery.js?v=68ffa71d99'
import {btn,icon} from './icons.js?v=68ffa71d99'
import {recipes,blend,hex,readRecord} from './engine.js?v=68ffa71d99'
const $=id=>document.getElementById(id)
const dlg=/** @type {HTMLDialogElement} */ ($('dialog'))
const root='https://colormatching.games/'
let sound=readRecord('silent')!==1, audio, promptEvent,toastId
let installed=matchMedia('(display-mode: standalone)').matches||Reflect.get(navigator,'standalone')
export function track(name){
 if(location.hostname==='colormatching.games')Reflect.get(window,'plausible')?.(name)
}
export function show(title,html){
 $('dialog-title').textContent=title
 $('dialog-body').innerHTML=html
 if(!dlg.open){
  dlg.dispatchEvent(new Event('opening'))
  dlg.showModal()
 }
}
let dismissNotice
export function tell(msg){
 clearTimeout(toastId)
 dismissNotice?.()
 // 保留说明行的占位，让反馈不遮住按钮，也不挤走下一步操作。
 const line=document.querySelector('#studio [data-feedback]')
 const notice=line?.querySelector('[role=status]')||$('notice')
 notice.textContent=msg
 dismissNotice=()=>{notice.textContent='';dismissNotice=undefined}
 toastId=setTimeout(dismissNotice,3000)
}
function volume(){
 const title=sound?'Mute sound':'Enable sound'
 $('sound').title=title
 $('sound').setAttribute('aria-label',title)
 $('sound').innerHTML=icon(sound?'sound':'quiet')
}
export function tone(freq,duration){
 if(!sound)return
 try{
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
  const oscillator=audio.createOscillator(),gain=audio.createGain()
  const now=audio.currentTime
  oscillator.frequency.value=freq
  oscillator.frequency.exponentialRampToValueAtTime(freq*1.2,now+duration)
  gain.gain.setValueAtTime(.065,now)
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start();oscillator.stop(now+duration)
 }catch{}
}
$('close').onclick=()=>dlg.close()
dlg.onclick=e=>{
 if(e.target!==dlg)return
 const {left,top,right,bottom}=dlg.getBoundingClientRect()
 if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)dlg.close()
}
$('sound').onclick=()=>{
 sound=!sound
 volume()
 try{localStorage.setItem('pip-v1-silent',sound?'0':'1')}catch{}
 tone(560,.13)
}
volume()
export async function copy(t){
 try{await navigator.clipboard.writeText(t);return true}
 catch{
  show('Copy manually','<p>Use your device’s copy command on the selected text.</p><textarea id="manual" readonly aria-label="Text to copy"></textarea>')
  const manual=/** @type {HTMLTextAreaElement} */ ($('manual'))
  manual.value=t;manual.select()
  return false
 }
}
export async function share(text,key,art=false){
 const url=location.origin+'/#'+key
 show(art?'Share painting':'Challenge a friend',`<p class="challenge-text"></p><input id="duel-url" aria-label="Challenge link" readonly><div class="pair">${btn('copy-challenge','copy','Copy link','primary',true)}${typeof navigator.share==='function'?btn('send-challenge','share','Share','secondary',true):''}</div><p>${art?'The link includes your picture and its five colors. Anyone with the link can open or save it.':'Open this link to play the same five colors. Results compare by target, even if you paint in a different order.'}</p>`)
 dlg.querySelector('.challenge-text').textContent=text
 const field=/** @type {HTMLInputElement} */ ($('duel-url'))
 field.value=url
 field.onclick=()=>field.select()
 $('copy-challenge').onclick=async()=>{if(await copy(url))$('copy-challenge').querySelector('span').textContent='Copied'}
 if($('send-challenge'))$('send-challenge').onclick=async()=>{
  try{await navigator.share({title:'Color Matching Game',text,url})}catch(e){if(e.name!=='AbortError')field.select()}
 }
}
function help(){
 track('PWA Install Help')
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const instructions=installed?'This app is already running in standalone mode. Open it again from your device.':apple?'In Safari, tap Share, choose Add to Home Screen and confirm with Add.':'Open the browser menu and choose Install app or Add to Home Screen if available. On a computer, use Ctrl+D or ⌘D to bookmark this page.'
 show('Install App',`<div class="install-art">${icon(apple?'share':'install')}</div><p>${instructions}</p><p>Your Color Book belongs to this browser. A separate app or browser may start with an empty book.</p><div class="actions">${promptEvent&&!installed?btn('native','install','Install','primary',true):''}${btn('copy','copy','Copy site link','secondary',true)}</div>`)
 if($('native'))$('native').onclick=requestInstall
 $('copy').onclick=async()=>{
  if(await copy(root)){
    $('copy').innerHTML=icon('check')+'Copied'
    track('PWA Link Copied')
  }
 }
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;track('PWA Install Available')})
window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;track('PWA Installed');tell('App installed')})
$('install').onclick=()=>{track('PWA Install Click');help()}
async function requestInstall(){
 if(!installed&&promptEvent){
  const event=promptEvent
  promptEvent=null
  try{await event.prompt();const choice=await event.userChoice;track('PWA Install Result');if(choice.outcome==='accepted'){dlg.close();return}}catch{}
 }
 help()
}
if(installed){
 track('PWA Page View')
 try{if(!sessionStorage.getItem('pip-session')){sessionStorage.setItem('pip-session','1');track('PWA Session')}}catch{}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>track('PWA Service Worker Error'))
mountLeague(show,copy,track)
dlg.addEventListener('click',event=>{
 if(event.target instanceof Element&&event.target.closest('a[href]'))dlg.close()
})
const menu=$('play-more')
document.addEventListener('click',e=>{
 if(e.target instanceof Element&&!e.target.closest('#play-more summary'))menu?.removeAttribute('open')
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu?.hasAttribute('open')){menu.removeAttribute('open');menu.querySelector('summary').focus()}
})
const ticker=$('ticker')
if(ticker)$('pause-news').setAttribute('aria-pressed','false')
if(ticker)$('pause-news').onclick=()=>{
 const paused=ticker.classList.toggle('paused')
 const action=paused?'Play updates':'Pause updates'
 $('pause-news').setAttribute('aria-pressed',String(paused))
 $('pause-news').setAttribute('aria-label',action)
 $('pause-news').title=action
 $('pause-news').innerHTML=icon(paused?'play':'pause')
}
if($('library')){
 enableGallery(show,track)
 const base=/** @type {HTMLSelectElement} */($('base-paint'))
 const refresh=()=>{
  const only=$('filter').getAttribute('aria-pressed')==='true'
  let count=0,visible=0
  for(const r of recipes){
   const n=readRecord('shade-'+r.id)
   const earned=n!==null&&n>=90
   if(earned)count++
   const a=$('card'+r.id)
   a.classList.toggle('earned',earned)
   a.hidden=(only&&!earned)||(base.value!==''&&!r.drops.includes(Number(base.value)))
   if(!a.hidden)visible++
   a.querySelector('span').textContent=earned?n+'% · '+hex(blend(r.drops)):'Practice'
  }
  $('earned').textContent=count+' / '+recipes.length+' collected'
  for(const section of $('library').querySelectorAll('section')){
   section.hidden=!section.querySelector('a:not([hidden])')
  }
  $('recipe-count').textContent=visible+(visible===1?' shade':' shades')
  $('empty').textContent=count?'No collected shades use this paint. Choose Any paint or turn off Collected only.':'No collected colors yet. Turn off Collected only to practice a shade.'
  $('empty').hidden=visible>0
 }
 base.onchange=()=>{refresh();track('Recipe Filter Used')}
 $('recipes').onclick=()=>{
   const visible=$('library').classList.toggle('with-recipes')
   $('recipes').setAttribute('aria-pressed',String(visible))
 }
 $('filter').onclick=()=>{
   $('filter').setAttribute('aria-pressed',String($('filter').getAttribute('aria-pressed')!=='true'))
   refresh()
 }
 window.addEventListener('pageshow',refresh)
 refresh()
}
