// Independent, editable SVG shapes. The five indices are permanent region IDs.
export const storyScenes=[
 {title:'Pip’s Bakery',parts:['Donut','Cupcake','Macaron','Pudding','Toast']},
 {title:'Coral Club',parts:['Jelly','Whale','Fish','Starfish','Octopus']},
 {title:'Star Patrol',parts:['Moon','Rocket','Planet','Comet','Saucer']},
 {title:'Mosswood',parts:['Owl','Rabbit','Fox','Acorn','Bear']}
]
const ink='#322542'
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`
const body=(c,rx=65,ry=61)=>`<ellipse rx="${rx}" ry="${ry}" fill="${c}"/>`
const star='M0-76 23-34 74-27 39 10 47 60 0 37 -47 60 -39 10 -74-27 -23-34Z'
function friend(i,c){
 const parts=[
 ()=>body(c,71,67)+path('M-67-15Q-61-65 0-67Q52-68 65-22Q60-9 49-14T27-6T2-11T-20-6T-44-12T-67-15Z','#ffb5c4')+circle(0,-19,16,'#ffddac')+'<path d="M-45-34l8 6m10-23 9 4m38 1 9-5m14 20 6-3" stroke="white" stroke-width="6"/>',
 ()=>path('M-67-12H67L48 62H-48Z',c)+path('M-65-12Q-83-33-54-42Q-56-63-20-63Q-9-74 1-86Q22-60 42-60Q62-58 54-42Q82-30 64-12Z','#fff3d8')+circle(9,-76,14,'#fd5677'),
 ()=>body(c,75,58)+path('M-72-7Q-88-27-72-28H72Q88-24 72-7Z','#fff1cb')+path('M-68-34Q-49-76 0-72Q52-72 67-34Z',c),
 ()=>path('M-49-49Q0-66 49-49L69 44Q0 75-69 44Z',c)+path('M-50-49Q0-68 50-49L56-20Q44-10 35-24T19-18T2-25T-16-23T-34-22T-54-24Z','#b5603e')+circle(0,-65,16,'#fc6687'),
 ()=>path('M-57 49V-16Q-86-46-50-57Q-18-80 0-62Q30-78 52-57Q85-41 58-14V49Q0 68-57 49Z',c)+path('M-39-14Q-55-38-11-39','none'),
 ()=>'<path d="M-45 30q-20 34 0 44M-12 34q17 30 0 39M22 32q-7 34 12 42M51 33q-9 29 6 32" fill="none" stroke-width="9"/>'+path('M-74 28A74 90 0 0 1 74 28Q51 55 38 38Q20 56 0 38Q-21 56-38 38Q-52 56-74 28Z',c),
 ()=>path('M-42-3Q-104 0-85-44Q-69-43-65-27Q-63-53-41-51L-46-7Z',c)+body(c,73,52)+path('M-63 28Q13 50 62 25Q26 77-42 45Z','#fff6dd')+'<path d="M0-59q-8-27-24-16m23 16q3-31 24-23" fill="none" stroke="#95e5ff" stroke-width="9"/>',
 ()=>path('M-42 0L-92-40V41Z',c)+path('M-25-33Q-43-81 4-59L33-34Z',c)+body(c,64,52)+path('M-44-37Q-19-4-44 36L-54 24Q-40 0-56-24Z','#fff0d5'),
 ()=>path(star,c)+circle(0,-51,6,'#fff5c6'),
 ()=>path('M-56 5C-78-86 78-86 56 5Q96 41 62 58Q48 61 35 46Q20 77 0 47Q-23 77-37 46Q-68 73-81 37Z',c)+circle(-30,-30,8,'#fff8df'),
 ()=>body(c,65,65)+circle(-33,-29,14,'#37276e36')+circle(38,-34,9,'#37276e36')+circle(31,41,9,'#37276e36'),
 ()=>path('M-36 3L-68 61 0 37 68 61 36 3Z','#ff6383')+path('M-26 49Q-15 84 1 88Q25 72 25 49Z','#ffc23c')+path('M-44 48Q-56-35 0-85Q55-30 44 48Z',c)+path('M-30-45Q-15-72 0-85L29-46Z','#ff795d')+circle(0,7,35,'#d8f9ff'),
 ()=>body(c,63,63)+'<path d="M-60 15C-156 86 140 16 61-25" stroke="#ffe9ab" stroke-width="10" fill="none"/>',
 ()=>path('M-39 0L-92-66-19-38-61-83 8-44Z','#ff9a53')+path(star,c),
 ()=>body(c,50,56)+body('#ecb9ff',82,21).replace('<ellipse','<ellipse cy="35"')+[-44,0,44].map(x=>circle(x,35,6,'#ffe17a')).join(''),
 ()=>path('M-56-60L-27-47Q0-57 27-47L56-60Q42-27 59 9Q70 69 0 69Q-70 69-59 9Q-43-24-56-60Z',c)+body('#fff4dc',45,31),
 ()=>body(c,18,50).replace('<ellipse','<ellipse cx="-26" cy="-51" transform="rotate(-15)"')+body(c,18,50).replace('<ellipse','<ellipse cx="26" cy="-51" transform="rotate(15)"')+body(c,63,52),
 ()=>path('M-64-69L-17-46H17L64-69L56-12 72 20 0 66-72 20-56-12Z',c)+path('M-67 22Q-20 11 0 43Q20 11 67 22L0 66Z','#fff2da'),
 ()=>path('M-53-27Q-62 37 0 70Q62 37 53-27Z',c)+path('M-64-19Q-62-70-7-65L0-87 11-80 9-65Q60-64 64-19Z','#b16e4d'),
 ()=>circle(-43,-44,24,c)+circle(43,-44,24,c)+body(c,65,58)+body('#ffedc7',31,22).replace('<ellipse','<ellipse cy="18"')
 ]
 return parts[i]()
}
const positions=[[126,119],[316,107],[511,120],[224,281],[427,279]]
// The picture and the exported postcard share the same little pastry shop.
function bakery(prefix){
 const stripes=Array.from({length:12},(_,i)=>`<path d="M${i*54-4} -2h54v17q-27 33-54 0Z" fill="${i%2?'#fff6d9':'#f87579'}"/>`).join('')
 const windows=[126,316,511].map(x=>`<g transform="translate(${x} 0)">
 <rect x="-85" y="31" width="170" height="179" rx="68" fill="#fff7dd"/>
 <rect x="-76" y="41" width="152" height="160" rx="61" fill="url(#${prefix}pane)"/>
 <path d="M-73 108H73M0 43V188" stroke="#fff6d8" stroke-width="9"/>
 <path d="M-69 116l53-64M-60 132l63-76" stroke="white" stroke-width="8" opacity=".45"/></g>`).join('')
 const jars=[0,1].map(i=>`<g transform="translate(${i?637:3} 0) scale(${i?-1:1} 1)">
 <path d="M0 255Q55 225 87 277L96 331H0Z" fill="#f39772"/>
 <rect x="22" y="239" width="62" height="81" rx="17" fill="#fff3da" stroke="#c66a60" stroke-width="4"/>
 <path d="M27 270Q47 277 63 267L79 269V302Q79 315 65 315H40Q27 315 27 302Z" fill="#ff7998"/>
 <rect x="23" y="233" width="60" height="15" rx="7" fill="#dc5957"/>
 <path d="M36 259v24" stroke="white" stroke-width="7" stroke-linecap="round"/>
 <path d="M4 362q45-46 89 1" stroke="#e49768" stroke-width="19" fill="none"/>
 <path d="M28 348l8 9m18-13 4 12" stroke="#ffcc95" stroke-width="7"/></g>`).join('')
 return `<defs><linearGradient id="${prefix}pane" x2="0" y2="1"><stop stop-color="#91ddf3"/><stop offset="1" stop-color="#f6fcff"/></linearGradient>
 <pattern id="${prefix}cloth" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M0 0h24v48H0ZM0 0h48v24H0Z" fill="#fff" opacity=".23"/></pattern></defs>
 <rect width="640" height="400" fill="#ffd297"/>${windows}
 <path d="M0 196h640v37H0Z" fill="#ca7147"/><path d="M0 191h640v16H0Z" fill="#ffb779"/>
 <path d="M0 187h640v9H0Z" fill="#fff3c2"/>
 <path d="M0 224h640v176H0Z" fill="#ffab95"/><path d="M0 224h640v176H0Z" fill="url(#${prefix}cloth)"/>
 ${jars}<g transform="translate(0 6)" opacity=".25">${stripes}</g>${stripes}
 <g fill="#fff5de" stroke="#e79170" stroke-width="4"><ellipse cx="224" cy="357" rx="93" ry="19"/><ellipse cx="427" cy="355" rx="93" ry="19"/></g>`
}
export function storyArt(scene,colors,prefix,active){
 const n=scene-2
 const [sky,base]=[['#fff3d8','#ffc9a5'],['#acf2ff','#3785bd'],['#393163','#7365be'],['#fff1bd','#8ece9e']][n]
 const pattern=Array.from({length:22},(_,i)=>{
  const x=(i*283+37)%640,y=(i*97+61)%368
  if(n===1)return `<circle cx="${x}" cy="${y}" r="${3+i%4*3}" fill="#fff3" stroke="white" stroke-width="2"/>`
  return `<path d="M-9 0Q0-1 0-13Q1 0 9 0Q0 1 0 13Q-1 0-9 0Z" transform="translate(${x} ${y})" fill="#fff"/>`
 }).join('')
 const detail=[
 bakery(prefix),
 '<path d="M0 400V206q45 40 44 139 6-64 65-78-20 65-22 99l56-32-10 66M640 400V225q-46 17-41 104l-54-57 19 98-69-19v49" fill="#206191"/>',
 '<path d="M0 390Q220 324 338 382T640 331V400H0Z" fill="#ada7ee"/><ellipse cx="94" cy="380" rx="50" ry="10" fill="#685898"/>',
 '<path d="M0 0h239Q207 41 146 26Q69 59 42 44Q49 92 0 137ZM640 0H451q37 44 84 29 52 27 105 96Z" fill="#417d72"/><path d="M0 400v-90l47 45q18-66 46 4l47-7 17 48m483 0v-93l-35 36-20-51-25 66-55 4v38" fill="#4a956e"/>'
 ][n]
 const characters=positions.map(([x,y],i)=>character(n,i,colors[i],x,y,active===i)).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400" role="img" aria-label="${storyScenes[n].title}"><defs><linearGradient id="${prefix}bg" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${base}"/></linearGradient></defs><path fill="url(#${prefix}bg)" d="M0 0H640V400H0Z"/><path fill="${base}" d="M0 220Q120 155 312 209T640 190V400H0Z"/>${pattern}${detail}${characters}</svg>`
}
export const dailyScene=day=>2+Math.floor(Date.parse(day)/86400000)%storyScenes.length
export function portrait(scene,i,color){
 return `<svg aria-hidden="true" viewBox="-105 -103 210 202">${character(scene-2,i,color,0,0,false)}</svg>`
}
function character(n,i,shade,x,y,active){
  const color=shade||'#fffaf5'
  const eyes=i%3===0?'<path d="M-30 5q7-14 14 0M16 5q7-14 14 0" fill="none"/>':[-21,21].map(k=>circle(k,2,6,ink)+circle(k+1,0,2,'white').replace('circle','circle stroke="none"')).join('')
  const ring=active?'<ellipse rx="89" ry="82" fill="#fff7" stroke="#6044d7" stroke-dasharray="6 10" stroke-width="5"/>':''
  const glaze=n===0?'<path d="M-33 42Q-4 55 30 42" fill="none" stroke="#733455" opacity=".13" stroke-width="8"/>':''
  return `<g data-region="${i}" transform="translate(${x} ${y})"><g class="${active?'ink-in':''}" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${ring}
  <ellipse cy="77" rx="57" ry="9" stroke="none" fill="#26143a23"/>
  <g transform="rotate(${[-7,3,8,6,-5][i]})">
  <path d="M-17 40v32h-12M17 41v31h12" stroke-width="8" fill="none"/>
  ${friend(n*5+i,color)}${glaze}
  <g transform="translate(0 ${i===0&&n===0?24:6})">${eyes}
  <path d="M-8 11q8 ${i%2?9:14} 16 0" fill="none" stroke-width="4"/>
  <g stroke="none" fill="#ff8099" opacity=".72"><ellipse cx="-32" cy="13" rx="8" ry="4"/><ellipse cx="32" cy="13" rx="8" ry="4"/></g></g>
  </g></g></g>`
}
