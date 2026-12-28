import {Fragment,createContext,useContext} from 'react'
import {Button} from '../../components/Controls'
import {Icon} from './Icon'
import {toggle,type Data,type Route,type Panel,type Post} from './model'

export type Actions = {
  data: Data
  route: Route
  save(patch:Partial<Data>, strict?:boolean):boolean
  author(id:number):void
  read(id:string):void
  topic(id:number):void
  share(item:Post):void
  open(panel:Panel):void
}
export const Context = createContext<Actions | null>(null)
export function useCommunity() {
  const actions = useContext(Context)
  if (!actions) throw Error('Missing Community context')
  return actions
}

export function Lines({text}:{text:string}) {
  return <>{text.split('\n').map((line,i)=><Fragment key={i}>{i>0 && <br />}{line}</Fragment>)}</>
}

export function Avatar({id,cover=false}:{id:number,cover?:boolean}) {
  const {data,route} = useCommunity()
  const src = id===3 && data.profile?.[cover?'cover':'photo']
  return <span className={(cover?'cmCover':'cmAvatar')+' a'+(id>=4?3:id)} role="img"
    aria-label={cover?'Cover photo':'Profile photo'}
    style={src?{backgroundImage:'url("'+src+'")',backgroundSize:'cover',backgroundPosition:'center'}:undefined}>
    {!src && !cover ? id===3?'Y':id>=4?route.cmPeople[id][0].slice(0,1):'' : ''}
  </span>
}

export function Follow({id}:{id:number}) {
  const {data,save} = useCommunity()
  if (id===3) return null
  const on = data.authors.includes(id)
  return <Button className="cmFollow" data-follow={id} aria-pressed={on}
    onClick={()=>save({authors:toggle(data.authors,id)})}>{on?'Following':'Follow'}</Button>
}

export function Write({article}:{article:boolean}) {
  const {open} = useCommunity()
  return <Button className="cmWrite" data-act="write" onClick={()=>open({kind:'write',article})}>
    <Icon name="write" />{article?'Write an article':'Write a post'}
  </Button>
}
