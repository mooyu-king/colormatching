import {scenes} from './postcard.js?v=68ffa71d99'
import {readRecord, validHand} from './engine.js?v=68ffa71d99'

export function load(key,fallback=null){
 try{return JSON.parse(localStorage.getItem('pip-'+key)??'null')??fallback}catch{return fallback}
}
function write(key,value){
 try{localStorage.setItem('pip-'+key,JSON.stringify(value));return true}catch{return false}
}
export function previous(level){
 const list=load('recent-'+level)
 return validHand(list,level)?list:[]
}
export function remember(level,list){
 write('recent-'+level,list.map(t=>t.id))
}
export const validDrops=a=>Array.isArray(a)&&a.length>0&&a.length<=12&&a.every(i=>Number.isInteger(i)&&i>=0&&i<6)
const color=c=>typeof c==='string'&&/^#[0-9A-F]{6}$/.test(c)
export const validArt=a=>a&&Number.isInteger(a.scene)&&!!scenes[a.scene]&&Array.isArray(a.colors)&&a.colors.length===5&&a.colors.every(color)
const validMix=a=>a&&validDrops(a.drops)
export function saved(kind){
 const items=load(kind,[])
 return Array.isArray(items)?items.filter(kind==='works'?validArt:validMix):[]
}
export function pinned(kind,item){
 return saved(kind).some(old=>JSON.stringify(old)===JSON.stringify(item))
}
// Recents are separate from the player's permanent, hearted collection.
export function paintShelf(){
 const seen=new Set()
 const recent=load('recent-mixes',[])
 return [...saved('colors').map(c=>({drops:c.drops,favorite:true})),
   ...(Array.isArray(recent)?recent.slice(0,12):[]).filter(validDrops).map(drops=>({drops,favorite:false}))]
   .filter(({drops})=>{
     const key=drops.slice().sort().join('')
     if(seen.has(key))return false
     seen.add(key)
     return true
   })
}
export function rememberMix(drops){
 if(!validDrops(drops))return
 const key=drops.slice().sort().join('')
 const old=load('recent-mixes',[])
 const rest=Array.isArray(old)?old.filter(d=>validDrops(d)&&d.slice().sort().join('')!==key):[]
 return write('recent-mixes',[drops,...rest].slice(0,12))
}
export function collect(kind,item,remove=false){
 const list=saved(kind).filter(old=>JSON.stringify(old)!==JSON.stringify(item))
 if(!remove)list.unshift(item)
 return write(kind,list.slice(0,kind==='works'?12:48))
}
export function lastDay(day){
 return new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10)
}
export function dayHistory(day){
 const yesterday=lastDay(day)
 const prior=readRecord('day-'+yesterday)
 let n=0,key=readRecord('day-'+day)!==null?day:yesterday
 while(n<366&&readRecord('day-'+key)!==null){n++;key=lastDay(key)}
 return {streak:n,prior}
}
// Events carry only names. A replay starts on an actual check in a fresh game.
export function measurePlay(event,day,track,now=Date.now()){
 if(event==='check'){
   const first=load('first-check')
   if(!first){if(write('first-check',day))track('First Color Played')}
   else if(first===lastDay(day)&&load('returned')!==day&&write('returned',day))track('Next Day Played')
 }
 try{
   const key='pip-replay'
   const data=JSON.parse(sessionStorage.getItem(key)||'{}')
   if(event==='finish'&&!data.at){
     sessionStorage.setItem(key,JSON.stringify({at:now}))
     track('First Set Finished')
   }else if(event==='check'&&data.at&&!data.replayed&&now>=data.at&&now-data.at<=600000){
     sessionStorage.setItem(key,JSON.stringify({...data,replayed:true}))
     track('Second Set Played')
   }
 }catch{/* Blocked storage does not block play. */}
}
