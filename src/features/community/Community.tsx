import {usePublications} from '../editorial/Publication'
import {useEffect,useRef,useState} from 'react'
import {Button} from '../../components/Controls'
import {Forms} from './Forms'
import {Profile} from './Profile'
import {PostCard} from './PostCard'
import {Avatar,Context,Write} from './shared'
import {selectPosts,toggle,type Data,type Filters,type Origin,type Panel,type Post,type Route,type Session} from './model'

type Props = {
  route:Route
  session:Session
  profile:number|null
  origin?:Origin
  current():boolean
}

export function Community({route,session,profile,origin,current}:Props) {
  const [data,setData] = useState(session.data)
  const [filters,setFilters] = useState(session.filters)
  const [group,setGroup] = useState(session.groups.get(route.entryKey)||0)
  const [message,setMessage] = useState('')
  const [sheet,setSheet] = useState<{key:number,panel:Panel}>()
  const serial = useRef(0)
  const timer = useRef<number>(undefined)
  useEffect(()=>()=>window.clearTimeout(timer.current),[])
  const items = [...data.own,...route.cmSeed]
  const story = items.find(x=>x.id===route.id)
  const {type,tab,topic:filter} = filters
  const selected = selectPosts(items,data,filters)
  const releases=usePublications('community')(doc=>tab===1&&type===0)
  const followed = data.topics.includes(filter)

  function tell(text:string) {
    window.clearTimeout(timer.current)
    setMessage(text)
    timer.current=window.setTimeout(()=>setMessage(''),2400)
  }
  function save(patch:Partial<Data>,strict=false) {
    if (!current()) return false
    const next = {...session.data,...patch}
    try { route.save(next,patch) }
    catch {
      if (strict) return false
      tell('Changes are temporary in this browser.')
    }
    session.data=next
    setData(next)
    return true
  }
  function change(patch:Partial<Filters>) {
    session.filters={...filters,...patch}
    if (story || profile!==null) route.feed()
    else {
      setFilters(session.filters)
      window.scrollTo(0,0)
    }
  }
  function visit(alias:string,source:Origin) {
    session.origins.set(route.open(alias),source)
  }
  function open(panel:Panel) {
    setSheet({key:++serial.current,panel})
  }
  function add(item:Post) {
    save({own:[item,...data.own]})
    route.close()
    if (profile!==3) change({tab:0})
  }
  async function share(item:Post) {
    const name=item.author===3?data.profile?.name||'Member':route.cmPeople[item.author][0]
    const text = name+' · WorldMirror\n'+(item.title?item.title+'\n':'')+item.body
    const request = serial.current
    try {
      await navigator.clipboard.writeText(text)
      if (current()) tell('Copied for sharing')
    } catch {
      if (current() && request===serial.current) open({kind:'share',text})
    }
  }
  const topic = (index:number)=>change({tab:2,topic:index})
  const author = (index:number)=>visit('profile-'+index,story?'story':'feed')
  const read = (id:string)=>visit(id,profile!==null?'profile':'feed')
  return <Context.Provider value={{data,route,save,topic,author,read,open,share}}>
    <main className="wNews cm">
      {story || profile!==null ? <Button className="cmBack"
        onClick={()=>session.origins.has(route.entryKey) ? history.back() : route.feed()}>
        {'← '+(origin==='profile'?'Profile':origin==='story'?'Back':'Community')}
      </Button> : <>
        <div className="wnNav">
          <nav aria-label="Content" className="wnTone">
            {['Posts','Articles'].map((label,i)=><Button key={i} data-type={i}
              aria-pressed={type===i} onClick={()=>change({type:i})}>{label}</Button>)}
          </nav>
          <nav className="wnTopics" aria-label="Community feed">
            {['Following','Explore','Topics','Saved'].map((label,i)=><Button key={i} data-tab={i}
              aria-pressed={tab===i} onClick={()=>change({tab:i,topic:-1})}>{label}</Button>)}
          </nav>
        </div>
        <div className="cmCompose">
          <Button data-author="3" aria-label="My profile" onClick={()=>author(3)}><Avatar id={3} /></Button>
          <Write article={!!type} />
        </div>
      </>}
      <div className="cmFeed">
        {profile!==null ? <Profile id={profile} items={items} group={group}
          select={i=>{session.groups.set(route.entryKey,i);setGroup(i)}} /> :
          story ? <PostCard item={story} full /> : <>
            {tab===2 && <>
              <div className="cmTags">{['All',...route.cmTopics].map((label,i)=>
                <Button key={i} data-topic={i-1} aria-pressed={filter===i-1}
                  onClick={()=>topic(i-1)}>{label}</Button>)}</div>
              {filter>=0 && <Button className="cmTopicFollow" data-act="topicFollow"
                onClick={()=>save({topics:toggle(data.topics,filter)})}>
                {followed?'Unfollow ':'Follow '}{route.cmTopics[filter]}
              </Button>}
            </>}
            {releases.view}
      {selected.length ? selected.map(item=><PostCard key={item.id} item={item} />) : releases.has?null:
              <div className="wnEmpty">
                {tab===3?'Nothing saved here yet.':tab===0?'Follow an author to see their writing here.':tab===1?(type?'No articles published yet.':'No posts published yet.'):'No entries for this topic yet.'}
                <br /><Button data-tab="1" onClick={()=>change({tab:1,topic:-1})}>Explore</Button>
              </div>}
          </>}
      </div>
      {sheet && <Forms key={sheet.key} panel={sheet.panel} add={add}
        dismiss={()=>setSheet(active=>active===sheet?undefined:active)} />}
      <div role="status" className="cmMsg">{message}</div>
    </main>
  </Context.Provider>
}
