import {useState} from 'react'
import {Button} from '../../components/Controls'
import {Lessons} from './Lessons'
import {Quiz} from './Quiz'
import {recordAttempt,type Course,type Progress,type Run} from './model'
import {css} from './styles'

type Props = {
  course:Course
  bookTitle?:string
  initial:Progress
  attempt?:Run
  stored:boolean
  persist(next:Progress):boolean
  remember(next:Run):void
  back():void
  begin():void
}

export function Learning({course,bookTitle,initial,attempt,stored,persist,remember,back,begin}:Props) {
  const [progress,setProgress] = useState(initial)
  const [run,setRun] = useState(attempt)
  const [savedLocally,setSavedLocally] = useState(stored)
  function update(next:Progress,scroll=true) {
    setProgress(next)
    setSavedLocally(persist(next))
    if (scroll) window.scrollTo(0,0)
  }
  function answer(next:Run) {
    if (!run) return
    setRun(next)
    remember(next)
    if (next.question===course.lessons.length) {
      update(recordAttempt(course,next,progress))
    } else if (next.question!==run.question) window.scrollTo(0,0)
  }
  return <>
    <div className="wnTools">
      <Button data-cs="back" onClick={back}>{run?'← Quiz':'← Courses'}</Button>
      <Button data-cs="save" aria-pressed={!!progress.saved}
        onClick={()=>update({...progress,saved:!progress.saved},false)}>{progress.saved?'Saved ✓':'Save'}</Button>
    </div>
    <h1>{course.title}</h1>
    <div className={css('csNote')}>
      {savedLocally?course.category+' · Sample '+(run?'quiz':'course'):'Session only'}
    </div>
    <div className={css('csBody')}>
      {run ? <Quiz course={course} run={run} change={answer} /> :
        <Lessons course={course} progress={progress} bookTitle={bookTitle} update={update} startQuiz={begin} />}
    </div>
  </>
}
