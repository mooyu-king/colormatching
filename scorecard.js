import {artwork} from './postcard.js?v=68ffa71d99'
import {miniature} from './finish.js?v=68ffa71d99'
import {icon} from './icons.js?v=68ffa71d99'

// Only the selected result goes into the image. No browser identifiers or links to private state.
export function cardSVG(m){
 const shade=m.first?.points===m.you.points?m.first?.coat?.[0]:null
 const picture=m.daily&&m.colors.length?artwork(m.scene,m.colors,'card'):null
 const car=shade?miniature(shade):null
 const illustration=picture?picture.replace('<svg ','<svg x="70" y="258" '):
   car?car.replace('<svg ','<svg x="70" y="305" width="640" height="264" '):''
 const rank=m.mine?'Rank #'+m.mine.place+' of '+m.count:'First score'
 const title=m.daily?m.title:'Daily car paint'
 const detail=m.daily?m.you.rounds.map((n,i)=>`<g transform="translate(${126+132*i} 720)">
  <rect x="-58" y="-32" width="116" height="90" rx="21" fill="#eee9ff"/>
  <text y="7" font-size="30" font-weight="bold">${n}%</text><text y="39" font-size="17">${m.parts[i]}</text></g>`).join(''):
  `<text x="390" y="${car?627:321}" font-size="23">${shade?'My first coat · '+shade:'First spray'}</text>`
 const height=m.daily?illustration?880:480:car?740:430
 return `<svg xmlns="http://www.w3.org/2000/svg" width="780" height="${height}" viewBox="0 0 780 ${height}">
 <defs><linearGradient id="violet" x2="1" y2="1"><stop stop-color="#5e3acb"/><stop offset="1" stop-color="#9171f2"/></linearGradient>
 <clipPath id="round"><rect x="70" y="258" width="640" height="400" rx="30"/></clipPath></defs>
 <rect width="780" height="100%" fill="url(#violet)"/>
 <circle cx="730" cy="-20" r="243" fill="#ffffff12"/><circle cx="22" cy="240" r="138" fill="#ffffff10"/>
 <rect x="32" y="218" width="716" height="${height-250}" rx="40" fill="#fff"/>
 <g font-family="Arial, sans-serif" fill="white"><text x="58" y="72" font-size="32" font-weight="bold">${title}</text>
 <text x="722" y="71" font-size="22" text-anchor="end">${m.day} UTC</text>
 <text x="54" y="176" font-weight="bold" font-size="92">${m.you.points}%</text>
 <text x="722" y="165" font-size="33" font-weight="bold" text-anchor="end">${rank}</text>
 <g clip-path="url(#round)">${illustration}</g>
 <g fill="#30245a" text-anchor="middle"><g transform="translate(0 ${m.daily&&!illustration?-400:0})">${detail}</g>
 <text x="390" y="${height-61}" font-size="24" font-weight="bold" fill="#5b44b8">colormatching.games</text></g></g></svg>`
}
export async function openCard(root,m,back){
 const slot=root.querySelector('[data-slot=body]')
 slot.innerHTML=`<section class="lb-panel lb-drill lb-card"><div class="lb-row"><h3>Score card</h3><button data-back>${icon('undo')}Back to ranks</button></div><div role="status">Preparing your card…</div></section>`
 const pane=slot.querySelector('.lb-card')
 const button=pane.querySelector('[data-back]')
 button.onclick=back
 button.focus({preventScroll:true})
 const result=pane.querySelector('[role=status]')
 try{
  const img=new Image()
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(cardSVG(m))
  await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=img.naturalWidth*2;canvas.height=img.naturalHeight*2
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
  if(!pane.isConnected)return
  const url=canvas.toDataURL('image/png')
  result.innerHTML=`<img alt="${m.you.points}% on ${m.day}"><a class="lb-action" download="colormatching-${m.game}-${m.day}.png">${icon('save')}Save PNG</a>`
  result.querySelector('img').src=url
  result.querySelector('a').href=url
  pane.scrollIntoView({block:'nearest'})
 }catch{result.textContent='Unable to prepare a card. Your score is safe.'}
}
