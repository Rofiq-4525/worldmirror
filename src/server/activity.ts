import {z} from 'zod'
import {registry} from '../../core/registry.js'
import type {Client} from './session'

const version=z.int().min(0).max(2147483646)
const known=(values:string[])=>z.string().refine(value=>values.includes(value))
const ids=(rows:{id:string}[])=>known(rows.map(row=>row.id))
const topic=ids(registry.cmTopics)
const edition=known(registry.wmBooks.map(row=>row.edition))
const publication=z.union([z.uuid(),ids(registry.cmSeed)])
const unique=<T extends z.ZodType<string>>(item:T,max=500)=>z.array(item).max(max).refine(list=>new Set(list).size===list.length)
const time=z.int().nonnegative()
const reading=z.strictObject({
  saved:unique(ids(registry.wmBooks)),pages:z.record(edition,z.int().min(0).max(2)),last:unique(edition)
})
const preferences=z.strictObject({
  authors:unique(z.union([ids(registry.cmPeople),z.uuid()])),
  topics:unique(topic,6),saved:unique(publication),likes:unique(publication)
})
const progress=z.strictObject({
  quiz:z.string(),started:z.boolean().optional(),saved:z.boolean().optional(),
  score:z.int().nonnegative().optional(),page:z.string(),done:unique(z.string()),time:time.optional(),
  attempts:z.array(z.strictObject({id:z.uuid(),quiz:z.string(),time,score:z.int().nonnegative(),
    answers:z.record(z.string(),z.int().min(0).max(2))})).max(25).optional()
})
const courses=z.record(ids(registry.wmCourses),progress).refine(value=>Object.entries(value).every(([id,p])=>{
  const row=registry.wmCourses.find(c=>c.id===id)
  if(!row || row.quiz!==p.quiz || !row.lessons.includes(p.page) ||
    p.done.some(lesson=>!row.lessons.includes(lesson)) || (p.score??0)>row.lessons.length)return false
  return !p.attempts || (new Set(p.attempts.map(a=>a.id)).size===p.attempts.length &&
    p.attempts.every(a=>a.quiz===row.quiz && a.score<=row.lessons.length &&
      Object.keys(a.answers).length===row.lessons.length && row.lessons.every(key=>Object.hasOwn(a.answers,key))))
}))
const schemas={reading,community:preferences,courses}
const section=z.enum(['reading','community','courses'])
const action=z.discriminatedUnion('kind',[
  z.strictObject({kind:z.literal('load'),section}),
  z.strictObject({kind:z.literal('save'),section,version,payload:z.unknown()}),
  z.strictObject({kind:z.literal('feed'),offset:z.int().nonnegative().max(1000000)}),
  z.strictObject({kind:z.literal('profile'),version,nickname:z.string().trim().min(1).max(50),
    bio:z.string().trim().max(240),interests:unique(topic,6)}),
  z.strictObject({kind:z.literal('post'),title:z.string().trim().max(160),body:z.string().trim().min(1).max(12000),topic}),
  z.strictObject({kind:z.literal('comment'),target:publication,body:z.string().trim().min(1).max(1600)})
])

type Reply=(status:number,value?:unknown)=>Response
const kinds={community:['cmPeople','cmTopics','cmSeed'],reading:['cmPeople','wmBooks'],courses:['wmBooks','wmCourses']}

export async function activity(db:Client,owner:string,raw:unknown,reply:Reply,publish=false,live=false){
  const visibility=publish?{published:true}:{}
  const parsed=action.safeParse(raw)
  if(!parsed.success)return reply(400)
  const input=parsed.data
  if(input.kind==='load'){
    // Production uses the same published files for visitors and signed-in members.
    if(live){
      const state=await db.from('wm_activity').select('version,payload').eq('owner_id',owner).eq('section',input.section).maybeSingle()
      if(state.error)return reply(503)
      const payload=state.data?schemas[input.section].parse(state.data.payload):null
      return reply(200,{catalog:{},payload,version:state.data?.version??0})
    }
    const [list,state]=await Promise.all([
      db.from('wm_catalog').select('kind,slot,content').in('kind',kinds[input.section]).order('slot'),
      db.from('wm_activity').select('version,payload').eq('owner_id',owner).eq('section',input.section).maybeSingle()
    ])
    if(list.error||state.error)return reply(503)
    const catalog:Record<string,unknown[]>={}
    for(const kind of kinds[input.section]){
      const rows=list.data.filter(row=>row.kind===kind)
      if(rows.length!==registry[kind as keyof typeof registry].length)return reply(503)
      catalog[kind]=rows.map(row=>row.content)
    }
    const payload=state.data?schemas[input.section].parse(state.data.payload):null
    return reply(200,{catalog,payload,version:state.data?.version??0})
  }
  if(input.kind==='feed'){
    // Bounded responses, including when all posts are long articles.
    const start=input.offset, size=32, end=start+size
    const [cards,posts,comments]=await Promise.all([
      db.from('wm_member_cards').select('owner_id,nickname,bio,interests,version').order('owner_id').range(start,end),
      db.from('wm_posts').select('id,owner_id,topic_id,title,body').order('created_at',{ascending:false}).order('id').range(start,end),
      db.from('wm_comments').select('id,owner_id,post_id,seed_id,body').order('created_at').order('id').range(start,end)
    ])
    if(cards.error||posts.error||comments.error)return reply(503)
    const next=[cards.data,posts.data,comments.data].some(rows=>rows.length>size)?end:null
    return reply(200,{cards:cards.data.slice(0,size),posts:posts.data.slice(0,size),comments:comments.data.slice(0,size),next})
  }
  if(input.kind==='post'||input.kind==='comment'){
    const result=input.kind==='post'
      ?await db.from('wm_posts').insert({...visibility,owner_id:owner,topic_id:input.topic,title:input.title,body:input.body}).select('id').single()
      :await db.from('wm_comments').insert({...visibility,owner_id:owner,body:input.body,
        [input.target.startsWith('post-')?'seed_id':'post_id']:input.target}).select('id').single()
    return result.error?reply(503):reply(201,{id:result.data.id})
  }
  const table=db.from(input.kind==='profile'?'wm_member_cards':'wm_activity')
  const key=input.kind==='save'?{owner_id:owner,section:input.section}:{owner_id:owner}
  let fields
  if(input.kind==='save'){
    const saved=schemas[input.section].safeParse(input.payload)
    if(!saved.success)return reply(400)
    fields={payload:saved.data}
  }else fields={...visibility,nickname:input.nickname,bio:input.bio,interests:input.interests}
  const result=await (input.version===0
    ?table.insert({...key,...fields})
    :table.update(fields).match(key).eq('version',input.version)).select('version').maybeSingle()
  if(result.error)return reply(result.error.code==='23505'?409:503)
  return result.data?reply(200,{version:result.data.version}):reply(409)
}
