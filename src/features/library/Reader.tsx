import {Fragment,useState} from 'react'
import {Button} from '../../components/Controls'
import {Cover,css} from './Cover'
import {finish,markPage,type Book,type Reading} from './model'

type Props = {
  book:Book
  initial:Reading
  stored:boolean
  persist(next:Reading):boolean
  back():void
  author(index:number):void
}

export function Reader({book,initial,stored,persist,back,author}:Props) {
  const [reading,setReading] = useState(initial)
  const [local,setLocal] = useState(stored)
  const {index,pages} = book
  const page = reading.pages[index]
  const last = page===pages.length-1
  const saved = reading.saved.includes(index)
  function update(next:Reading) {
    setReading(next)
    setLocal(persist(next))
  }
  function toggle() {
    const ids = saved ? reading.saved.filter(i=>i!==index) : [index,...reading.saved]
    update({...reading,saved:ids})
  }
  function turn(step:number) {
    if (last && step===1) {
      persist(finish(reading,index))
      back()
      return
    }
    update(markPage(reading,index,page+step))
    window.scrollTo(0,0)
  }
  return <main className="wNews lb">
    <div className="wnTools">
      <Button id="lbBack" onClick={back}>← Library</Button>
      <Button id="lbSave" aria-pressed={saved} onClick={toggle}>{saved?'Saved ✓':'Save'}</Button>
    </div>
    <div className={css('lbIntro')}>
      <Cover book={book} />
      <div>
        <small>{book.category}</small><h1>{book.title}</h1>
        <Button id="lbWriter" onClick={()=>book.magazine?back():author(book.author)}>{book.writer}</Button>
      </div>
    </div>
    <div className={css('lbHint')}>{local ? 'Sample edition · Page '+(page+1)+' of '+pages.length : 'Session only'}</div>
    <article className={css('lbText')} lang="bn">{pages[page].split('\n').map((line,i)=>
      <Fragment key={i}>{i>0 && <br />}{line}</Fragment>)}</article>
    <div className={css('lbTurn')}>
      <Button disabled={!page} onClick={()=>turn(-1)}>← Previous</Button>
      <Button onClick={()=>turn(1)}>{last?'Finish':'Next →'}</Button>
    </div>
  </main>
}
