export type Lesson = [title:string, text:string, practice:string, question:string, options:string[], correct:number]
type CourseRow = [book:number, title:string, category:string, ...lessons:Lesson[]]
type Identity = {cover?:string, quiz:string, lessons:string[]}
export type Course = {
  index:number
  book:number
  title:string
  category:string
  lessons:Lesson[]
  identity:Identity
}
type Attempt = {id:string, quiz:string, score:number, time:number, answers:Record<string,number>}
export type Progress = {
  done:number[]
  page:number
  started?:boolean
  time?:number
  saved?:boolean
  score?:number
  attempts?:Attempt[]
}
export type Records = Record<number,Progress>
export type Run = {index:number, question:number, answers:number[]}
export type Filters = {tab:number,query:string}
export type Route = {
  quiz:boolean
  index?:number
  entryKey:string
  rows:(CourseRow|undefined)[]
  registry:Identity[]
  titles?:(string|undefined)[]
  normalize(text:string):string
  open(path:string):string
  save(value:Records):void
}

export function catalog(route:Route) {
  // Registry slots remain stable even when a catalogue row is missing.
  return route.rows.flatMap((row,index)=>{
    if (!row) return []
    const [book,title,category,...lessons] = row
    return [{index,book,title,category,lessons,identity:route.registry[index]}]
  })
}

export function track(state:Progress, page:number):Progress {
  return {...state,page,started:true,time:Date.now()}
}

export function startQuiz(index:number):Run {
  return {index,question:0,answers:[]}
}

export function score(course:Course, run:Run) {
  return course.lessons.filter((lesson,i)=>run.answers[i]===lesson[5]).length
}

export function recordAttempt(course:Course, run:Run, state:Progress):Progress {
  const {quiz,lessons} = course.identity
  const result = score(course,run)
  const answers = Object.fromEntries(lessons.map((id,i)=>[id,run.answers[i]]))
  const attempt = {id:crypto.randomUUID(), quiz, score:result, time:Date.now(), answers}
  return {...state,score:Math.max(state.score??0,result),attempts:[...(state.attempts??[]),attempt]}
}
