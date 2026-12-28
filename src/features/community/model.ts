export type Post = {id:string, author:number, title?:string, body:string, topic:number}
export type PersonalProfile = {name:string, bio:string, interests:number[], photo?:string, cover?:string}
export type Data = {
  own: Post[]
  authors: number[]
  topics: number[]
  saved: string[]
  likes: string[]
  comments: Record<string,string[]>
  profile?: PersonalProfile
}
export type Route = {
  publicCommunity?:boolean
  guest?:boolean
  service?:CommunityService
  cmPeople: [string,string,string,string][]
  cmSeed: Post[]
  cmTopics: string[]
  entryKey: string
  id?: string
  showDialog(dialog:HTMLDialogElement):void
  close():void
  open(alias:string):string
  feed():void
  save(value:Data,patch:Partial<Data>):void
}
export type Filters = {type:number, tab:number, topic:number}
export type Origin = 'story' | 'profile' | 'feed'
export type Session = {
  data:Data
  filters:Filters
  groups:Map<string,number>
  origins:Map<string,Origin>
}
export type Panel = {kind:'edit'} | {kind:'write', article:boolean} |
  {kind:'comments', id:string} | {kind:'share', text:string}

export function toggle<T>(list:T[], value:T) {
  return list.includes(value) ? list.filter(x=>x!==value) : [...list,value]
}

export function selectPosts(items:Post[], data:Data, {type,tab,topic}:Filters) {
  const selected = items.filter(item=>{
    if (Boolean(item.title)!==Boolean(type)) return false
    if (tab===0) return item.author===3 || data.authors.includes(item.author)
    if (tab===3) return data.saved.includes(item.id)
    return tab!==2 || topic===-1 || topic===item.topic
  })
  if (tab===2 && topic===-1) {
    const priority = (post:Post) => Number(data.topics.includes(post.topic))
    selected.sort((a,b)=>priority(b)-priority(a))
  }
  return selected
}

export type CommunityService = {
  labels:Record<string,string[]>
  interests:Record<number,number[]>
  memberIds:string[]
  post(value:Post):Promise<Post>
  profile(value:PersonalProfile):Promise<void>
  comment(target:string,body:string):Promise<void>
}
