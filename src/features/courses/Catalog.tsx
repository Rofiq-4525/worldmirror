import {usePublications} from '../editorial/Publication'
import {useState,type CSSProperties} from 'react'
import {Button} from '../../components/Controls'
import {CatalogSearch} from '../../components/CatalogSearch'
import {css} from './styles'
import type {Course,Filters,Progress,Records,Route} from './model'

type TileProps = {course:Course, quiz:boolean, progress?:Progress, open(index:number):void}
function Tile({course,quiz,progress,open}:TileProps) {
  const {book,category,index,title,lessons} = course
  const total = lessons.length
  const done = progress?.done.length??0
  const caption = quiz
    ? progress?.score==null ? total+' questions' : 'Best score · '+progress.score+'/'+total
    : !progress?.started ? total+' lessons · 1 quiz' : done===total ? 'Completed' : done+' of '+total+' lessons'
  const style = {'--x':book%3*50+'%', '--y':Math.floor(book/3)*50+'%'} as CSSProperties
  return <Button className={css('csTile')} data-course={index} onClick={()=>open(index)}>
    <span aria-hidden="true" className={css('csPic')}>{
      course.identity.cover ? <img src={'/courses/'+course.identity.cover+'.webp'} alt="" loading="lazy"/> :
        <span className="lbArt" style={style} />
    }</span>
    <span className={css('csCaption')}><small>{category}</small><b>{title}</b><em>{caption}</em></span>
  </Button>
}

type Props = {
  courses:Course[]
  route:Route
  records:Records
  filters:Filters
  remember(value:Filters):void
  open(index:number):void
}

const tabs = ['Explore','My Courses','Saved']
export function Catalog({courses,route,records,filters,remember,open}:Props) {
  const [{tab,query},setFilters] = useState(filters)
  const {quiz,normalize} = route
  function change(value:Filters) {
    remember(value)
    setFilters(value)
  }
  function select(index:number) {
    change({tab:index,query:''})
    window.scrollTo(0,0)
  }
  const term = normalize(query)
  const releases=usePublications('courses')(doc=>!quiz&&tab===0&&normalize(doc.title+' '+(doc.topic||'')).includes(term))
  const visible = courses.filter(({index,title,category})=>{
    const state = records[index]
    if (tab===1 && !state?.started && !(quiz && state?.score!=null)) return false
    if (tab===2 && !state?.saved) return false
    return normalize(title+' '+category).includes(term)
  })
  const featured = !quiz && tab===0 && !query
  const active = featured && visible.filter(({index,lessons})=>{
    const state = records[index]
    return state?.started && state.done.length<lessons.length
  }).sort((a,b)=>(records[b.index].time??0)-(records[a.index].time??0))[0]
  const tile = (course:Course)=><Tile key={course.index} course={course} quiz={quiz}
    progress={records[course.index]} open={open} />
  return <>
    <div className="wnNav">
      <nav className="wnTone" aria-label="Learning">
        {['Courses','Quiz'].map((name,i)=><Button key={name} data-mode={i}
          aria-pressed={Boolean(i)===quiz} onClick={()=>{
            if (Boolean(i)===quiz) return
            remember({tab:0,query:''})
            route.open(i?'quiz':'study')
          }}>{name}</Button>)}
      </nav>
      <nav className="wnTopics" aria-label="Course feed">
        {tabs.map((name,i)=><Button key={name} data-tab={i} aria-pressed={i===tab}
          onClick={()=>select(i)}>{name}</Button>)}
      </nav>
    </div>
    <CatalogSearch value={query} label="Search courses" placeholder="Search courses or topics"
      onChange={query=>change({tab,query})} />
    <div className="csList">
      {active && <>
        <h2>Continue Learning</h2>
        <Button className={css('csContinue')} data-course={active.index} onClick={()=>open(active.index)}>
          {active.title} <span>{'Lesson '+(records[active.index].page+1)+' →'}</span>
        </Button>
      </>}
      {releases.view}
      {visible.length ? <>
        <h2>{query?'Search results':tab?tabs[tab]:quiz?'Practice Quizzes':'Featured Course'}</h2>
        {featured && <><div className={css('csHero')}>{tile(visible[0])}</div><h2>More Courses</h2></>}
        <div className={css('csGrid')}>{visible.slice(featured?1:0).map(tile)}</div>
      </> : releases.has?null:<div className="wnEmpty">
        {!courses.length?'No courses published yet.':query?'No matching courses.':tab===1?'Start a lesson to see it here.':'Save a course to find it here.'}
        <br /><Button data-tab="0" onClick={()=>select(0)}>Explore courses</Button>
      </div>}
    </div>
    {courses.length>0 && <p className={css('csNote')}>Preview · Sample lessons and quizzes</p>}
  </>
}
