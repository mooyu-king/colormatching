import {collect, saved} from './collection.js?v=68ffa71d99'
import {paints,hex,blend} from './engine.js?v=68ffa71d99'
import {artwork,scenes,exportArt} from './postcard.js?v=68ffa71d99'
import {icon,btn} from './icons.js?v=68ffa71d99'

export function enableGallery(show,track){
 const launch=document.getElementById('view-saved')
 if(!launch)return
 const body=document.getElementById('dialog-body')
 const artEntry=(item,i)=>`<section class="portfolio">
  ${artwork(item.scene,item.colors,'saved'+i)}
  <strong>${scenes[item.scene].title}</strong>
  <div class="paint-row">${item.colors.map(c=>'<a title="Paint a car with '+c+'" aria-label="Paint a car with '+c+'" href="/paint-swirl-car/#coat-'+c.slice(1)+'" style="background:'+c+'">'+icon('car')+'</a>').join('')}</div>
  <div class="actions"><button class="secondary" data-export="${i}">${icon('save')} PNG</button>
   <button class="secondary" data-remove="${i}">Remove</button></div></section>`
 const colorEntry=(item,i)=>{
   const mix=hex(blend(item.drops))
   const formula=paints.map(([name],j)=>{const n=item.drops.filter(v=>v===j).length;return n?name+' × '+n:''}).filter(Boolean).join(' · ')
   return `<div class="pigment"><i style="background:${mix}"></i><span><b>${mix}</b><small>${formula}</small></span><a class="link" title="Paint a car" aria-label="Paint a car with ${mix}" href="/paint-swirl-car/#coat-${mix.slice(1)}">${icon('car')}</a><button class="tool" aria-label="Remove ${mix}" data-remove="${i}">${icon('close')}</button></div>`
 }
 let type,items
 function draw(kind){
   type=kind
   items=saved(type)
   const art=kind==='works'
   show('My studio',`<div class="actions">${btn('works','art','Art','secondary',true)}${btn('colors','drop','Colors','secondary',true)}</div>
    <p>${art?'This browser keeps your last 12 paintings.':'This browser keeps your last 48 colors and recipes.'}${items.length?'':art?' Finish Mix or Daily and choose Save art.':' Tap the heart after checking a mix.'}</p>
    <div class="saved-items">${items.map(art?artEntry:colorEntry).join('')}</div><div id="message" role="status"></div>`)
   for(const name of ['works','colors'])document.getElementById(name).setAttribute('aria-pressed',String(name===kind))
 }
 launch.onclick=()=>{draw(!saved('works').length&&saved('colors').length?'colors':'works');track('Studio Opened')}
 if(location.hash==='#view-saved'||location.hash==='#studio')launch.click()
 body.addEventListener('click',async e=>{
   if(!(e.target instanceof Element))return
   const b=e.target.closest('button')
   if(!b||!items)return
   if(b.id==='works'||b.id==='colors'){draw(b.id);document.getElementById(b.id).focus();return}
   const msg=document.getElementById('message')
   if(!msg)return
   if(b.dataset.export){
     try{await exportArt(items[+b.dataset.export])}catch{msg.textContent='Could not export this painting.'}
   }
   if(b.dataset.remove){
     if(b.dataset.sure!=='yes'){
      b.dataset.sure='yes'
      b.textContent='Delete?'
      b.setAttribute('aria-label','Confirm removal')
      return
     }
     if(!collect(type,items[+b.dataset.remove],true)){msg.textContent='Storage unavailable.';return}
     draw(type)
     document.getElementById(type).focus()
   }
 })
}
