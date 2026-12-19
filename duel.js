import {validHand,average} from './engine.js?v=68ffa71d99'
import {scenes} from './postcard.js?v=68ffa71d99'
export const permutation=a=>Array.isArray(a)&&a.length===5&&new Set(a).size===5&&a.every(n=>Number.isInteger(n)&&n>=0&&n<5)
export const partAt=(s,i)=>s.order?.[i]??i
export function inPictureOrder(s,values){
 const sorted=Array(5).fill(null)
 values.forEach((v,i)=>{sorted[partAt(s,i)]=v})
 return sorted
}
export function makeDuel(mode,s,topic){
 const game=mode==='mix'?['mix',s.level,s.scene,s.ids.join('-')]:mode==='daily'?['daily',s.day]:[mode,s.level,topic,s.seed]
 return ['duel',...game,inPictureOrder(s,s.scores).join('-')].join('~')
}
export function decodeDuel(key){
 if(typeof key!=='string'||key.length>130||!key.startsWith('duel~'))return
 const fields=key.split('~')
 const tail=fields.pop()
 if(!/^\d{1,3}(-\d{1,3}){4}$/.test(tail))return
 const scores=tail.split('-').map(Number)
 if(scores.some(n=>n>100))return
 const [,mode,tier,variant,draw]=fields
 const rival={key,scores,total:average(scores)}
 if(mode==='daily'&&fields.length===3&&/^\d{4}-\d\d-\d\d$/.test(tier))return {mode,day:tier,rival}
 if(fields.length!==5||!/^\d$/.test(variant)||!/[012]/.test(tier)||tier.length!==1)return
 const level=Number(tier)
 if(mode==='mix'&&scenes[+variant]&&/^\d{1,2}(-\d{1,2}){4}$/.test(draw)){
  const ids=draw.split('-').map(Number)
  if(validHand(ids,level))return {mode,level,scene:+variant,ids,rival}
 }
 if(['memory','match'].includes(mode)&&+variant<=2&&/^(0(\.\d{1,22})?|\d(\.\d{1,20})?e-\d{1,2})$/.test(draw))return {mode,level,topic:+variant,seed:draw,rival}
}
export function decodeArt(key){
 const m=/^art-([0-9])-([a-fA-F0-9]{30})$/.exec(key)
 if(m&&scenes[+m[1]])return {scene:+m[1],colors:m[2].toUpperCase().match(/.{6}/g).map(c=>'#'+c)}
}
export const artLink=item=>'art-'+item.scene+'-'+item.colors.map(c=>c.slice(1)).join('')
export function verdict(total,opponent){
 const gap=+(total-opponent).toFixed(1)
 return gap===0?'A tie!':gap>0?'You won by '+gap+' pts':'Friend ahead by '+(-gap)+' pts'
}
