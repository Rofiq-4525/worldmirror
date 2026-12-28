type Row = [title:string, author:number, category:string, first:string, second:string, third:string]
export type Book = {
  index:number
  title:string
  writer:string
  author:number
  magazine:boolean
  category:string
  pages:string[]
}
export type Reading = {saved:number[], pages:Record<number,number>, last:number[]}
export type Filters = {kind:number, tab:number, query:string, choice:string}
export type Route = {
  index?:number
  entryKey:string
  samples:boolean
  books:(Row | undefined)[]
  people:string[][]
  normalize(value:string):string
  open(index:number):string
  shelf():void
  author(index:number):void
  save(reading:Reading):void
}

// Indices refer to registry slots. A missing edition must not shift other covers or bookmarks.
export function catalogue(route:Route) {
  const books:Book[] = []
  route.books.forEach((row,index)=>{
    if (!row) return
    const [title,author,category,...pages] = row
    const magazine = index>=6
    const writer = magazine ? 'বিশ্বদর্পন' : route.people[author][0]
    books.push({index,title,author,category,pages,magazine,writer})
  })
  return books
}

export const tabs = ['For You','Latest','Categories','Authors','My Library']

export function results(books:Book[], reading:Reading, filters:Filters, normalize:Route['normalize']) {
  const {kind,tab,choice,query} = filters
  const base = books.filter(book=>book.magazine===Boolean(kind))
  const facet = (book:Book)=>tab===2 ? book.category : book.writer
  const choices = tab===2 || tab===3 ? ['',...new Set(base.map(facet))] : []
  const term = normalize(query)
  let visible = base.filter(book=>
    (!choice || facet(book)===choice) && normalize(book.title+book.writer+book.category).includes(term))
  const byIndex = new Map(visible.map(book=>[book.index,book]))
  const ordered = (indices:number[])=>indices.flatMap(i=>byIndex.get(i) ?? [])
  const resume = !query && (tab===0 || tab===4) ? ordered(reading.last).slice(0,tab===4?6:1) : []
  if (tab===4) visible=ordered(reading.saved)
  if (tab===1 && !kind) visible.reverse()
  const heading = query ? 'Search results' : tab===4 ? 'Saved' : kind ? 'Magazines' :
    tab===0 ? 'Featured Books' : tabs[tab]
  return {choices,visible,resume,heading,featured:!kind && !tab && !query}
}

export function markPage(reading:Reading, index:number, page:number):Reading {
  return {...reading, last:[index,...reading.last.filter(i=>i!==index)], pages:{...reading.pages,[index]:page}}
}

export function finish(reading:Reading, index:number):Reading {
  const pages = {...reading.pages}
  delete pages[index]
  return {...reading, pages, last:reading.last.filter(i=>i!==index)}
}
