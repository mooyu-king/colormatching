import {permutation,decodeDuel} from './duel.js?v=68ffa71d99'
import {scenes} from './postcard.js?v=68ffa71d99'
import {validDrops} from './collection.js?v=68ffa71d99'
import {pick,recipes,levels,themes,modes,memorySet,dateKey,initial,validHand,handTargets} from './engine.js?v=68ffa71d99'

// 只保存本标签页当前一局。重新生成目标、名称和图形，不从存档读取 HTML。
const key='pip-round-v2'
const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const paint=name=>name==='mix'||name==='daily'
function historyOf(row){
 const h=Array.isArray(row.history)?row.history.slice(-24).filter(d=>validDrops(d)||Array.isArray(d)&&!d.length):[]
 return h.length?{history:h}:{}
}
export function listFor(name,state,topic){
 const {level,seed,fixed}=state
 if(name==='mix'&&validHand(state.ids,level))return handTargets(state.ids)
 const list=pick(name,level,seed,fixed,null)
 return name==='memory'?memorySet(list,topic):list
}
export function saveTab(active,topic,games){
 try{
   const rows=[]
   for(const [name,s] of games){
    const {day,level,seed,fixed,index,phase,scores,drops,values,retried,prior,value,saved,edited,completed}=s
    rows.push({name,day,level,seed,fixed,index,phase,scores,drops,values,retried,prior,value,saved,edited,completed,
      order:s.order,drafts:s.drafts,attempts:s.attempts,history:s.history,rivalKey:s.rival?.key,ids:s.ids,strokes:s.strokes,scene:s.scene,independent:s.independent,used:s.used,practice:s.practice,checked:s.checked,touchup:s.touchup,challenge:s.challenge})
   }
   sessionStorage.setItem(key,JSON.stringify({active,topic,rows}))
 }catch{/* 存储不可用不影响本次游玩 */}
}
export function restoreTab(games){
 try{
  const data=JSON.parse(sessionStorage.getItem(key)||'null')
  if(!data||!int(data.topic,themes.length-1)||!Array.isArray(data.rows))return
  const today=dateKey()
  for(const row of data.rows.slice(0,modes.length)){
   if(!row)continue
   const {name,day,level,seed,fixed,index,phase,scores,drops,values,prior,value}=row
   if(!modes.includes(name)||!int(level,levels.length-1)||!int(index,4)||typeof seed!=='string'||seed.length>40)continue
   if(day!==today||name==='daily'&&(seed!==day||level!==0))continue
   if(fixed!==-1&&(name!=='mix'||!int(fixed,recipes.length-1)||recipes[fixed].tier!==level))continue
   if(!['ready','study','playing','result','end'].includes(phase)||name!=='memory'&&['ready','study'].includes(phase))continue
   if(!Array.isArray(drops)||drops.length>12||drops.some(i=>!int(i,5)))continue
   if(!Array.isArray(scores)||scores.length<index||scores.length>(name==='mix'&&row.touchup?5:index+1)||scores.some(n=>!int(n,100)))continue
   if(row.touchup&&(name!=='mix'||scores.length!==5||!['playing','result'].includes(phase)))continue
   if(phase==='end'&&scores.length!==5||phase==='result'&&(!int(value,100)||scores.length!==(row.touchup?5:index+1)))continue
   if(prior!==null&&!int(prior,100))continue
   if(row.ids!==undefined&&(name!=='mix'||!validHand(row.ids,level)||fixed>=0&&fixed!==row.ids[0]))continue
   const order=name==='mix'&&permutation(row.order)?row.order:[0,1,2,3,4]
   const drafts=name==='mix'?order.map((_,id)=>{
    const d=row.drafts?.[id]
    if(order.indexOf(id)<=index||!Array.isArray(d?.drops)||d.drops.length&&!validDrops(d.drops))return null
    return {drops:d.drops,used:d.used===true,edited:d.edited===true,...historyOf(d)}
   }):undefined
   const duel=decodeDuel(row.rivalKey)
   const rival=duel?.mode===name?duel.rival:null
   const list=listFor(name,row,data.topic)
   const strokes=list.map((_,i)=>validDrops(row.strokes?.[i])?row.strokes[i]:null)
   if(row.touchup&&strokes.some(v=>!v))continue
   const independent=list.map((_,i)=>row.independent?.[i]===true)
   const attempts=scores.map((best,i)=>{
    const a=row.attempts?.[i]
    return a&&int(a.count,100000)&&a.count>0&&int(a.first,best)&&int(a.last,best)?{first:a.first,last:a.last,count:a.count}:null
   })
   const sliders=paint(name)?[]:initial(list[index],level)
   if(sliders.length){
    if(!Array.isArray(values)||values.length!==3||values.some((n,i)=>!int(n,i?100:359)))continue
    for(let i=0;i<=level;i++)sliders[i]=values[i]
   }
   games.set(name,{day,level,seed,fixed,list,index,scores,drops,drafts,attempts,...historyOf(row),values:sliders,phase:phase==='study'?'ready':phase,
    order,rival,ids:row.ids,strokes,independent,touchup:!!row.touchup,challenge:!!row.challenge,used:!!row.used,scene:Number.isInteger(row.scene)&&scenes[row.scene]?row.scene:0,practice:!!row.practice,checked:!!row.checked||scores.length>0,
    retried:!!row.retried,prior,value,saved:!!row.saved,edited:!!row.edited,completed:!!row.completed,hint:''})
  }
  return {active:games.has(data.active)?data.active:'mix',topic:data.topic}
 }catch{return}
}
