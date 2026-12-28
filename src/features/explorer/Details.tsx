import {usePublications} from '../editorial/Publication'
import {useRef,useState} from 'react'
import {flushSync} from 'react-dom'
import {createRoot,type Root} from 'react-dom/client'

type Show=(dialog:HTMLDialogElement)=>void
type Story={name:string,title:string,paras:string[],pics:string[][]}
type Facts=[string,number,number,string,string[],string]
type Money=Record<string,[string,string[][]]>
type People=Record<string,string[]>
type Details={key:string,label:string,info?:Facts,book:Money,groups?:string[][],people:People,story?:Story,show:Show}

function Link({url,text}:{url?:string,text:string}){
 return url?<a href={url} target="_blank" rel="noopener noreferrer">{text}</a>:<span>{text}</span>
}
function Gallery({story,show}:{story:Story,show:Show}){
 const ref=useRef<HTMLDialogElement>(null)
 const [pic,setPic]=useState<string[]>([])
 const [place,caption,author,url,license,link,src]=pic
 return <>
   <section><h2>Gallery</h2><div className="landPhotos">{story.pics.map((p,i)=>
     <button type="button" key={i} onClick={()=>{flushSync(()=>setPic(p));show(ref.current!)}}>
       <img alt="" loading="lazy" decoding="async" src={p[6]}/>{p[0]}
     </button>)}</div></section>
   <article><small>{story.name}</small><h2>{story.title}</h2>{story.paras.map((p,i)=><p key={i}>{p}</p>)}</article>
   <dialog ref={ref} className="landViewer" aria-label="Photo" onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
     <button type="button" aria-label="Close" onClick={()=>ref.current?.close()}>×</button>
     <img alt={caption||''} src={src}/>
     {src&&<div>{place} · {caption}<small><Link url={url} text={author}/> · <Link url={link} text={license}/> · Resized</small></div>}
   </dialog>
 </>
}

function Leaders({data}:{data:Details}){
 const {people,groups,show}=data
 const ref=useRef<HTMLDialogElement>(null)
 const [[id,role],setDetail]=useState(['',''])
 const [name,file,photo,credit,license,url]=people[id]||[]
 return <>
   {groups?.map((group,i)=>{
     const label=i?'Head of government':'Head of state'
     return <div className="civicSide" key={i}>
       {!group.length&&<div className="civicPerson"><span><small>{label}</small><b>{data.key==='HT'?'Vacant':'Congress of State'}</b></span></div>}
       {group.map(key=>{
         const [title,,src]=people[key]
         const image=src?<img src={src} alt=""/>:null
         return <button type="button" key={key} className="civicPerson" onClick={()=>{
           flushSync(()=>setDetail([key,label]));show(ref.current!)
         }}>
           {key==='Q6761049'?<span className="leviPhoto">{image}</span>:image}
           <span><small>{label}</small><b>{title}</b></span>
         </button>
       })}
     </div>
   })}
   <dialog ref={ref} className="civicDialog" aria-label="Leadership" onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
     {id&&<>
       <button type="button" aria-label="Close" onClick={()=>ref.current?.close()}>×</button>
       {photo&&<img alt={name} src={photo}/>}
       <small>{role} · {data.label}</small>
       <Link url={'https://www.wikidata.org/wiki/'+id} text={name}/>
       <small>Data collected on 21 December 2026</small>
       {photo&&<>
         <Link text={'Image source · '+(credit||'Wikimedia Commons')} url={file.startsWith('https:')?file:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file)}/>
         {url?<Link url={url} text={license+' · Resized'}/>:<small>{license} · Resized</small>}
       </>}
     </>}
   </dialog>
 </>
}

// Country facts: mledoze/countries, CLDR and World Bank. Keep each specimen's source and licence.
function Profile({data,info}:{data:Details,info:Facts}){
 const releases=usePublications('country')(doc=>doc.place===data.key)
 const currentFacts=releases.first
 const capital=currentFacts?.capital||info[0],language=currentFacts?.language||info[3],phone=currentFacts?.phone||info[5]
 const area=Number(currentFacts?.area)||info[1],population=Number(currentFacts?.population)||info[2],currencies=info[4]
 const {book,show}=data
 const format=new Intl.NumberFormat('en-US',{maximumFractionDigits:3}).format
 const currency=(code:string)=>book[code][0]+' ('+code+')'
 const photos=currencies.flatMap(code=>book[code][1].map(pic=>[code,...pic]))
 const [more,expand]=useState(false)
 const [current,select]=useState(-1)
 const ref=useRef<HTMLDialogElement>(null)
 const [code,src,link,author,license,url,description]=photos[current]||[]
 function open(i:number){
   if(!photos.length)return
   flushSync(()=>select((i+photos.length)%photos.length))
   if(!ref.current?.open)show(ref.current!)
 }
 return <>
   <h2>{'Overview '+data.label}</h2>
   <dl>
     <div><dt>Capital</dt><dd>{capital}</dd></div>
     <div><dt>Area</dt><dd>{format(area)+' km²'}</dd></div>
     <div><dt>Population {!currentFacts?.population&&<small>{data.key==='VA'?'(2024)':'(2025)'}</small>}</dt><dd>{format(population)+' people'}</dd></div>
     <div><dt>Main language</dt><dd>{language}</dd></div>
     <div><dt>Currency</dt><dd>{currencies.map(currency).join(' · ')}</dd></div>
     <div><dt>Calling code</dt><dd>{phone}</dd></div>
   </dl>
   {releases.view}
   <section><h2 className={photos.length>2?'currencyHeading':undefined}>Currency gallery{photos.length>2&&
     <button type="button" className="currencyMore" aria-expanded={more} onClick={()=>expand(!more)}>{more?'Less':'More'}</button>}</h2>
     <div className="moneyPhotos">{photos.slice(0,more?photos.length:2).map(([key,image,,,,,caption],i)=>
       <button type="button" key={i} onClick={()=>open(i)}>
         <img alt={book[key][0]+' · '+(caption||'Sample '+(i+1))} src={image} decoding="async"/>
         {currencies.length>1&&<small>{key}</small>}
       </button>)}</div>
   </section>
   <dialog ref={ref} className="cashView" aria-label="Currency gallery" onKeyDown={e=>{
     if(e.key==='ArrowRight')open(current+1)
     if(e.key==='ArrowLeft')open(current-1)
   }} onClick={e=>{
     const r=e.currentTarget.getBoundingClientRect()
     if(e.target===e.currentTarget&&e.clientX>=0&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))e.currentTarget.close()
   }}>
     <div className="moneyTop"><span>{code&&currency(code)}</span><button type="button" aria-label="Close" onClick={()=>ref.current?.close()}>×</button></div>
     <img alt={description||(code?currency(code):'')} src={src}/>
     <div className="moneyNav"><button type="button" aria-label="Previous image" onClick={()=>open(current-1)}>‹</button>
       <span aria-live="polite">{current+1} / {photos.length}</span>
       <button type="button" aria-label="Next image" onClick={()=>open(current+1)}>›</button></div>
     <div className="moneyCredit">{description&&<><span>{description}</span><br/></>}
       <Link text={author} url={link}/>{license&&<><span> · </span><Link text={license} url={url}/></>}<span> · Resized</span>
     </div>
   </dialog>
 </>
}

export function createDetails(){
 const mounted=new Map<HTMLElement,Root>()
 function clear(){
   mounted.forEach((root,node)=>{root.unmount();node.remove()})
   mounted.clear()
 }
 function show(host:HTMLElement,data:Details){
   clear()
   function attach(name:string,content:React.ReactNode,after=false){
     const node=document.createElement(after?'div':'section')
     node.className=name
     if(name==='civicPair')node.setAttribute('aria-label','Head of state and government')
     if(after)host.after(node)
     else host.before(node)
     const root=createRoot(node)
     mounted.set(node,root)
     flushSync(()=>root.render(content))
   }
   if(data.groups)attach('civicPair',<Leaders data={data}/>)
   if(data.info)attach('countryProfile',<Profile data={data} info={data.info}/>)
   if(data.story)attach('continentExtra',<Gallery story={data.story} show={data.show}/>,true)
 }
 return {clear,show}
}
