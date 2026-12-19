// 只防止一次连点落到原位置刚出现的新操作。颜料、撤销和滑杆微调可连续使用。
const changesStep=new Set(['submit','next','retry','begin','hide','again','up','improve'])
export const advancesGame=button=>changesStep.has(button.id)||button.hasAttribute('data-repaint')

// 未完成的配方跟随画面部位，不随答题顺序移动。空调色盘也是有效的草稿。
export function pickRegion(s,id){
 const i=s.order.indexOf(id)
 if(i<0||s.touchup||s.strokes[i]||i<s.index||s.retried&&s.phase!=='result')return false
 if(s.phase==='result')s.index++
 else if(s.phase==='playing'&&i!==s.index){
  s.drafts??=[]
  s.drafts[s.order[s.index]]={drops:s.drops.slice(),used:s.used,edited:s.edited,...(s.history?.length?{history:s.history}:{})}
 }else return false
 const old=s.order[s.index]
 s.order[s.index]=id
 s.order[i]=old
 return true
}
export function takeDraft(s){
 const id=s.order[s.index]
 const draft=s.drafts?.[id]
 if(!draft)return
 s.drafts[id]=null
 return draft
}

// Each tap, clear or whole recipe is a single reversible operation.
export function replaceMix(s,drops){
 s.history=[...(s.history??[]).slice(-23),s.drops]
 s.drops=drops.slice()
 s.hint=''
 s.edited=true
}
export function undoMix(s){
 s.drops=s.history?.length?s.history.pop():s.drops.slice(0,-1)
 s.hint=''
}
export function keepAttempt(s){
 s.attempts??=[]
 const i=s.index,old=s.attempts[i]
 // Older tabs have only a best score. Never invent their first try.
 if(old||s.scores[i]===undefined){
  s.attempts[i]={first:old?.first??s.value,last:s.value,count:(old?.count??0)+1}
 }
 if(s.value>=(s.scores[i]??0))s.strokes[i]=s.drops.slice()
}

export function stepGuard(){
 let last
 return (button,event)=>{
   if(!advancesGame(button)||!event.detail){
     last=undefined
     return false
   }
   const {timeStamp:time,clientX:x,clientY:y}=event
   if(last&&last.id!==button.id&&time>=last.time&&time-last.time<320&&Math.hypot(last.x-x,last.y-y)<34)return true
   last={time,x,y,id:button.id}
   return false
 }
}
