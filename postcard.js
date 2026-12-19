// Original five-layer landscapes. Layer colors are the player's actual mixes.
import {storyArt,storyScenes} from './characters.js?v=68ffa71d99'
export const scenes=[
 {title:'Sunset Cove',parts:['Sky','Sun','Cliffs','Sea','Sail']},
 {title:'Balloon Valley',parts:['Sky','Moon','Peaks','Meadow','Balloon']},...storyScenes
]
const blank=['#e7e6f3','#fffcfa','#c6c7df','#dbdcec','#b2b3ce']
const cat=`<path d="M-17 3Q-21-4-17-18L-7-12Q0-15 7-12L17-18Q21-6 17 3C16 19-15 19-17 3Z" fill="#fffaf1" stroke="#463454" stroke-width="2"/>
<path d="M-10 0q3-5 6 0M4 0q3-5 6 0M-4 5q4 6 8 0" stroke="#463454" fill="none" stroke-width="2.4" stroke-linecap="round"/>
<ellipse rx="14" ry="6" cx="-4" cy="-15" transform="rotate(-12 -4 -15)" fill="#6046c8"/><path d="M-6-21l-2-4" stroke="#4931a2" stroke-width="4" stroke-linecap="round"/>`
const clouds=`<path d="M-12 114h187q0-12-37-13c-4-30-46-37-58-12-18-15-44-3-44 10q-48-3-48 15ZM465 60h190V36q-15-14-48-6c-11-30-56-21-57 4-15-6-33-1-37 13q-43 0-48 13ZM361 152h263q-5-16-58-13c-12-25-48-25-59-4q-26-14-47 7-91-2-99 10Z" fill="white" opacity=".61"/>`
const light=`<g fill="none" stroke="#fff9df" stroke-width="3" stroke-linecap="round" opacity=".85"><path d="M103 44v15m-7-7h14m263 62v14m-6-7h12m199-25v15m-6-7h12M54 157v12m-5-6h10"/></g>`
function boat(c){
 return `<g stroke-linejoin="round" stroke="#342748" stroke-width="4">
 <path d="M434 126v196M434 128l-45 9 45 15" fill="#ff6f4d"/>
 <path d="M425 152Q355 214 340 283Q372 271 425 280Z" fill="#fff9df"/>
 <path d="M444 135Q514 203 527 294Q497 282 444 281Z" fill="${c}"/>
 <path d="M453 169Q495 225 501 279L519 284Q502 222 453 169Z" fill="#fff" opacity=".38" stroke="none"/>
 </g><g transform="translate(403 299) scale(1.12)">${cat}</g>
 <path d="M327 304Q417 315 532 299L500 335H364Z" fill="${c}" stroke="#342748" stroke-linejoin="round" stroke-width="5"/>
 <path d="M346 319Q447 331 515 315L500 335H364Z" fill="#241b51" opacity=".54"/>
 <path d="M325 335q24-8 58 1t60-1 53 0 51-2" stroke="#fffae5" fill="none" stroke-width="6" stroke-linecap="round"/>`
}
function balloon(c){
 return `<g transform="translate(431 135)" stroke-linejoin="round">
 <path d="M-30 98l19 55m41-55-19 55" stroke="#392e52" stroke-width="4"/>
 <path d="M0-94C-98-94-132 12-27 109H27C132 12 98-94 0-94Z" fill="${c}" stroke="#483359" stroke-width="4"/>
 <path d="M-6-92Q-111-29-21 108H-9Q-51-20-6-92M6-92Q111-29 21 108H9Q51-20 6-92" fill="#fff8dc"/>
 <path d="M-80 1Q-41 25 0 1Q41 25 80 1" fill="none" stroke="#fff7df" stroke-width="5"/>
 <path d="M-24 88Q95 30 55-72Q143-5 27 109H-27Z" fill="#271855" opacity=".18"/>
 <rect x="-30" y="103" width="60" height="12" rx="5" fill="#42305c"/>
 <g transform="translate(0 155) scale(1.23)">${cat}</g>
 <path d="M-26 158h52l-6 28h-40Z" fill="#eb9452" stroke="#402540" stroke-width="4"/>
 <path d="M-24 168h48" stroke="#ffcc78" stroke-width="4"/></g>`
}
const hills=`<path d="M0 251Q75 232 184 270T418 263T640 217V400H0Z" fill="#fff4c9" opacity=".26"/>
 <path d="M0 261Q199 369 346 303T640 301V400H0Z" fill="#281756" opacity=".13"/>
 <path d="M0 387Q164 311 348 345T640 296V400H0Z" fill="#23254e" opacity=".26"/>
 <path d="M191 400C194 359 360 344 270 327S180 306 231 297Q124 308 246 334T102 400" fill="#ffedbb" opacity=".89"/>`
const sea=`<g stroke="#fff9e1" stroke-linecap="round" fill="none">
 <path d="M128 254h158m-143 14h87m28 0h23m-72 12h44m-137 7h55m-17 14h82M97 317h66m58 1h38m-60 15h30m-107 18h67m17 17h68" stroke-width="6" opacity=".65"/>
 <path d="M210 262h40m-192 16h27m317-10h46m78 14h36M46 326h32m180 28h44m30 7h77m108-7h39m-77 22h78" stroke-width="3" opacity=".65"/></g>
 <path d="M0 346q53-17 134 22t148 32H0ZM640 337q-57 44-167 63h167Z" fill="#182150" opacity=".32"/>`
export function artwork(scene,colors,prefix='art',active=-1){
 if(scene>=2)return storyArt(scene,colors,prefix,active)
 const [sky,sun,rock,base,accent]=blank.map((v,i)=>colors[i]||v)
 const rays=Array.from({length:15},(_,i)=>`<circle cx="${(i*197+18)%615}" cy="${(i*73+15)%160}" r="${1+i%3}" fill="#fff7d3" opacity=".72"/>`).join('')
 const trees=Array.from({length:14},(_,i)=>{
   const x=i<7?i*18:530+(i-7)*18
   const y=332+Math.cos(i*4)*16
   return `<path transform="translate(${x} ${y}) scale(${.48+(i*19%47)/100})" d="M0-82l-16 38h8l-20 32h14l-21 31h70L14-12h14L8-44h8Z" fill="#22304a" opacity=".68"/>`
 }).join('')
 const layer=(i,inner)=>`<g data-region="${i}"${i===active?' class="ink-in"':''}>${inner}</g>`
 return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400" role="img" aria-label="${scenes[scene].title}">
 <defs>
 <linearGradient id="${prefix}sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".68" stop-color="${sky}" stop-opacity=".66"/><stop offset="1" stop-color="#fff1d8"/></linearGradient>
 <linearGradient id="${prefix}land" x2=".3" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="${base}" stop-opacity=".55"/></linearGradient>
 </defs>
 <path d="M0 0h640v400H0z" fill="#fff2de"/>
 ${layer(0,`<path d="M0 0h640v255H0Z" fill="url(#${prefix}sky)"/>${rays}${light}`)}
 ${layer(1,`<circle cx="194" cy="137" r="93" fill="#fffad9" opacity=".21"/><circle cx="194" cy="137" r="76" fill="#fffada" opacity=".32"/><circle cx="194" cy="137" r="63" fill="${sun}" stroke="#fffbdb" stroke-width="4"/>${scene?'<circle cx="165" cy="108" r="12" fill="#fff" opacity=".24"/><circle cx="211" cy="131" r="7" fill="#fff" opacity=".3"/>':''}`)}
 ${clouds}
 <path d="M264 61q11-2 19 9 3-16 18-20m11 26q7-2 12 5 2-8 12-10" stroke="#362b4e" stroke-width="4" stroke-linecap="round" fill="none"/>
 ${layer(2,`<path d="M0 155L76 185 144 155 220 205 332 103 428 203 511 143 640 201V270H0Z" fill="${rock}" opacity=".72"/>
 <path d="M271 159L332 103 383 156 340 139 327 151 316 140Z" fill="#fff9f5" opacity=".89"/>
 <path d="M0 125Q57 136 111 183L137 186 170 212 228 234Q310 241 396 206L524 182 578 148 640 121V273H0Z" fill="${rock}"/>
 <path d="M0 156L142 217 152 252H0ZM640 144L511 239 427 249H640Z" fill="#1e164e" opacity=".22"/>
 <path d="M79 202l7-60h16l8 60Z" fill="#fff9dd"/><path d="M83 175h23l2 11H82zm-1-25h23v10H82z" fill="#ef705d"/><path d="M78 144h31l-15-13Z" fill="#403150"/>
 <path d="M0 198Q81 170 168 245H0ZM640 191Q590 174 524 244H640Z" fill="#382c53" opacity=".55"/>`)}
 ${layer(3,`<path d="M0 241H640V400H0Z" fill="#34244b"/><path d="M0 241H640V400H0Z" fill="url(#${prefix}land)"/>${scene?hills+trees:sea}`)}
 ${layer(4,scene?balloon(accent):boat(accent))}
 </svg>`
}

export async function exportArt(item){
 const source=artwork(item.scene,item.colors)
 const img=new Image()
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source)
 await img.decode()
 const canvas=document.createElement('canvas')
 canvas.width=1920;canvas.height=1200
 canvas.getContext('2d').drawImage(img,0,0,1920,1200)
 const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG')),'image/png'))
 const link=document.createElement('a')
 link.href=URL.createObjectURL(png)
 link.download='colormatching-'+scenes[item.scene].title.toLowerCase().replace(' ','-')+'.png'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
