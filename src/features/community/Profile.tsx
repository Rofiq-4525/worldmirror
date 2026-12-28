import {useLayoutEffect} from 'react'
import {Button} from '../../components/Controls'
import {Avatar,Follow,Lines,Write,useCommunity} from './shared'
import {PostCard} from './PostCard'
import type {Post} from './model'
import styles from './Profile.module.css'

const css = (key:string) => key+' '+styles[key]
type Props = {id:number, items:Post[], group:number, select(index:number):void}

export function Profile({id,items,group,select}:Props) {
  const {route,data,open,topic} = useCommunity()
  const own = id===3
  const [person,role,description] = route.cmPeople[id]
  const name = own ? data.profile?.name || 'You' : person
  const bio = own ? data.profile?.bio : description
  const interests = [[0,3,5],[1,4,5],[2,5,3],data.profile?.interests || []][id]??route.service?.interests[id]??[]
  const posts = items.filter(x=>x.author===id && !x.title)
  const articles = items.filter(x=>x.author===id && x.title)
  const visible = group ? articles : posts
  useLayoutEffect(()=>{document.title=name+' — WorldMirror'},[name])
  return <>
    <section className={css('cmHero')}>
      <Avatar id={id} cover />
      <div className={css('cmInfo')}>
        <div className={css('cmIdentity')}>
          <Avatar id={id} />
          {own ? <Button className="cmFollow" data-act="edit" onClick={()=>open({kind:'edit'})}>
            Edit profile
          </Button> : <Follow id={id} />}
        </div>
        <h1>{name}{role && <small>{role}</small>}</h1>
        {bio && <p><Lines text={bio} /></p>}
        {interests.length>0 && <><h3>Interests</h3><div className="cmTags">
          {interests.map(i=><Button key={i} data-topic={i} onClick={()=>topic(i)}>{route.cmTopics[i]}</Button>)}
        </div></>}
      </div>
      <nav aria-label="Profile content">
        {['Posts · '+posts.length,'Articles · '+articles.length].map((title,i)=>
          <Button key={i} data-group={i} aria-pressed={i===group} onClick={()=>select(i)}>{title}</Button>)}
      </nav>
    </section>
    {own && <Write article={!!group} />}
    {visible.length ? visible.map(item=><PostCard key={item.id} item={item} profile />)
      : <div className="wnEmpty">No {group?'articles':'posts'} yet.</div>}
  </>
}
