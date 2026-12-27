import {flushSync} from 'react-dom'
import {createRoot,type Root} from 'react-dom/client'
import {Catalog} from './Catalog'
import {Learning} from './Learning'
import {catalog,startQuiz,track,type Filters,type Progress,type Records,type Route,type Run} from './model'
import {css} from './styles'

export function createCourses() {
  let root:Root | undefined
  let records:Records
  let filters:Filters
  let run:Run | undefined
  const visits = new Set<string>()
  function clear() {
    root?.unmount()
    root=undefined
  }
  return {
    clear,
    reset(value:Records) {
      clear()
      visits.clear()
      records=value
      filters={tab:0,query:''}
      run=undefined
    },
    show(host:HTMLElement,route:Route) {
      const page=root=createRoot(host)
      const courses=catalog(route)
      const course=courses.find(item=>item.index===route.index)
      const key=route.quiz?'quiz':'study'
      document.title=(course?.title ?? (route.quiz?'Quiz':'Courses'))+' — WorldMirror'
      function open(index:number) {
        run=undefined
        visits.add(route.open(key+'/'+index))
      }
      function back() {
        if (visits.has(route.entryKey)) history.back()
        else route.open(key)
      }
      function content() {
        if (!course) return <Catalog courses={courses} records={records} route={route}
          filters={filters} remember={value=>{filters=value}} open={open} />
        const {index,book}=course
        function persist(next:Progress) {
          if (page!==root) return false
          records={...records,[index]:next}
          try { route.save(records);return true }
          catch { return false }
        }
        const prior=records[index] ?? {done:[],page:0}
        const initial=route.quiz ? prior : track(prior,prior.page)
        const stored=route.quiz || persist(initial)
        if (route.quiz && run?.index!==index) run=startQuiz(index)
        return <Learning course={course} initial={initial} stored={stored} persist={persist}
          attempt={route.quiz?run:undefined} remember={value=>{run=value}} back={back}
          bookTitle={route.titles?.[book]} begin={()=>{run=undefined;route.open('quiz/'+index)}} />
      }
      const view=content()
      flushSync(()=>page.render(<main className={'wNews lb '+css('cs')}>{view}</main>))
    }
  }
}
