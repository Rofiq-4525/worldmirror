import {useEffect,useState} from 'react'
import {remote} from '../../bridge/remote'
import styles from './Editor.module.css'

export const labels={news:'World News',community:'Community',library:'Library',courses:'Courses'}
export type Section=keyof typeof labels
export type Content={title:string,body:string,byline?:string,topic?:string,country?:string,tone?:string,image?:string,link?:string}
type Released={id:string,doc:Content,published:string}

export function Publication({doc,date,preview=false}:{doc:Content,date?:string,preview?:boolean}){
  const resource=doc.link?.startsWith('https://')&&<a href={doc.link} target="_blank" rel="noopener noreferrer">{doc.link}</a>
  const body=<><p dir="auto">{doc.body}</p>{resource}</>
  return <article className={styles.entry}>
    <small>{[doc.topic,doc.country,doc.tone].filter(Boolean).join(' · ')}</small>
    <h3 dir="auto">{doc.title}</h3>
    <small>{doc.byline||'WorldMirror'}{date?' · '+new Date(date).toLocaleDateString():''}</small>
    {doc.image?.startsWith('https://res.cloudinary.com/d5vjnkoy/image/upload/')&&
      <img src={doc.image} alt="" loading="lazy" referrerPolicy="no-referrer"/>}
    {preview?body:<details><summary>Read more</summary>{body}</details>}
  </article>
}

export function usePublications(section:Section){
  const [rows,setRows]=useState<Released[]>([])
  const [retry,setRetry]=useState(0)
  const [error,setError]=useState(false)
  useEffect(()=>{
    if(process.env.NEXT_PUBLIC_WM_PILOT!=='true')return
    let active=true
    async function load(){
      setError(false)
      const next:Released[]=[]
      while(active){
        const page=await remote('publications',{section,offset:next.length})
        if(!active)return
        next.push(...page.rows)
        if(page.rows.length<10)break
      }
      if(active)setRows(next)
    }
    void load().catch(()=>{if(active)setError(true)})
    return ()=>{active=false}
  },[section,retry])
  return (filter:(doc:Content)=>boolean)=>{
    const visible=rows.filter(item=>filter(item.doc))
    return {has:visible.length>0||error,view:<>
      {error&&<button className="light" onClick={()=>setRetry(value=>value+1)}>Retry publications</button>}
      {visible.map(row=><Publication key={row.id} doc={row.doc} date={row.published}/>)}
    </>}
  }
}
