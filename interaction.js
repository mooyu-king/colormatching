// 只防止一次连点落到原位置刚出现的新操作。颜料、撤销和滑杆微调可连续使用。
const changesStep=new Set(['submit','next','retry','begin','hide','again','up','improve'])
export const advancesGame=button=>changesStep.has(button.id)||button.hasAttribute('data-repaint')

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
