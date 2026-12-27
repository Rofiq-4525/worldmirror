import {z} from 'zod'
import {client,enabled,headers,identity,site} from '../../../server/session'
import type {NewNote,Note} from '../../../server/schema'

const email=z.email().max(254)
const password=z.string().min(10).max(128)
const expected=z.uuid()
const match={expected,id:z.uuid(),version:z.int().positive()}
const note={place:z.string().trim().min(1).max(150),date:z.iso.date().min(10).refine(d=>!d.startsWith('0000')),
  body:z.string().min(1).max(12000).refine(s=>!!s.trim())}
const command=z.discriminatedUnion('op',[
  z.strictObject({op:z.literal('register'),email,password,displayName:z.string().trim().min(1).max(60)}),
  z.strictObject({op:z.literal('login'),email,password:z.string().min(1).max(128)}),
  z.strictObject({op:z.literal('recover'),email}),
  z.strictObject({op:z.literal('password'),expected,password}),
  z.strictObject({op:z.literal('logout'),expected}),
  z.strictObject({op:z.literal('list'),expected}),
  z.strictObject({op:z.literal('create'),expected,...note}),
  z.strictObject({op:z.literal('update'),...match,...note}),
  z.strictObject({op:z.literal('delete'),...match})
])
const reply=(status:number,value:unknown={})=>Response.json(value,{status,headers})

export async function GET(){
  if(!enabled)return reply(404)
  try{return reply(200,{user:await identity(await client())})}
  catch{return reply(503)}
}

export async function POST(request:Request){
  if(!enabled)return reply(404)
  if(request.headers.get('origin')!==site || new URL(request.url).origin!==site)return reply(403)
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415)
  if(Number(request.headers.get('content-length'))>90000)return reply(413)
  const input=command.safeParse(await request.json().catch(()=>null))
  if(!input.success)return reply(400)
  const data=input.data
  try{
    const db=await client()
    const callback=site+'/auth/callback'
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
    if(data.op==='list'){
      const notes:Omit<Note,'owner_id'>[]=[]
      for(;;){
        const page=await db.from('wm_notes').select(fields).eq('owner_id',user.uid)
          .order('date',{ascending:false}).order('id').range(notes.length,notes.length+199)
        if(page.error)throw page.error
        notes.push(...page.data)
        if(page.data.length<200)return reply(200,{notes})
      }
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
