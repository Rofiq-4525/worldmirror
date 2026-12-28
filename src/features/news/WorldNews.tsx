import {usePublications} from '../editorial/Publication'
import {useRef, useState, type CSSProperties} from 'react'
import {Button} from '../../components/Controls'
import {FilterSheet, type Sheet} from './FilterSheet'
import {QuickUpdates} from './QuickUpdates'
import {feed, type Brief, type Filters, type NewsRoute} from './model'

function Photo({index}: {index: number}) {
  const style = {'--x':index%3*50+'%', '--y':Math.floor(index/3)*50+'%'} as CSSProperties
  return <span className="wnImage" aria-hidden="true" style={style} />
}

export type Session = {filters: Filters, following: Set<string>, origin?: string}
type Props = {route: NewsRoute, session: Session, brief: Brief}

export function WorldNews({route,session,brief}: Props) {
  const [filters,setFilters] = useState(session.filters)
  const [following,setFollowing] = useState(session.following)
  const [quick,setQuick] = useState(brief)
  // A native close event can arrive after the next picker has opened.
  const sequence = useRef(0)
  const [sheet,setSheet] = useState<{mode: Sheet, id: number}>()
  const {country,topic,tone,tab} = filters
  const releases=usePublications('news')(doc=>doc.tone===(tone?'Negative':'Positive')&&(!country||country===doc.country)&&
    (!topic||topic===doc.topic)&&(tab!==4||following.has(doc.country||'')||following.has(doc.topic||'')))
  const countries = route.groups.flatMap(group=>group.countries)
  const lookup = (key:string) => countries.find(c=>c.key===key)

  function toggle(value:string) {
    const next = new Set(following)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    if(!route.save([...next])){
      window.alert('Could not save. Check storage or reload to see changes from another tab.')
      return
    }
    session.following = next
    setFollowing(next)
  }
  function change(patch: Partial<Filters>) {
    session.filters = {...filters,...patch}
    setFilters(session.filters)
    window.scrollTo(0,0)
  }
  function update(patch: Partial<Brief>) {
    Object.assign(brief,patch)
    setQuick({...brief})
  }
  function read(index:number) {
    session.origin = route.open(index)
  }

  const {index} = route
  const article = index === undefined ? undefined : route.stories[index]
  if (article && index !== undefined) {
    const [code,title,lead,body] = article
    const on = following.has(code)
    return <main className="wNews">
      <div className="wnTools">
        <Button id="wnBack" onClick={()=>route.back(session.origin===route.entryKey)}>← World News</Button>
        <Button id="wnFollow" aria-pressed={on} onClick={()=>toggle(code)}>
          {on?'Following ':'Follow '}{lookup(code)?.en || code}
        </Button>
      </div>
      <article className="wnArticle" lang="bn">
        <div className="wnDemo">নমুনা সংবাদ · কাল্পনিক ঘটনা ও ছবি</div>
        <h1>{title}</h1><Photo index={index} /><p>{lead}</p><p>{body}</p>
      </article>
    </main>
  }

  const items = feed(route,filters,following)
  const filtered = country || topic
  return <main className="wNews">
    <div className="wnNav">
      <nav className="wnTone" aria-label="News type">
        {['Positive News','Negative News'].map((label,i)=>
          <Button key={label} aria-pressed={tone===i} onClick={()=>change({tone:i})}>{label}</Button>)}
      </nav>
      <nav className="wnTopics" aria-label="News feed">
        {['For You','Latest','Country','Topic','Following'].map((label,i)=>{
          const mode = i===2 ? 'country' : i===3 ? 'topic' : undefined
          return <Button key={label} aria-pressed={tab===i || !!(mode && filters[mode])}
            aria-haspopup={mode ? 'dialog' : undefined}
            onClick={()=>mode ? setSheet({mode,id:++sequence.current}) : change({tab:i})}>{label}</Button>
        })}
      </nav>
      <div className="wnChips">
        {[country,topic].map((value,i)=>{
          const label = lookup(value)?.label || value
          return value && <Button key={i} data-clear={i} aria-label={'Remove '+label}
            onClick={()=>change(i===0?{country:''}:{topic:''})}>{label} <span>×</span></Button>
        })}
      </div>
    </div>
    {route.stories.some(Boolean) && <><QuickUpdates items={items} state={quick} update={update} read={read} />
    <div className="wnDemo">Demo · Sample stories and images</div></>}
    <section id="wnList" lang="bn">
      {releases.view}
      {items.length ? items.map(({index,story})=>
        <Button key={index} className="wnCard" data-story={index} onClick={()=>read(index)}>
          <strong>{story[1]}</strong><Photo index={index} />
        </Button>) : releases.has?null:<div className="wnEmpty" lang="en">
          {!route.stories.some(Boolean)?'No news published yet.':tab===4 && !following.size ? 'Follow a country or topic to see its stories here.' : 'No sample stories match this selection.'}
          <br /><Button onClick={()=>change(filtered ? {country:'',topic:''} : {tab:0})}>
            {filtered?'Clear filters':'Explore stories'}
          </Button>
        </div>}
    </section>
    {sheet && <FilterSheet key={sheet.id} mode={sheet.mode} route={route} filters={filters} following={following}
      toggle={toggle} change={change} dismiss={()=>setSheet(current=>current===sheet ? undefined : current)} />}
  </main>
}
