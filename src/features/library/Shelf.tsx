import {SampleShelf,sampleShelf} from './SampleShelf'
import {usePublications} from '../editorial/Publication'
import {CatalogSearch} from '../../components/CatalogSearch'
import {useState} from 'react'
import {Button} from '../../components/Controls'
import {Cover,css} from './Cover'
import {results,tabs,type Book,type Filters,type Reading,type Route} from './model'

type GridProps = {books:Book[],open(index:number):void}
function Grid({books,open}:GridProps) {
  return <div className={css('lbGrid')}>
    {books.map(book=><Button key={book.index} className={css('lbTile')}
      aria-label={book.title} data-read={book.index} onClick={()=>open(book.index)}>
      <Cover book={book} />
    </Button>)}
  </div>
}

type Props = GridProps & {
  samples:boolean
  reading:Reading
  initial:Filters
  remember(filters:Filters):void
  normalize:Route['normalize']
}

export function Shelf({books,samples,reading,initial,remember,normalize,open}:Props) {
  const [filters,setFilters] = useState(initial)
  const {kind,tab,query,choice} = filters
  const shelf=sampleShelf(samples,filters,normalize)
  const releases=usePublications('library')(doc=>Boolean(kind)===(doc.topic?.startsWith('Magazine · ')??false)
    &&tab!==4&&(!choice||doc.topic===choice||doc.byline===choice)&&normalize([doc.title,doc.byline,doc.topic].join(' ')).includes(normalize(query)))
  const {choices:original,visible,resume,heading,featured} = results(books,reading,filters,normalize)
  const choices=shelf.categories.length?[...new Set(['',...original,...shelf.categories])]:original
  function change(patch:Partial<Filters>,reset=false) {
    const next = {...filters,...(reset?{query:'',choice:''}:{}),...patch}
    setFilters(next)
    remember(next)
    if (reset) window.scrollTo(0,0)
  }
  return <main className="wNews lb">
    <div className="wnNav">
      <nav className="wnTone" aria-label="Publication type">
        {['E-books','Magazines'].map((label,i)=><Button key={i} data-kind={i}
          aria-pressed={kind===i} onClick={()=>change({kind:i},true)}>{label}</Button>)}
      </nav>
      <nav className="wnTopics" aria-label="Library">
        {tabs.map((label,i)=><Button key={i} data-shelf={i}
          aria-pressed={tab===i} onClick={()=>change({tab:i},true)}>{label}</Button>)}
      </nav>
    </div>
    <CatalogSearch label="Search library" placeholder="Search by title or author"
      value={query} onChange={query=>change({query})} />
    <div className={css('lbResults')}>
      {choices.length>0 && <div className="cmTags">
        {choices.map(value=><Button key={value} data-choice={value} aria-pressed={choice===value}
          onClick={()=>change({choice:value})}>{value||'All'}</Button>)}
      </div>}
      {resume.length>0 && <>
        <h2>Continue Reading</h2>
        {resume.map(book=><Button key={book.index} className={css('lbResume')}
          data-read={book.index} onClick={()=>open(book.index)}>
          <Cover book={book} />
          <span>{book.title}<small>{'Page '+(reading.pages[book.index]+1)+' of '+book.pages.length}</small></span>→
        </Button>)}
      </>}
      <h2>{shelf.count&&!query&&tab===0?(kind?'Magazines':'E-books'):heading}</h2>
      {releases.has&&<div className={css('lbGrid')}>{releases.view}</div>}
      {shelf.count>0&&<SampleShelf groups={shelf.groups}/>}
      {!visible.length ? releases.has||shelf.count?null: <div className="wnEmpty">
        {samples&&tab!==4?'No matching titles.':!books.length?'No books published yet.':tab===4?'Open a title and tap Save to keep it here.':'No matching titles.'}
      </div> : featured ? <>
        <Grid books={visible.slice(0,3)} open={open} />
        <h2>New Arrivals</h2>
        <Grid books={visible.slice(3)} open={open} />
      </> : <Grid books={visible} open={open} />}
      {books.length>0 && <div className={css('lbHint')}>Preview · Sample editions</div>}
    </div>
  </main>
}
