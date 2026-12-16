// 配方按份数记，画面与评分都从同一配方推导。下标是稳定的存档键。
export const paints = [
  ['Rose','#fa3761'],['Yellow','#ffcf19'],['Blue','#286eff'],
  ['Mint','#15c894'],['White','#ffffff'],['Ink','#25203c']
]
export const levels = ['Easy','Classic','Expert']
export const modes = ['mix','match','memory','daily']
const deck = [
  ['Tangerine','01'], ['Iris','02'], ['Sea glass','34'], ['Lemonade','14'], ['Candy','04'],
  ['Lagoon','23'], ['Denim','25'], ['Plum','05'], ['Meadow','13'], ['Sky','24'],
  ['Peach','014'], ['Hydrangea','0224'], ['Grape','0025'], ['Jade','2334'], ['Moss','1135'],
  ['Marigold','0111'], ['Flamingo','00014'], ['Lime','11134'], ['Cornflower','22245'], ['Tide','223344'],
  ['Mauve','002445'], ['Pistachio','11333444'], ['Frost','223444444'], ['Mulberry','0002255'], ['Bay','23333555'],
  ['Clay','00111445'], ['Apricot','01111444'], ['Lilac','0022244444'], ['Storm','222344555'], ['Salmon','00011444']
]
export const recipes=deck.map(([name,recipe],id)=>({id,name,drops:[...recipe].map(Number),tier:Math.floor(id/10)}))
export const rgb = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
export const hex = color => '#'+color.map(c=>Math.round(c).toString(16).padStart(2,'0')).join('').toUpperCase()
const bases=paints.map(p=>rgb(p[1]))
// 数字颜料模型，黄蓝交叠增加绿色反射。与顺序、画刷速度无关。
export function blend(drops){
  if(!drops.length) return [255,255,255]
  const weights=bases.map((_,i)=>drops.filter(n=>i===n).length/drops.length)
  const overlap=4*weights[1]*weights[2]
  return [0,1,2].map(i=>{
    const mean=bases.reduce((sum,c,k)=>sum+c[i]*weights[k],0)
    return Math.round(mean*(1-overlap)+[87,175,88][i]*overlap)
  })
}
// sRGB → Oklab。用颜色之间的距离计分，灰色不直接扣色相分。
function lab(rgb){
  const [r,g,b]=rgb.map(n=>n<=10?n/3294.6:((n/255+.055)/1.055)**2.4)
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
  return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]
}
export function gap(a,b){
  const other=lab(b)
  return Math.hypot(...lab(a).map((c,i)=>c-other[i]))
}
export function score(a,b){
  const d=gap(a,b)
  return d===0?100:Math.max(0,Math.min(99,Math.round(100-220*d)))
}
/** @param {number[]} values */
export function hsl(values){
  const [h,s,l]=values
  const a=(s/100)*Math.min(l,100-l)
  return [0,8,4].map(n=>{
    const k=(n+h/30)%12
    return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))/100)
  })
}
// 必须存在一条不超出容量、可以精确还原的路线，再按离目标的距离挑下一滴。
export function mixStep(drops,recipe){
 const goal=blend(recipe)
 if(drops.length&&score(blend(drops),goal)===100)return {action:'check',msg:'That’s the exact shade!'}
 const counts=paints.map((_,i)=>drops.filter(d=>d===i).length)
 const needed=paints.map((_,i)=>recipe.filter(d=>d===i).length)
 for(let n=1;n*recipe.length<=12;n++){
   const left=needed.map((v,i)=>v*n-counts[i])
   if(left.some(k=>k<0))continue
   const options=[]
   for(let i=0;i<left.length;i++){
     if(left[i]>0)options.push({i,d:gap(blend([...drops,i]),goal)})
   }
   if(options.length){
     const {i}=options.sort((a,b)=>a.d-b.d)[0]
     return {action:'add',i,msg:'Add one drop of '+paints[i][0]+'.'}
   }
 }
 return {action:'undo',msg:'Undo the last drop.'}
}
export function direction(values,t){
 if(score(hsl(values),t.target)===100)return 'Exact match!'
 // 解灰及纯黑白时优先恢复可见色彩，随后沿已知目标坐标提示。
 const order=values[2]===0||values[2]===100?[2,0,1]:!values[1]?[1,0,2]:[0,1,2]
 for(const i of order){
   const raw=t.values[i]-values[i]
   if(!raw)continue
   const delta=i===0?(raw+540)%360-180:raw
   const name=['Hue','Saturation','Lightness'][i]
   const sign=raw>0?'right':'left'
   return Math.abs(delta)<=3?'Tap '+name+(delta>0?' +':' −')+' once.':'Move '+name+' '+sign+'.'
 }
 return 'Check your match.'
}
// Existing saves use null to replay their original random draw exactly.
const targetOf=r=>({...r,target:blend(r.drops)})
export function validHand(ids,level){
 return Array.isArray(ids)&&ids.length===5&&new Set(ids).size===5&&ids.every((id,i)=>
  Number.isInteger(id)&&recipes[id]&&(recipes[id].tier===level||level===0&&i>=3&&id>=10&&id<16))
}
export function sharedHand(key){
 const match=/^mix-([012])-([0-9]{1,2}(?:-[0-9]{1,2}){4})(?:-s([01]))?$/.exec(key)
 if(!match)return
 const level=Number(match[1]),ids=match[2].split('-').map(Number)
 return validHand(ids,level)?{level,ids,scene:match[3]===undefined?ids[0]%2:Number(match[3])}:undefined
}
export const handTargets=ids=>ids.map(id=>targetOf(recipes[id]))
function mixHand(level,fixed,avoid,roll){
 const ids=fixed<0?[]:[fixed]
 const take=(pool,n)=>{
   while(n--){
    const available=pool.filter(r=>!ids.includes(r.id))
    const fresh=available.filter(r=>!avoid.includes(r.id))
    const choices=fresh.length?fresh:available
    ids.push(choices[roll(choices.length)].id)
   }
 }
 const tier=recipes.filter(r=>r.tier===level)
 if(!level){
   take(tier,3-ids.length)
   take(recipes.slice(10,16),2)
 }else{
   take(tier,5-ids.length)
 }
 // Keep the explicitly chosen practice card first. Ramp up the other recipes.
 const offset=fixed<0?0:1
 return handTargets(ids.slice(0,offset).concat(ids.slice(offset).sort((a,b)=>recipes[a].drops.length-recipes[b].drops.length)))
}
export function pick(mode,tier,seed,fixed=-1,avoid=[]){
  let x=2166136261
  for(const c of String(seed))x=Math.imul(x^c.charCodeAt(0),16777619)
  const roll=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n)}
  if(mode==='mix'&&avoid!==null)return mixHand(tier,fixed,avoid,roll)
 const pool=recipes.filter(r=>r.tier===tier)
  const list=[]
  for(let round=0;round<5;round++){
    if(mode==='mix'||mode==='daily'){
      // Keep the launch day's puzzle intact. The fifth slot cycles through all
      // ten expert colors once per ten UTC days, independently of local progress.
      const day=Date.parse(String(seed)+'T00:00:00Z')
      const dailyId=mode!=='daily'?0:round===4&&day>=Date.UTC(2026,11,17)
        ?20+(7*Math.floor(day/86400000)+3)%10
        :10*Math.floor(round/2)+roll(5)+5*(round%2)
      const item=mode==='daily'?recipes[dailyId]:pool.splice(round===0&&fixed>=0?pool.findIndex(r=>r.id===fixed):roll(pool.length),1)[0]
      list.push({...item,target:blend(item.drops)})
    }else{
      let values,target
      for(let attempt=0;;attempt++){
        values=[roll(360),tier===0?80:30+roll(65),tier<2?55:23+roll(58)]
        target=hsl(values)
        if(score(target,hsl([180,80,55]))<=85&&list.every(t=>score(target,t.target)<=85))break
        if(attempt===48){
          // 固定候选的兜底分支避免在极端随机序列上等待。
          values=[0,40,77,127,240,282,319].map(h=>[h,80,55]).find(v=>list.every(t=>score(hsl(v),t.target)<100))
          target=hsl(values)
          break
        }
      }
      list.push({name:mode==='memory'?'Memory':'Reference',target,values,tier})
    }
  }
  return list
}
export const themes=['Colors','Characters','Flags']
const flags=[['Japan',349,85,41],['Italy',154,100,28],['France',224,100,25],['Germany',48,100,50],['Ukraine',211,100,36]]
const friends=['Cat','Rabbit','Bear','Frog','Fox']
export function memorySet(list,theme){
 if(!theme)return list
 const order=[0,1,2,3,4]
 return list.map(t=>{
  const index=order.splice(t.values[0]%order.length,1)[0]
  if(theme===1)return {...t,index,name:friends[index]}
  const values=flags[index].slice(1).map(Number)
  return {...t,index,name:flags[index][0],values,target:hsl(values)}
 })
}
export const initial=(t,level)=>[180,80,55].map((v,i)=>i<=level?v:t.values[i])
export const dateKey=()=>new Date().toISOString().slice(0,10)
export const average=arr=>arr.every(n=>n===100)?100:Math.min(99,Math.round(arr.reduce((a,b)=>a+b,0)/arr.length))
export function readRecord(key){
  try{
    const data=JSON.parse(localStorage.getItem('pip-v1-'+key)||'null')
    if(Number.isInteger(data)&&data>=0&&data<=100)return data
  }catch{}
  return null
}
export function record(key,n,first=false){
  try{
    const old=readRecord(key)
    const value=first?old??n:Math.max(n,old??0)
    localStorage.setItem('pip-v1-'+key,String(value))
    return value
  }catch{return null}
}
