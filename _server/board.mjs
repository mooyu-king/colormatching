import {pick,blend,score,average} from './engine.mjs'
import {mixPaint,grade,getChallenge} from './pigments.mjs'
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
export const utc=(now=Date.now())=>new Date(now).toISOString().slice(0,10)
export function points(game,day,strokes){
 if(!Array.isArray(strokes))return null
 if(game==='car'){
  if(strokes.length!==6||strokes.some(i=>!Number.isInteger(i)||i<0||i>30))return null
  const count=strokes.reduce((a,b)=>a+b,0)
  if(!count||count>30)return null
  const target=getChallenge('car',day).hex
  const total=grade(target,mixPaint(strokes)).score
  return {total,rounds:[total]}
 }
 if(game!=='daily'||strokes.length!==5||strokes.some(row=>!Array.isArray(row)||!row.length||row.length>12||row.some(n=>!Number.isInteger(n)||n<0||n>5)))return null
 const targets=pick('daily',0,day,-1,null)
 const rounds=strokes.map((row,i)=>score(blend(row),targets[i].target))
 return {total:average(rounds),rounds}
}
export function init(sql){
 sql('CREATE TABLE IF NOT EXISTS board (seq INTEGER PRIMARY KEY, player TEXT UNIQUE NOT NULL, score REAL NOT NULL, rounds TEXT NOT NULL)')
 sql('CREATE INDEX IF NOT EXISTS top_score ON board (score DESC,seq)')
}
export function standings(sql,id,submission=null){
 if(submission)sql('INSERT OR IGNORE INTO board(player,score,rounds) VALUES (?,?,?)',id,submission.total,JSON.stringify(submission.rounds))
 const top=sql('SELECT seq,score,rounds FROM board ORDER BY score DESC,seq LIMIT 50')
 const [mine]=id?sql('SELECT seq,score,rounds FROM board WHERE player=?',id):[]
 // These aggregates cover every entry on this UTC day, including players outside the top 50.
 const perRound=[0,1,2,3,4].map(n=>"round(avg(json_extract(rounds,'$["+n+"]')),1) AS r"+n)
 const stats=sql('SELECT count(*) AS n,round(avg(score),1) AS mean,'+perRound.join(',')+' FROM board')[0]
 const count=stats.n
 const personal=mine?sql('SELECT COUNT(*) AS n FROM board WHERE score>? OR (score=? AND seq<?)',mine.score,mine.score,mine.seq)[0].n+1:null
 const row=(r,i)=>({place:i+1,number:r.seq,points:r.score,rounds:JSON.parse(r.rounds)})
 const means=perRound.map((_,i)=>stats['r'+i]).filter(n=>n!=null)
 const bins=Array(10).fill(0)
 if(count>=30){
  for(const {bucket,n} of sql('SELECT min(9,cast(score/10 AS INTEGER)) AS bucket,count(*) AS n FROM board GROUP BY 1'))bins[bucket]=n
 }
 const offset=mine?Math.max(0,Math.min(personal-5,count-10)):0
 const nearby=!mine?[]:offset+10<=top.length?top.slice(offset,offset+10):
   sql('SELECT seq,score,rounds FROM board ORDER BY score DESC,seq LIMIT 10 OFFSET ?',offset)
 return {count,means,mean:stats.mean,bins:count>=30?bins:[],top:top.map(row),mine:mine?row(mine,personal-1):null,
   nearby:nearby.map((r,i)=>row(r,offset+i))}
}
export async function serve(request,run,now=Date.now()){
 const url=new URL(request.url),game=url.searchParams.get('game'),day=url.searchParams.get('day')
 const today=utc(now),post=request.method==='POST'
 if(!['daily','car'].includes(game)||day!==today&&(post||day!==utc(now-86400000)))return reply({error:'Invalid game or date'},400)
 if(!['GET','POST'].includes(request.method))return reply({error:'Method'},405)
 const player=request.headers.get('X-Player')||''
 if((post||player)&&!/^[0-9a-f]{32}$/.test(player))return reply({error:'Missing player'},400)
 let submission=null
 if(post){
  if(request.headers.get('origin')!==url.origin||request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({error:'Invalid request'},403)
  if(Number(request.headers.get('content-length'))>1024)return reply({error:'Too large'},413)
  const body=await request.text()
  if(body.length>1024)return reply({error:'Too large'},413)
  try{submission=points(game,day,JSON.parse(body).strokes)}catch{}
  if(!submission)return reply({error:'Invalid paint'},400)
 }
 const id=player?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(day+game+player))),n=>n.toString(16).padStart(2,'0')).join(''):''
 return reply(await run(day+'-'+game,id,submission))
}
