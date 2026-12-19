import {blend,hex,mixStep,paints,pick,score} from './engine.js?v=68ffa71d99'
import {icon} from './icons.js?v=68ffa71d99'
import {dollop} from './art.js?v=68ffa71d99'
import {portrait} from './characters.js?v=68ffa71d99'

// A self-contained practice tray. This deliberately has no path to a score store.
export function drill(root,model,index,back,options={original:null,back:null,check:null}){
 const target=pick('daily',0,model.day,-1,null)[index]
 const label=model.parts[index]
 const original=model.you.rounds[index]
 const drops=options.original?[...options.original]:[target.drops[0]]
 const goal=hex(target.target)
 const group=root.querySelector('[data-slot="body"]')
 group.innerHTML=`<section class="lb-panel lb-drill">
 <div class="lb-row"><h3>Practice · ${label}</h3><button data-step="done">${icon('undo')}${options.back||'Back to ranks'}</button></div>
 <p>${target.name} · ${options.original?'Your result':'First score'} ${original}% stays unchanged.</p>
 <div class="lb-swatches"><div><i style="background:${goal}"></i>Target</div>${portrait(model.scene,index,'var(--mix)')}<div><i style="background:var(--mix)"></i>Your mix</div></div>
 <div class="lb-row"><b data-drops></b><button data-step="undo" aria-label="Undo last drop">${icon('undo')}</button><button data-step="reset" aria-label="Clear mix">${icon('reset')}</button></div>
 <div class="lb-paints">${paints.map(([name,c],i)=>`<button data-add="${i}">${dollop('practice'+i,c)}<b></b>${name}</button>`).join('')}</div>
 <div class="lb-tip" role="status"></div>
 <div class="lb-actions"><button data-step="hint">${icon('hint')}Pip’s hint</button><button class="lb-action" data-step="score">${icon('check')}Check mix</button></div></section>`
 const panel=group.querySelector('.lb-drill')
 const status=panel.querySelector('[role=status]')
 function update(){
  panel.style.setProperty('--mix',drops.length?hex(blend(drops)):'#fffaf5')
  panel.querySelector('[data-drops]').textContent=drops.length+' / 12 drops'
  for(const el of panel.querySelectorAll('[data-add]')){
   const i=+el.dataset.add,n=drops.filter(d=>d===i).length
   el.disabled=drops.length>=12
   el.querySelector('b').textContent=n||''
   el.setAttribute('aria-label',paints[i][0]+', '+n+(n===1?' drop':' drops'))
  }
  for(const key of ['reset','undo','score'])panel.querySelector('[data-step="'+key+'"]').disabled=!drops.length
  status.textContent=drops.length===12?'Full palette. Undo a drop or check your mix.':'Match the first swatch. Try as many mixes as you like.'
 }
 panel.onclick=e=>{
  const button=e.target.closest('button')
  if(!button||button.disabled)return
  if(button.dataset.add!==undefined&&drops.length<12)drops.push(+button.dataset.add)
  switch(button.dataset.step){
   case 'done':back();return
   case 'undo':drops.pop();break
   case 'reset':drops.length=0;break
   case 'hint':status.textContent=mixStep(drops,target.drops).msg;return
   case 'score':{
    const n=score(blend(drops),target.target)
    options.check?.(n)
    status.textContent=`${n}% in practice. ${n===100?'Perfect match! ':''}${n>original?'Up '+(n-original)+(n-original===1?' point':' points')+' from your starting score.':n===original?'You matched your starting score.':'Try again. Your original score is safe.'}`
    return
   }
  }
  update()
 }
 update()
 panel.querySelector('[data-step=done]').focus({preventScroll:true})
 panel.scrollIntoView({block:'nearest'})
}
