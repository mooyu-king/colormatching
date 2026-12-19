import {icon} from './icons.js?v=68ffa71d99'
import {blend,gap,hex,paints,recipes,rgb,score,pick} from './engine.js?v=68ffa71d99'

// Share the game's exact color space, including its unrounded distance for tie breaking.
export function nearby(input){
 let value=input.trim().replace(/^#/,'')
 if(/^[0-9a-f]{3}$/i.test(value))value=[...value].map(x=>x+x).join('')
 if(!/^[0-9a-f]{6}$/i.test(value))return null
 const from=rgb('#'+value)
 const options=recipes.map(recipe=>{
  const target=blend(recipe.drops)
  return {...recipe,color:hex(target),distance:gap(from,target),percent:score(from,target)}
 })
 return {color:hex(from),options:options.sort((a,b)=>a.distance-b.distance||a.id-b.id).slice(0,3)}
}
export function recipeCards(match){
 return match.options.map(({id,color,percent,name,drops})=>
   `<a href="#shade-${id}"><i style="background:${color}"></i><strong>${name} · ${percent}%</strong><span>${color}</span><small>${formulaText(drops)}</small><b>Mix this shade ${icon('arrow')}</b></a>`).join('')
}
function formulaText(drops){
 return paints.map(([name],i)=>{
  const n=drops.filter(d=>d===i).length
  return n?name+' × '+n:''
 }).filter(Boolean).join(' · ')
}

export function review(day,strokes){
 if(!Array.isArray(strokes)||strokes.length!==5)return null
 const goals=pick('daily',0,day,-1,null)
 const rounds=[],colors=[]
 for(let i=0;i<5;i++){
  const row=strokes[i]
  if(!Array.isArray(row)||!row.length||row.length>12||!row.every(d=>Number.isInteger(d)&&d>=0&&d<paints.length))return null
  const color=blend(row)
  rounds.push(score(color,goals[i].target))
  colors.push(hex(color))
 }
 return {rounds,colors,weakest:rounds.indexOf(Math.min(...rounds))}
}

// Time advances even when a tab is hidden. A missed try never consumes a target.
export function sprint(now,random=Math.random){
 let deadline=now+60000,bag=[],last=-1
 const state={hits:0,chain:0,skips:0,bonus:0,seconds:60,recipe:recipes[0],drops:[],note:''}
 function next(){
  const tier=Math.min(2,Math.floor(state.hits/4))
  if(!bag.length||bag[0].tier!==tier)bag=recipes.filter(r=>r.tier===tier&&r.id!==last)
  state.recipe=bag.splice(Math.floor(random()*bag.length),1)[0]
  last=state.recipe.id
  state.drops=[state.recipe.drops[0]]
 }
 next()
 function tick(time){
  state.seconds=Math.max(0,Math.ceil((deadline-time)/1000))
  return state.seconds>0
 }
 function move(time,action,paint=-1){
  if(!tick(time))return
  const drops=state.drops
  if(action==='skip'){
   deadline-=3000
   state.skips++
   state.chain=0
   state.note='Skipped · −3s'
   if(tick(time))next()
  }else if(action==='check'&&drops.length>1){
   const value=score(blend(drops),blend(state.recipe.drops))
   if(value<85){
    state.chain=0
    state.note=value+'% · Keep mixing or undo a drop.'
    return
   }
   state.chain++
   state.hits++
   const gift=state.chain%3===0&&state.bonus<10
   if(gift){deadline+=2000;state.bonus+=2;tick(time)}
   state.note=value+'% · '+state.recipe.name+' matched!'+(gift?' +2s':'')
   next()
  }else if(action==='undo'&&drops.length>1){drops.pop();state.note=''}
  else if(action==='reset'){drops.splice(1);state.note=''}
  else if(action==='paint'&&Number.isInteger(paint)&&paints[paint]&&drops.length<12){drops.push(paint);state.note=''}
 }
 return {state,tick,move}
}
