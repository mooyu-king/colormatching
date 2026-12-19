// 同一标签页内分开保存练习、当日、好友和自由模式。计分仍使用原始滴数。
const key='pip-booth-session-v1'
export const validHex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)
const transferKey='pip-paint-transfer'
export function sendCoat(mode,color){
 try{sessionStorage.setItem(transferKey,JSON.stringify({mode,color,time:Date.now()}))}catch{/* A normal color link still works. */}
}
// External color links never apply paint automatically. Only the explicit, same-tab
// action from a finished picture can start a spray, and only once.
export function takeCoat(hash){
 try{
  const item=JSON.parse(sessionStorage.getItem(transferKey))
  sessionStorage.removeItem(transferKey)
  if(!item||!['mix','daily'].includes(item.mode)||!validHex(item.color)||!Number.isFinite(item.time))return
  const age=Date.now()-item.time
  if(age>=0&&age<60000&&hash==='#coat-'+item.color.slice(1))return item
 }catch{/* Private browsing may restrict storage. */}
}
function practiceRecipe(values){
 if(!Array.isArray(values)||values.length!==6||!values.every(n=>Number.isInteger(n)&&n>=0&&n<=5))return
 const size=values.filter(Boolean).length
 if(size<2||size>4)return
 return {recipe:values,level:['Easy','Medium','Hard'][size-2]}
}
export function openBooth(){
 let raw
 try{raw=JSON.parse(sessionStorage.getItem(key))}catch{}
 const seen=new Set(Array.isArray(raw?.seen)?raw.seen.filter(validHex).slice(-128):[])
 const slots=new Map()
 for(const mode of ['free','mix','duel','daily']){
  const slot=raw?.[mode]
  if(!Array.isArray(slot?.drops)||slot.drops.length>30||!slot.drops.every(n=>Number.isInteger(n)&&n>=0&&n<6))continue
  if(mode==='mix'&&!practiceRecipe(slot.recipe))continue
  if(mode==='free'&&!validHex(slot.hex))continue
  slots.set(mode,slot)
 }
 function store(mode,slot){
  if(slot)slots.set(mode,slot)
  else slots.delete(mode)
  try{sessionStorage.setItem(key,JSON.stringify({...Object.fromEntries(slots),seen:[...seen].slice(-128)}))}catch{}
 }
 function read(mode,day,rival){
  const slot=slots.get(mode)
  if(!slot)return
  if(mode==='duel'&&slot.rival!==rival)return
  if((mode==='daily'||mode==='duel')&&slot.day!==day)return
  return {drops:slot.drops.slice(),hex:validHex(slot.hex)?slot.hex:null,
    target:mode==='mix'?practiceRecipe(slot.recipe):null,first:slot.first===true,
    finished:mode!=='free'&&slot.finished===true&&slot.drops.length>0}
 }
 return {seen,store,read}
}
