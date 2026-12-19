import {DurableObject} from 'cloudflare:workers'
import {serve,init,standings} from './board.mjs'
export class ColorBoard extends DurableObject {
 constructor(ctx,env){
  super(ctx,env)
  this.sql=(query,...args)=>ctx.storage.sql.exec(query,...args).toArray()
  init(this.sql)
 }
 async readBoard(id,submission){
  if(await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(Date.now()+48*3600000)
  return standings(this.sql,id,submission)
 }
 async alarm(){await this.ctx.storage.deleteAll()}
}
export default {
 async fetch(request,env){
  if(new URL(request.url).pathname!=='/api/ranks')return env.ASSETS.fetch(request)
  return serve(request,(name,id,value)=>env.BOARDS.getByName(name).readBoard(id,value))
 }
}
