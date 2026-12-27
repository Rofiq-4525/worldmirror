import type {CSSProperties} from 'react'
import type {Book} from './model'
import styles from './Library.module.css'

export const css = (key:string)=>key+' '+styles[key]

export function Cover({book}:{book:Book}) {
  const {index} = book
  const style = {'--x':index%3*50+'%', '--y':Math.floor(index/3)*50+'%',
    '--ink':index%2?'#392e24':'#fff9e9'} as CSSProperties
  return <span className="lbArt" style={style}>
    <span lang="bn">{book.magazine ? book.writer : book.title}</span>
  </span>
}
