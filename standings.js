import {dateKey,pick,score,average,blend,hex} from './engine.js?v=68ffa71d99'
import {validDrops} from './collection.js?v=68ffa71d99'
import {dailyScene,storyScenes,portrait} from './characters.js?v=68ffa71d99'
import {icon} from './icons.js?v=68ffa71d99'
import {miniature} from './finish.js?v=68ffa71d99'
import {artwork} from './postcard.js?v=68ffa71d99'

const validScore=n=>Number.isFinite(n)&&n>=0&&n<=100
const integer=n=>Number.isSafeInteger(n)&&n>=0
const pct=n=>n+'%'
const round=n=>Math.round(n*10)/10
const points=n=>Math.abs(n)+(Math.abs(n)===1?' point':' points')
const delta=(n,against)=>n===0?'Level with '+against:points(n)+(n>0?' above ':' below ')+against
const number=n=>Math.max(0,Math.min(9,Math.floor(n/10)))
export function personal(game,day,local){
 if(!validScore(local?.total)||!Array.isArray(local?.strokes))return null
 const strokes=local.strokes
 if(game==='car'){
  const valid=strokes.length===6&&strokes.every(n=>integer(n)&&n<=30)
  const count=valid?strokes.reduce((a,b)=>a+b,0):0
  const coat=Array.isArray(local.coat)&&local.coat.length===2&&local.coat.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))?local.coat:null
  return count&&count<=30?{points:local.total,rounds:[local.total],strokes,coat}:null
 }
 if(strokes.length!==5||!strokes.every(validDrops))return null
 const goals=pick('daily',0,day,-1,null)
 const rounds=strokes.map((d,i)=>score(blend(d),goals[i].target))
 return average(rounds)===local.total?{points:local.total,rounds,strokes}:null
}
export function validBoard(b,game){
 const good=n=>validScore(n)&&(game==='car'||integer(n))
 const rounds=a=>Array.isArray(a)&&a.length===(game==='car'?1:5)
 const row=r=>r&&integer(r.place)&&r.place>0&&r.place<=b.count&&integer(r.number)&&good(r.points)&&rounds(r.rounds)&&r.rounds.every(good)
 return !!b&&integer(b.count)&&Array.isArray(b.top)&&b.top.length===Math.min(50,b.count)&&b.top.every(row)&&
   (b.mine===null||row(b.mine))&&Array.isArray(b.nearby)&&b.nearby.every(row)&&
   Array.isArray(b.means)&&(b.count?rounds(b.means)&&validScore(b.mean):!b.means.length)&&b.means.every(validScore)&&
   Array.isArray(b.bins)&&(b.count<30?!b.bins.length:b.bins.length===10&&b.bins.every(integer)&&b.bins.reduce((a,v)=>a+v,0)===b.count)
}
export function viewModel(game,day,first,previous,board){
 const scene=dailyScene(day)
 const {title,parts}=storyScenes[scene-2]
 const {mine,count=0,means=[],top=[],nearby=[],bins=[],mean}=board??{}
 const you=mine||first
 const group=count>=5
 const hard=group&&Math.min(...means)!==Math.max(...means)?means.indexOf(Math.min(...means)):-1
 const gaps=you?.rounds.map((v,i)=>group?round(v-means[i]):v)??[]
 const weak=gaps.indexOf(Math.min(...gaps))
 const strong=gaps.indexOf(Math.max(...gaps))
 const daily=game==='daily'
 const today=day===dateKey()
 const colors=daily&&first?.rounds.every((n,i)=>n===you.rounds[i])?first.strokes.map(d=>hex(blend(d))):[]
 return {game,day,daily,today,first,previous,scene,title,parts,colors,mine,count,means,top,nearby,bins,mean,you,group,hard,weak,strong,offline:!board}
}
export function controls(name,items,selected){
 return `<div class="lb-switch" role="group" aria-label="${name}">${items.map(([id,text,img])=>
  `<button type="button" data-lb="${id}" aria-pressed="${id===selected}">${img?icon(img):''}${text}</button>`).join('')}</div>`
}
function headline(m){
 const {you,group,mine,first,count,previous,today,daily,offline}=m
 const metric=(v,label)=>`<div><b>${v}</b><span>${label}</span></div>`
 const title=daily?m.title:'Daily car paint'
 const volume=count+(count===1?' entry':' entries')
 let metrics='',caption=''
 if(you){
  metrics=metric(pct(you.points),'First score')+(mine?metric('#'+mine.place,'Rank'):'')
   +(group?metric(pct(m.mean),'Group avg'):previous?metric(pct(previous.points),'Yesterday'):'')
  caption=offline?'Saved on this device':mine?count===1?'You posted the first score':volume+' posted':today?'Private until you post':'Saved on this device'
  if(previous&&!group)caption+=' · '+delta(round(you.points-previous.points),'yesterday')
 }else{
  metrics=group?metric(count,'Entries')+metric(pct(m.mean),'Group avg'):`<strong>${daily?'Five colors. One try each.':'One spray. One score.'}</strong>`
  caption=offline?'Your game still works offline.':!today?'Yesterday’s final scores':count?volume+' so far · Join today’s challenge.':'Play first. Decide whether to post later.'
 }
 const action=m.today&&!you?`<a class="lb-cta" href="${daily?'/#daily':'/paint-swirl-car/#daily'}">${icon('play')}${daily?'Play daily colors':'Play daily car paint'}</a>`:
   first&&today&&!mine&&!offline?`<button class="lb-cta" id="post-score" data-lb="post">${icon('rank')} Post first score · ${pct(first.points)}</button>`:''
 return `<div class="lb-hero"><b>${title}</b><div class="lb-numbers">${metrics}</div><span>${caption}</span>${action}</div>
 ${first&&today&&!mine&&!offline?'<small class="lb-consent">Optional. Send your recipe and a random browser ID. Only scores and a player number appear publicly.</small>':''}`
}
const accent=['#fc986a','#a698fb','#71c7ed','#ffb3ca','#ffdb70']
export function shadeDetails(m,i){
 const {you,parts,group,means,hard,weak}=m
 const avg=group?means[i]:null
 const gap=you&&group?delta(round(you.rounds[i]-avg),'the group average'):''
 const label=parts[i]+(i===hard?' · Toughest '+(m.today?'today':'yesterday'):'')
 const advice=you?gap||'First match · '+pct(you.rounds[i]):group?'Group average · '+pct(avg):'Round '+(i+1)+' of 5'
 const next=you?(you.points===100?'All five matches are exact!':i===weak?'Pip suggests another try at this shade.':group?'Biggest room to improve · '+parts[weak]:'Lowest first score · '+parts[weak]):
   group?'Select a character to compare round averages.':m.today?'The target shades appear when you play.':'Comparisons need at least five entries.'
 return `<div class="lb-tip"><b>${label}</b> ${advice}<span>${next}</span></div>
 ${you?`<div class="lb-actions">${i!==weak&&you.points<100?`<button class="lb-action" data-lb="weak">${icon('match')}Practice ${parts[weak]}</button><button data-lb="drill">${icon('mix')}Try ${parts[i]}</button>`:`<button data-lb="drill" class="lb-action">${icon('mix')}Practice ${parts[i]}</button>`}</div>`:''}`
}
function breakdown(m,selected){
 const {parts,you,group,means,scene,colors}=m
 if(!m.daily){
  const line=you&&group?delta(round(you.points-m.mean),'the average spray'):you?'Your first spray counts.':'Mix the daily shade and spray your car once.'
  const pair=m.first?.points===you?.points?m.first?.coat:null
  const cars=pair?pair.map((c,i)=>`<div>${miniature(c)}<small>${i?'Target':'Your spray'} · ${c}</small></div>`).join(''):miniature('#9773ed')
  return `<section class="lb-panel lb-coat"><h3>Car paint challenge</h3><div class="lb-cars">${cars}</div><b>${line}</b><small>Practice sprays never replace the first score.</small></section>`
 }
 return `<section class="lb-panel"><div class="lb-row"><h3>${you?'Your five colors':'Five colors'}</h3><small>Tap a character</small></div>
 <div class="lb-chars">${parts.map((label,i)=>`<button data-lb="part" data-id="${i}" aria-pressed="${i===selected}">
 ${portrait(scene,i,colors[i]||accent[i])}<span>${label}</span>${you?'<b>'+pct(you.rounds[i])+'</b>':''}
 <small>${group?'Avg '+means[i].toFixed(1):'Round '+(i+1)}</small></button>`).join('')}</div>
 <div data-slot="tip" aria-live="polite">${shadeDetails(m,selected)}</div></section>`
}
function distribution(m){
 if(!m.bins.length)return ''
 const index=m.you?number(m.you.points):-1
 const range=i=>i===9?'90–100%':m.daily?i*10+'–'+(i*10+9)+'%':i*10+'–'+(i*10+9)+'.9%'
 const bars=m.bins.map((n,i)=>`<div class="${index===i?'lb-high':''}" aria-label="${range(i)}, ${n} entries" title="${range(i)} · ${n}">
 <b>${n||''}</b><i style="height:${Math.max(2,66*n/Math.max(...m.bins))}px"></i>${i*10}+</div>`).join('')
 return `<section class="lb-panel"><div class="lb-row"><h3>Score distribution</h3><small>${index>=0?'You · '+range(index):m.count+' entries'}</small></div>
 <div class="lb-bars">${bars}</div><small>Each bar spans ten points. The last includes 100%.</small></section>`
}
function row(r,m){
 const isMe=r.number===m.mine?.number
 const medal=r.place<=3&&m.count>=5?' lb-medal pos'+r.place:''
 const grades=m.daily?`<div class="lb-mini">${r.rounds.map((n,i)=>`<span aria-label="${m.parts[i]} ${n}%" title="${m.parts[i]} · ${n}%" class="${n>=98?'great':n>=90?'high':n>=75?'mid':'low'}">${n}</span>`).join('')}</div>`:''
 return `<li class="lb-line${isMe?' lb-you':''}"><em class="${medal}">${r.place}</em><span>${isMe?'You':'Painter '+r.number}</span>${grades}<strong>${pct(r.points)}</strong></li>`
}
export function rankedRows(m,which,limit){
 const {mine,nearby,count,top,daily}=m
 const near=which==='near'
 const rows=near?nearby:top.slice(0,limit)
 const outside=mine&&!rows.some(r=>r.number===mine.number)
 const more=!near&&limit<top.length
 const above=mine&&nearby.find(r=>r.place===mine.place-1)
 const gap=above?round(above.points-mine.points):0
 const note=above?gap?points(gap)+' behind #'+above.place+'.':'Tied on score with #'+above.place+'. They posted first.':
   mine&&count>=5?'You lead this board!':count<5?'Group comparisons start at five entries.':'Scores are ordered by accuracy, then posting time.'
 return `<div class="lb-line lb-label"><span>Rank</span><span>Painter</span>${daily?'<span>Five colors (%)</span>':''}<span>Score</span></div>
 <ol class="lb-list">${rows.map(r=>row(r,m)).join('')}${outside?row(mine,m):''}</ol>
 <small class="lb-note">${note}</small>${more?'<button data-lb="more" class="lb-more">Show top '+Math.min(top.length,limit+10)+icon('down')+'</button>':''}`
}
function rankings(m){
 const {count,offline,mine,first,today}=m
 const empty=offline?'Scores unavailable':today?first?'Be the first to post':'Today’s board is open':'No scores posted'
 const detail=offline?'Check your connection and refresh the board.':today?first?'You decide whether your first score appears here.':'After playing, you can post your score to join the board.':'Yesterday’s board is closed. Play today to join the next one.'
 if(!count)return `<section class="lb-panel lb-empty"><div class="lb-illustration"></div><h3>${empty}</h3><p>${detail}</p>
 ${offline?'<button data-lb="refresh" class="lb-action">'+icon('reset')+'Try again</button>':''}</section>`
 const nearby=mine&&count>10&&m.nearby.length
 return `<section class="lb-panel lb-table${m.daily?'':' lb-vehicle'}"><div class="lb-row"><h3>Standings</h3>
 ${nearby?controls('Ranking view',[['top','Top 10'],['near','Near me']],'top'):'<small>'+count+(count===1?' entry':' entries')+'</small>'}</div>
 <div data-slot="rows">${rankedRows(m,'top',10)}</div></section>`
}
export function results(m,selected){
 const play=m.daily?'/#daily':m.today&&m.first?'/paint-swirl-car/#practice-daily':'/paint-swirl-car/#daily'
 const bottom=(!m.today||m.you)?`<div class="lb-actions lb-links">
 <a href="${play}" class="lb-action">${icon('play')}${!m.today?'Play today':m.daily?'Daily game':'Practice spray'}</a>
 ${m.you&&m.today?'<button data-lb="challenge">'+icon('duel')+'Challenge</button>':''}
 ${m.you?'<button data-lb="card">'+icon('save')+'Score card</button>':''}</div>`:''
 const art=m.colors.length&&!m.group?`<section class="lb-panel lb-art"><h3>Your first painting</h3>${artwork(m.scene,m.colors,'rankArt')}<small>Made with your five first tries. Only scores appear on the public board.</small></section>`:''
 return `<div class="lb-layout"><div class="lb-left">${headline(m)}${breakdown(m,selected)}${bottom}${distribution(m)}</div><div class="lb-right">${rankings(m)}${art}</div></div>`
}
