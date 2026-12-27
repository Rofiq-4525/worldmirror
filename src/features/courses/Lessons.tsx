import {Button} from '../../components/Controls'
import {track,type Course,type Progress} from './model'
import {css} from './styles'

type Props = {
  course:Course
  progress:Progress
  bookTitle?:string
  update(next:Progress):void
  startQuiz():void
}

export function Lessons({course,progress,bookTitle,update,startQuiz}:Props) {
  const {page,done} = progress
  const {lessons,book} = course
  const [title,body,task] = lessons[page]
  const next = lessons.findIndex((_,i)=>i!==page && !done.includes(i))
  function complete() {
    const completed = done.includes(page) ? done : [...done,page]
    const state = {...progress,done:completed}
    if (next<0) {
      update(state)
      startQuiz()
    } else update(track(state,next))
  }
  return <>
    <div className="cmTags">
      {lessons.map((_,i)=><Button key={i} data-lesson={i} aria-pressed={page===i}
        onClick={()=>update(track(progress,i))}>{'Lesson '+(i+1)+(done.includes(i)?' ✓':'')}</Button>)}
    </div>
    <h2>{title}</h2><p>{body}</p>
    <div className={css('csTask')}><small>Practice</small><p>{task}</p></div>
    <Button className={css('csMain')} data-cs="complete" onClick={complete}>
      {next<0?'Finish & take quiz':'Complete & continue →'}
    </Button>
    {bookTitle && <Button className={css('csLink')} data-nav={'library/'+book}>{'Library · '+bookTitle+' →'}</Button>}
  </>
}
