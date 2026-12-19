import {partAt,inPictureOrder,verdict} from './duel.js?v=68ffa71d99'
import {btn,icon} from './icons.js?v=68ffa71d99'
import {hex,blend,average,levels} from './engine.js?v=68ffa71d99'
import {artwork,scenes} from './postcard.js?v=68ffa71d99'
import {pinned,dayHistory} from './collection.js?v=68ffa71d99'

export function painted(s){
 return {scene:s.scene,colors:inPictureOrder(s,s.list.map((_,i)=>s.strokes[i]?hex(blend(s.strokes[i])):null))}
}
export function preview(s,prefix='pair'){
 const yours=painted(s).colors
 const goals=s.list.map(t=>hex(t.target))
 return `<div class="diptych"><div>${artwork(s.scene,yours,prefix+'mine')}Your painting</div><div>${artwork(s.scene,goals,prefix+'goal')}Target</div></div>`
}
export function miniature(color){
 const wheel=x=>`<g transform="translate(${x} 60)"><circle r="15" fill="#221e35"/><circle r="10" fill="#d7deee"/><circle r="7" fill="#494761"/><path d="M-7 0H7M0-7V7" stroke="#fff" stroke-width="2"/></g>`
 return `<svg aria-hidden="true" viewBox="0 0 200 82">
 <ellipse cx="100" cy="70" rx="87" ry="7" fill="#30205c21"/>
 <path d="M8 54L15 32L46 29Q73 7 111 15L145 35Q185 37 192 57L190 65H11Z" stroke="#302949" stroke-width="3" fill="${color}" stroke-linejoin="round"/>
 <path d="M53 32Q69 16 88 18L87 32ZM95 18Q111 16 136 35L94 32Z" fill="#322d4e"/>
 <path d="M12 56L72 58L128 51L182 56L190 64H12Z" fill="#29135542"/>
 <path d="M57 40L144 39L73 46Z" fill="white" opacity=".64"/><path d="M173 44L185 50L187 55L170 50Z" fill="#fff8d4"/>
 <path d="M14 40H28L21 47H12Z" fill="#ff6279"/>${wheel(45)}${wheel(153)}</svg>`
}
export function carPair(s,id){
 const c=painted(s).colors[id],goal=hex(s.list[id].target)
 return `<div>${miniature(c)}Yours · ${c}</div><div>${miniature(goal)}Target · ${goal}</div>`
}
function booth(s,colors,active){
 const names=scenes[s.scene].parts
 return `<div class="bridge-car">
 <div id="car-pair" aria-live="polite">${carPair(s,active)}</div>
 <div class="coat-choice" role="group" aria-label="Choose your paint for the car">${colors.map((c,i)=>`<button data-coat-id="${i}" aria-label="Use ${names[i]} ${c}" title="${names[i]}" aria-pressed="${i===active}"><i style="background:${c}"></i></button>`).join('')}</div>
 ${btn('paint-car','car','Spray my '+names[active]+' color','primary',true)}</div>`
}
export function bookmark(kind,item){
 const art=kind==='works'
 const on=pinned(kind,item)
 const label=art?(on?'Saved':'Save art'):(on?'Unsave color':'Save color')
 return btn(art?'keep-art':'keep-mix','heart',label,art?'secondary':'tool',art).replace('<button','<button aria-pressed="'+on+'"')
}
function nickname(color){
 const [r,g,b]=color
 if(Math.max(r,g,b)-Math.min(r,g,b)<42)return r<90?'charcoal':r<175?'pebble gray':'vanilla mist'
 if(r>g&&r>b)return b>g?'raspberry':g>r*.72?'honey':'sunset red'
 if(g>b)return r>b?'lime':'mint'
 return r>g?'grape':'blueberry'
}
export function recap(s,mode,best){
 const total=average(s.scores)
 const daily=mode==='daily', mix=mode==='mix'
 const promote=!daily&&s.level<2&&total>=85
 const art=(mix||daily)&&painted(s).colors.every(Boolean)
 const low=s.scores.indexOf(Math.min(...s.scores))
 const improve=mix&&total<85&&art
 const weak=daily&&art&&s.scores[low]<100
 const primary=weak?btn('drill-now','mix','Practice '+scenes[s.scene].parts[low],'primary',true):promote?btn('up','level','Try '+levels[s.level+1],'primary',true)
   :improve?btn('improve','undo','Repaint '+(s.scene<2?s.list[low].name:scenes[s.scene].parts[partAt(s,low)]),'primary',true)
   :btn('again','reset',daily?'Practice again':'Play again','primary',true)
 const again=weak?btn('again','reset','Full set','secondary',true):!promote&&!improve?'':btn('again','reset','Play again','secondary',true)
 const share=btn('share','share','Challenge',again?'link':'secondary',true)
 const colors=art?painted(s).colors:null
 const chips=s.list.map((r,k)=>{
  const i=art&&s.order?s.order.indexOf(k):k
  const c=art?colors[partAt(s,i)]:hex(r.target)
  const label=`<i style="background:${c}"></i>${s.scores[i]}%${s.rival?'<small>vs '+s.rival.scores[partAt(s,i)]+'</small>':''}`
  return art&&mix?`<button data-repaint="${i}" title="Repaint ${scenes[s.scene].parts[partAt(s,i)]}" aria-label="Repaint ${scenes[s.scene].parts[partAt(s,i)]}, ${s.list[partAt(s,i)].name}, ${s.scores[i]} percent">${label}</button>`:'<div>'+label+'</div>'
 }).join('')
 let note=best===null?'Score available this session only':(daily?'First full run today':'Personal best · '+levels[s.level])+' · '+best+'%'
 if(daily&&best!==null){
   const {streak,prior}=dayHistory(s.day)
   note=`${s.practice?'Practice · ':''}First run ${best}% · ${streak}${streak===366?'+':''} day${streak===1?'':'s'} in a row${prior===null?'':' · Yesterday '+prior+'%'}`
 }
 const frame=art?`<div class="framed">
   <div class="canvas-title"><strong>${scenes[s.scene].title}</strong>${btn('jump-car','car','Car paint','secondary',true)}${btn('share-art','share','Share painting','secondary')}</div>
   <div id="landscape">${preview(s)}</div>
   <div class="actions art-tools">${btn('compare','expand','Zoom','secondary',true)}${bookmark('works',painted(s))}${btn('download','save','PNG','secondary',true)}</div>
   ${booth(s,colors,partAt(s,low))}
 </div>`:''
 const clean=s.independent.filter(Boolean).length
 if(!daily&&clean)note+=' · '+clean+'/5 perfect unaided'
 const award=total===100?'Palette master':total>=95?'Golden brush':total>=85?'Color wizard':total>=70?'Playful painter':'Wild artist'
 const surprise=art&&s.scores[low]<85?' · '+scenes[s.scene].parts[partAt(s,low)]+' in '+nickname(blend(s.strokes[low]))+'!':''
 const known=mix&&art&&s.attempts?.length===5&&s.attempts.every(Boolean)
 const caption=art&&mix?'Tap a color to repaint · Best scores count':weak?'Lowest match · '+s.scores[low]+'% · Practice keeps your score':daily?'New picture at midnight UTC':''
 const progress=known?`<div class="gain"><span>First ${average(s.attempts.map(a=>a.first))}%</span>${icon('arrow')}<b>Best ${total}%</b><span>${s.attempts.reduce((n,a)=>n+a.count,0)} tries</span></div>`:''
 return `${frame}<div class="tally"><div class="trophy" id="prize">${icon('star')}</div>
  <h2>${total}% average match</h2>${progress}
  <b class="award">${s.rival?verdict(total,s.rival.total)+' · Friend '+s.rival.total+'%':award+surprise}</b>
  <span>${note}</span>
  <div class="recap">${chips}</div>
  ${caption?'<small data-feedback><span>'+caption+'</span><span role="status"></span></small>':''}
  <div class="actions">${again||share}${primary}</div>
  ${art&&daily?'<div class="bonus">'+btn('end-week','art','My frames','secondary',true)+'<button data-ranks="daily" class="secondary">'+icon('rank')+'Leaderboard</button></div>':''}
  <div class="more">${btn('end-rush','level','60s sprint','link',true)}${again?share:''}${art?'':'<a class="link" href="/color-book/">'+icon('book')+' Color Book</a>'}
  ${art?'<a class="link" href="/color-book/#view-saved">'+icon('art')+' My studio</a>':''}</div></div>`
}
