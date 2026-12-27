import {Button} from '../../components/Controls'
import {score,startQuiz,type Course,type Run} from './model'
import {css} from './styles'

type Props = {
  course:Course
  run:Run
  change(next:Run):void
}

export function Quiz({course,run,change}:Props) {
  const {question,answers} = run
  const total = course.lessons.length
  if (question===total) return <>
    <h2>{'Score · '+score(course,run)+' / '+total}</h2>
    <Button className={css('csMain')} data-cs="retry" onClick={()=>change(startQuiz(course.index))}>Try again</Button>
    <Button className={css('csLink')} data-nav={'study/'+course.index}>Review lessons →</Button>
  </>
  const [,,,prompt,choices,answer] = course.lessons[question]
  const picked = answers[question]
  const locked = picked!==undefined
  return <>
    <small>{'Question '+(question+1)+' of '+total}</small>
    <h2>{prompt}</h2>
    {choices.map((choice,i)=><Button key={i} className={css('csAnswer')} data-answer={i}
      disabled={locked} onClick={()=>change({...run,answers:[...answers,i]})}>
      {choice+(locked && answer===i?' ✓':picked===i?' ✗':'')}
    </Button>)}
    {locked && <>
      <p>{picked===answer?'সঠিক উত্তর।':'সঠিক উত্তর — '+choices[answer]}</p>
      <Button className={css('csMain')} data-cs="next" onClick={()=>change({...run,question:question+1})}>
        {question===total-1?'See score':'Next question →'}
      </Button>
    </>}
  </>
}
