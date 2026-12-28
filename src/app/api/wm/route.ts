import {activity} from '../../../server/activity'
import {z} from 'zod'
import {authOrigin,client,enabled,googleEnabled,guestClient,headers,identity,pilot,site} from '../../../server/session'
import type {NewNote} from '../../../server/schema'

const email=z.email().max(254)
const password=z.string().min(10).max(128)
const expected=z.uuid()
const match={expected,id:z.uuid(),version:z.int().positive()}
const note={place:z.string().trim().min(1).max(150),date:z.iso.date().min(10).refine(d=>!d.startsWith('0000')),
  body:z.string().min(1).max(12000).refine(s=>!!s.trim())}
const management=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('list')}),
  z.strictObject({action:z.enum(['pause','resume']),address:email})
])
const section=z.enum(['news','community','library','courses','home','country','region'])
const offset=z.int().min(0).max(1000000)
const doc=z.strictObject({
  title:z.string().trim().min(1).max(180),body:z.string().trim().min(1).max(20000),
  byline:z.string().max(100).optional(),topic:z.string().max(80).optional(),
  country:z.string().max(2).optional(),tone:z.enum(['Positive','Negative']).optional(),
  place:z.string().max(120).optional(),capital:z.string().max(120).optional(),population:z.string().max(25).optional(),
  area:z.string().max(25).optional(),language:z.string().max(120).optional(),phone:z.string().max(32).optional(),
  asset:z.uuid().optional(),format:z.enum(['image/jpeg','image/png','application/pdf']).optional(),
  image:z.string().max(1500).optional(),link:z.union([z.literal(''),z.url({protocol:/^https$/}).max(1500)]).optional()
})
const revision={id:z.uuid(),version:z.int().positive()}
const editorAction=z.union([
  z.strictObject({action:z.literal('list'),offset}),
  z.strictObject({action:z.literal('draft'),section,doc,version:z.literal(0)}),
  z.strictObject({action:z.literal('draft'),section,doc,...revision}),
  z.strictObject({action:z.enum(['publish','withdraw']),...revision})
])
const command=z.discriminatedUnion('op',[
  z.strictObject({op:z.literal('publications'),section,offset}),
  z.strictObject({op:z.literal('editor'),expected,command:editorAction}),
  z.strictObject({op:z.literal('pilot'),expected,change:management}),
  z.strictObject({op:z.literal('publicFeed'),offset:z.int().nonnegative().max(1000000)}),
  z.strictObject({op:z.literal('activity'),expected,action:z.unknown(),publish:z.literal(true).optional()}),
  z.strictObject({op:z.literal('googleStatus')}),
  z.strictObject({op:z.literal('google')}),
  z.strictObject({op:z.literal('register'),email,password,displayName:z.string().trim().min(1).max(60)}),
  z.strictObject({op:z.literal('login'),email,password:z.string().min(1).max(128)}),
  z.strictObject({op:z.literal('recover'),email}),
  z.strictObject({op:z.literal('password'),expected,password}),
  z.strictObject({op:z.literal('logout'),expected}),
  z.strictObject({op:z.literal('count'),expected}),
  z.strictObject({op:z.literal('list'),expected,after:z.strictObject({date:note.date,id:z.uuid()}).optional()}),
  z.strictObject({op:z.literal('create'),expected,...note}),
  z.strictObject({op:z.literal('update'),...match,...note}),
  z.strictObject({op:z.literal('delete'),...match})
])
const reply=(status:number,value:unknown={})=>Response.json(value,{status,headers})
const maxBytes=90000
const pageSize=40

// The header is only an early exit. Enforce the byte budget on the stream itself.
async function readCommand(request:Request){
  if(Number(request.headers.get('content-length'))>maxBytes)return reply(413)
  if(!request.body)return reply(400)
  const reader=request.body.getReader()
  const bytes=new Uint8Array(maxBytes)
  let size=0
  try{
    for(;;){
      const {value,done}=await reader.read()
      if(done)break
      if(value.byteLength>maxBytes-size){
        void reader.cancel().catch(()=>{})
        return reply(413)
      }
      bytes.set(value,size)
      size+=value.byteLength
    }
    const json=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size))
    const input=command.safeParse(JSON.parse(json))
    return input.success?input.data:reply(400)
  }catch{return reply(400)}
  finally{reader.releaseLock()}
}

export async function GET(){
  if(!enabled)return reply(404)
  try{return reply(200,{user:await identity(await client())})}
  catch{return reply(503)}
}

export async function POST(request:Request){
  if(!enabled)return reply(404)
  if(request.headers.get('origin')!==site || new URL(request.url).origin!==site)return reply(403)
  if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return reply(415)
  const data=await readCommand(request)
  if(data instanceof Response)return data
  if(pilot && ['register','recover','login','password'].includes(data.op))return reply(403)
  try{
    if(data.op==='publications'){
      if(!pilot)return reply(404)
      const result=await guestClient().rpc('wm_publications',{section_key:data.section,skip_rows:data.offset})
      return result.error?reply(503):reply(200,{rows:result.data})
    }
    if(data.op==='publicFeed'){
      if(!pilot)return reply(404)
      return await activity(guestClient(),'',{kind:'feed',offset:data.offset},reply)
    }
    if(data.op==='googleStatus')return reply(200,{available:await googleEnabled()})
    if(data.op==='google' && !await googleEnabled())return reply(503)
    const db=await client()
    const callback=site+'/auth/callback'
    if(data.op==='google'){
      const result=await db.auth.signInWithOAuth({
        provider:'google',options:{redirectTo:callback,skipBrowserRedirect:true}
      })
      if(result.error || !result.data.url)return reply(503)
      const url=new URL(result.data.url)
      if(url.origin!==authOrigin || url.pathname!=='/auth/v1/authorize' ||
        url.searchParams.get('provider')!=='google' || url.searchParams.get('redirect_to')!==callback ||
        !url.searchParams.get('code_challenge') || url.searchParams.get('code_challenge_method')?.toLowerCase()!=='s256')return reply(503)
      return reply(200,{url:url.href})
    }
    if(data.op==='recover'){
      const {error}=await db.auth.resetPasswordForEmail(data.email,{redirectTo:callback+'?flow=reset'})
      return reply(error?429:200)
    }
    if(data.op==='register'){
      const {error}=await db.auth.signUp({email:data.email,password:data.password,
        options:{emailRedirectTo:callback,data:{display_name:data.displayName}}})
      return reply(error?400:200)
    }
    if(data.op==='login'){
      const {error}=await db.auth.signInWithPassword({email:data.email,password:data.password})
      return reply(error || !await identity(db)?401:200)
    }
    const user=await identity(db)
    if(!user || data.expected!==user.uid)return reply(401)
    if(data.op==='editor'){
      if(!pilot)return reply(404)
      const result=await db.rpc('wm_editor_desk',{command:data.command})
      if(result.error)return reply(result.error.code==='42501'?403:result.error.code==='40001'?409:400)
      return reply(200,result.data)
    }
    if(data.op==='pilot'){
      if(!pilot)return reply(404)
      const change=data.change
      const result=await db.rpc('wm_manage_pilot',{
        action:change.action,address:change.action==='list'?'':change.address
      })
      if(result.error)return reply(result.error.code==='42501'?403:400)
      return reply(200,{panel:result.data})
    }
    if(data.op==='activity')return await activity(db,user.uid,data.action,reply,pilot&&data.publish===true,pilot)
    if(data.op==='logout'){
      const {error}=await db.auth.signOut({scope:'local'})
      return reply(error?503:200)
    }
    if(data.op==='password'){
      const {error}=await db.auth.updateUser({password:data.password})
      return reply(error?400:200)
    }
    const table=db.from('wm_notes')
    const fields='id,place,date,body,version'
    if(data.op==='count'){
      const result=await table.select('id',{count:'exact',head:true}).eq('owner_id',user.uid)
      if(result.error || result.count===null)return reply(503)
      return reply(200,{count:result.count})
    }
    if(data.op==='list'){
      const query=table.select(fields).eq('owner_id',user.uid)
        .order('date',{ascending:false}).order('id',{ascending:true})
      // A validated date and UUID give a stable position even when dates repeat.
      if(data.after){
        const {date,id}=data.after
        query.or(`date.lt.${date},and(date.eq.${date},id.gt.${id})`)
      }
      const page=await query.limit(pageSize+1)
      if(page.error)throw page.error
      const notes=page.data.slice(0,pageSize)
      const last=notes.at(-1)
      const next=last&&page.data.length>pageSize?{date:last.date,id:last.id}:null
      return reply(200,{notes,next})
    }
    if(data.op==='create'){
      const row:NewNote={owner_id:user.uid,place:data.place,date:data.date,body:data.body}
      const result=await table.insert(row).select(fields).single()
      if(result.error)throw result.error
      return reply(201,{note:result.data})
    }
    const write=data.op==='delete'?table.delete():table.update({place:data.place,date:data.date,body:data.body})
    const result=await write.eq('owner_id',user.uid).eq('id',data.id).eq('version',data.version).select(fields).maybeSingle()
    if(result.error)throw result.error
    return result.data?reply(200,{note:result.data}):reply(409)
  }catch{return reply(503)}
}
