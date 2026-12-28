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
            <a className={css('pdfLink')} href={path+'.pdf'} download aria-label={'Download '+item.title+' '+year}>
              নমুনা PDF ↓
            </a>
          </article>
        })}
      </div>
    </section>)}
  </div>
}
