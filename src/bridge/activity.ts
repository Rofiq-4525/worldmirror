import {registry} from '../../core/registry.js'
import type {Data,Post,PersonalProfile,CommunityService} from '../features/community/model'

type Section='community'|'reading'|'courses'
type Transport=(op:string,fields:Record<string,unknown>)=>Promise<any>
type Catalog={cmSeed:Post[],cmPeople:[string,string,string,string][],cmTopics:string[]}
type Card={owner_id:string,nickname:string,bio:string,interests:string[],version:number}
type Entry={id:string,owner_id:string,topic_id:string,title:string,body:string}
type Comment={id:string,owner_id:string,post_id:string|null,seed_id:string|null,body:string}
type Preferences={authors:string[],topics:string[],likes:string[],saved:string[]}
type Queue={version:number,running:boolean,pending?:unknown,failed?:'conflict'|'network'}
type Status=(message:string,retry?:()=>void)=>void
function slot(rows:{id:string,legacy:number}[],id:string){
  const index=rows.find(row=>row.id===id)?.legacy
  if(index===undefined)throw Error('Unknown catalog entry')
  return index
}
const topicId=(index:number)=>registry.cmTopics.find(row=>row.legacy===index)!.id
const topicIndex=(id:string)=>slot(registry.cmTopics,id)
const permanent=(alias:string)=>registry.cmSeed.find(row=>row.alias===alias)?.id??alias
const short=(id:string)=>registry.cmSeed.find(row=>row.id===id)?.alias??id

export function createActivity(owner:string,remote:Transport,status:Status,publish=false){
  const request=(action:object)=>remote('activity',{expected:owner,action,...(publish?{publish:true}:{})})
  const queues=new Map<Section,Queue>()
  const tasks=new Map<Section,Promise<void>>()
  let memberIds:string[]=[]
  function pending(){return [...queues.values()].some(q=>q.running||q.pending!==undefined)}
  function report(){
    const all=[...queues.values()]
    if(all.some(q=>q.failed==='conflict'))status('Changes were not saved. Another session updated this section. Reload to see its version.')
    else if(all.some(q=>q.failed))status('Changes not saved. Check your connection.',retry)
    else status(pending()?'Saving…':'')
  }
  function retry(){
    for(const [key,q] of queues)if(q.failed==='network'){q.failed=undefined;void flush(key,q)}
  }
  async function flush(section:Section,q:Queue){
    if(q.running||q.failed)return
    q.running=true
    report()
    while(q.pending!==undefined){
      const payload=q.pending
      q.pending=undefined
      try{
        const result=await request({kind:'save',section,payload,version:q.version})
        q.version=result.version
      }catch(reason){
        q.pending??=payload
        q.failed=reason instanceof Error&&reason.name==='NoteConflict'?'conflict':'network'
        break
      }
    }
    q.running=false
    report()
  }
  function save(section:Section,payload:unknown){
    const q=queues.get(section)
    if(!q)throw Error('Load before saving')
    q.pending=payload
    void flush(section,q)
    if(q.failed)throw Error('Unsaved changes')
  }
  function preferences(data:Data):Preferences{
    return {authors:data.authors.map(i=>memberIds[i]),topics:data.topics.map(topicId),
      likes:data.likes.map(permanent),saved:data.saved.map(permanent)}
  }
  async function community(catalog:Catalog,prefs:Preferences|null,images:Pick<PersonalProfile,'photo'|'cover'>){
    const cards=new Map<string,Card>(), posts=new Map<string,Entry>(),comments=new Map<string,Comment>()
    let offset:number|null=0
    while(offset!==null){
      const part: {cards:Card[],posts:Entry[],comments:Comment[],next:number|null}=await request({kind:'feed',offset})
      for(const card of part.cards)cards.set(card.owner_id,card)
      for(const post of part.posts)posts.set(post.id,post)
      for(const comment of part.comments)comments.set(comment.id,comment)
      if(part.next!==null&&part.next<=offset)throw Error('Invalid feed page')
      offset=part.next
    }
    memberIds=[]
    for(const author of registry.cmPeople)memberIds[author.legacy]=author.id
    memberIds[3]=owner
    const people=[...catalog.cmPeople], interests:Record<number,number[]>={}
    const replies:Record<string,string[]>={}, labels:Record<string,string[]>={}
    function index(uid:string){
      const found=memberIds.indexOf(uid)
      if(found!==-1)return found
      const card=cards.get(uid)
      const id=memberIds.push(uid)-1
      people[id]=[card?.nickname||'Member','',card?.bio||'','']
      interests[id]=(card?.interests??[]).filter(t=>registry.cmTopics.some(r=>r.id===t)).map(topicIndex)
      return id
    }
    for(const uid of cards.keys())index(uid)
    const feed=Array.from(posts.values(),item=>({
      id:item.id,author:index(item.owner_id),topic:topicIndex(item.topic_id),title:item.title,body:item.body
    }))
    for(const item of comments.values()){
      const id=short(item.post_id??item.seed_id!)
      ;(replies[id]??=[]).push(item.body)
      ;(labels[id]??=[]).push(item.owner_id===owner?'You':people[index(item.owner_id)][0])
    }
    const mine=cards.get(owner)
    let version=mine?.version??0
    const data:Data={own:[],authors:prefs?prefs.authors.map(id=>memberIds.indexOf(id)).filter(i=>i>=0):publish?[]:[0,1],
      topics:prefs?.topics.map(topicIndex)??[],saved:prefs?.saved.map(short)??[],likes:prefs?.likes.map(short)??[],
      comments:replies,profile:{...images,name:mine?.nickname??'',bio:mine?.bio??'',
        interests:(mine?.interests??[]).filter(t=>registry.cmTopics.some(r=>r.id===t)).map(topicIndex)}}
    const service:CommunityService={
      labels,interests,memberIds,
      async post(item){
        const {id}=await request({kind:'post',title:item.title??'',topic:topicId(item.topic),body:item.body})
        return {...item,id}
      },
      async comment(target,body){await request({kind:'comment',target:permanent(target),body})},
      async profile(value){
        const result=await request({kind:'profile',nickname:value.name||'Member',bio:value.bio,
          interests:value.interests.map(topicId),version})
        version=result.version
      }
    }
    return {data,view:{cmPeople:people,cmSeed:[...feed,...catalog.cmSeed],service}}
  }
  return {
    pending,community,preferences,save,
    ensure(section:Section,initialize:(raw:unknown,payload:unknown)=>Promise<void>){
      const active=tasks.get(section)
      if(active)return active
      const task=request({kind:'load',section}).then(async result=>{
        await initialize(result.catalog,result.payload)
        queues.set(section,{version:result.version,running:false})
      }).catch(error=>{tasks.delete(section);throw error})
      tasks.set(section,task)
      return task
    }
  }
}
