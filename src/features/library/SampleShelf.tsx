import {useState} from 'react'
import editions from './samples.json'
import {css} from './Cover'
import type {Filters} from './model'

type Edition=typeof editions[number]
const yearText=(year:number)=>String(year).replace(/[0-9]/g,n=>'০১২৩৪৫৬৭৮৯'[Number(n)])

export function sampleShelf(enabled:boolean,{kind,tab,choice,query}:Filters,normalize:(text:string)=>string){
  const list=enabled&&tab!==4&&tab!==3?editions.filter(item=>item.kind===(kind?'magazines':'ebooks')):[]
  const categories=[...new Set(list.map(item=>item.category))]
  const hits=list.filter(item=>(!choice||choice===item.category)&&normalize(
    [item.title,item.topic,item.category,item.year,item.year&&yearText(item.year)].join(' ')
  ).includes(normalize(query)))
  if(kind)hits.sort((a,b)=>(b.year??0)-(a.year??0))
  const groups=kind&&tab!==1?categories.map(name=>({name,items:hits.filter(e=>e.category===name)})):
    [{name:'',items:hits}]
  return {categories:tab===2?categories:[],count:hits.length,groups:groups.filter(g=>g.items.length)}
}

export function SampleShelf({groups}:{groups:{name:string,items:Edition[]}[]}){
  return <div className={css('sampleShelf')}>
    {groups.map(group=><section key={group.name}>
      {group.name&&<h3 lang="bn">{group.name}</h3>}
      <div className={css('lbGrid')}>
        {group.items.map(item=>{
          const path='/library/'+item.kind+'/'+item.id
          const year=item.year?yearText(item.year):''
          return <article key={item.id}>
            <a className={css('lbTile')} href={path+'.pdf'} aria-label={item.title+' '+year+' · নমুনা PDF'}>
              <img width="420" height="595" loading="lazy" src={path+'.webp'} alt=""/>
              <b lang="bn">{group.name?year:item.title+(year?' · '+year:'')}</b>
              <small lang="bn">{item.topic}</small>
            </a>
            <span lang="bn">নমুনা PDF</span>
            <Actions href={path+'.pdf'} title={item.title+' '+year}/>
          </article>
        })}
      </div>
    </section>)}
  </div>
}

function Actions({href,title}:{href:string,title:string}){
  const [copied,setCopied]=useState(false)
  async function copy(){
    const url=new URL(href,location.href).href
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(()=>setCopied(false),2000)
    } catch { window.prompt('Copy PDF link',url) }
  }
  return <div className={css('pdfActions')}>
    <button type="button" title="Copy link" aria-label={(copied?'Copied ':'Copy link ')+title} onClick={copy}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={copied?'M4 12l5 5L20 6':'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7'}/></svg>
    </button>
    <a href={href} download title="Download PDF" aria-label={'Download '+title}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/></svg>
    </a>
    <a href={href} title="Read PDF" aria-label={'Read '+title}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4Q16 3 12 6v15"/></svg>
    </a>
  </div>
}
