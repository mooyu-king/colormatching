import {btn,icon} from './icons.js?v=78016d6ce5'
import {hex,blend,average,levels} from './engine.js?v=78016d6ce5'
import {artwork,scenes} from './postcard.js?v=78016d6ce5'
import {pinned,dayHistory} from './collection.js?v=78016d6ce5'

export function painted(s){
 return {scene:s.scene,colors:s.list.map((_,i)=>s.strokes[i]?hex(blend(s.strokes[i])):null)}
}
export function preview(s,goal=false){
 const colors=goal?s.list.map(t=>hex(t.target)):painted(s).colors
 return artwork(s.scene,colors,'large')
}
export function bookmark(kind,item){
 const art=kind==='works'
 const on=pinned(kind,item)
 const label=art?(on?'Saved':'Save art'):(on?'Unsave color':'Save color')
 return btn(art?'keep-art':'keep-mix','heart',label,art?'secondary':'tool',art).replace('<button','<button aria-pressed="'+on+'"')
}
export function recap(s,mode,best){
 const total=average(s.scores)
 const daily=mode==='daily', mix=mode==='mix'
 const promote=!daily&&s.level<2&&total>=85
 const art=(mix||daily)&&painted(s).colors.every(Boolean)
 const low=s.scores.indexOf(Math.min(...s.scores))
 const improve=mix&&total<85&&art
 const primary=promote?btn('up','level','Try '+levels[s.level+1],'primary',true)
   :improve?btn('improve','undo','Repaint '+s.list[low].name,'primary',true)
   :btn('again','reset',daily?'Practice again':'Play again','primary',true)
 const again=!promote&&!improve?'':btn('again','reset','Play again','secondary',true)
 const share=btn('share','share','Share score',again?'link':'secondary',true)
 const colors=art?painted(s).colors:null
 const chips=s.list.map((r,i)=>{
  const c=art?colors[i]:hex(r.target)
  const label=`<i style="background:${c}"></i>${s.scores[i]}%`
  return art&&mix?`<button data-repaint="${i}" title="Repaint ${scenes[s.scene].parts[i]}" aria-label="Repaint ${r.name}, ${s.scores[i]} percent">${label}</button>`:'<div>'+label+'</div>'
 }).join('')
 let note=best===null?'Score available this session only':(daily?'First full run today':'Personal best · '+levels[s.level])+' · '+best+'%'
 if(daily&&best!==null){
   const {streak,prior}=dayHistory(s.day)
   note=`${s.practice?'Practice · ':''}First run ${best}% · ${streak}${streak===366?'+':''} day${streak===1?'':'s'} in a row${prior===null?'':' · Yesterday '+prior+'%'}`
 }
 const frame=art?`<div class="framed">
   <div class="canvas-title"><strong>${scenes[s.scene].title}</strong><span id="canvas-mode">Your painting</span></div>
   <div id="landscape">${preview(s)}</div>
   <div class="actions art-tools">${btn('compare','compare','Target','secondary',true).replace('<button','<button aria-pressed="false"')}${bookmark('works',painted(s))}${btn('download','save','PNG','secondary',true)}</div>
 </div>`:''
 if(!daily)note+=' · '+s.independent.filter(Boolean).length+'/5 perfect unaided'
 const caption=art&&mix?'Tap a color to repaint · Best scores count':daily?'New colors at midnight UTC':''
 return `${frame}<div class="tally"><div class="trophy" id="prize">${icon('star')}</div>
  <h2>${total}% average match</h2>
  <span>${note}</span>
  <div class="recap">${chips}</div>
  ${caption?'<small data-feedback><span>'+caption+'</span><span role="status"></span></small>':''}
  <div class="actions">${again||share}${primary}</div>
  <div class="more">${again?share:''}${art?'':'<a class="link" href="/color-book/">'+icon('book')+' Color Book</a>'}
  ${art?'<a class="link" href="/color-book/#view-saved">'+icon('art')+' My studio</a>':''}</div></div>`
}
