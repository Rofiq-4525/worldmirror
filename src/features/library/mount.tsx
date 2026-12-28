import {flushSync} from 'react-dom'
import {createRoot,type Root} from 'react-dom/client'
import {Reader} from './Reader'
import {Shelf} from './Shelf'
import {catalogue,markPage,type Filters,type Reading,type Route} from './model'

export function createLibrary() {
  let root:Root | undefined
  let filters:Filters
  let reading:Reading
  const visits = new Set<string>()
  function clear() {
    root?.unmount()
    root=undefined
  }
  return {
    clear,
    reset(value:Reading) {
      clear()
      visits.clear()
      filters={kind:0,tab:0,choice:'',query:''}
      reading=value
    },
    show(host:HTMLElement,route:Route) {
      const books=catalogue(route)
      const book=books.find(item=>item.index===route.index)
      const page=root=createRoot(host)
      function persist(next:Reading) {
        if (page!==root) return false
        reading=next
        try { route.save(next);return true }
        catch { return false }
      }
      if (book) {
        document.title=book.title+' — WorldMirror'
        const stored=persist(markPage(reading,book.index,reading.pages[book.index]??0))
        const back=()=>visits.has(route.entryKey)?history.back():route.shelf()
        flushSync(()=>page.render(<Reader book={book} initial={reading} stored={stored}
          persist={persist} back={back} author={route.author} />))
      } else {
        document.title='Library — WorldMirror'
        flushSync(()=>page.render(<Shelf samples={route.samples} books={books} initial={filters} reading={reading}
          normalize={route.normalize} remember={next=>{filters=next}}
          open={index=>visits.add(route.open(index))} />))
      }
    }
  }
}
