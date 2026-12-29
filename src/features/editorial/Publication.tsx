import {useEffect,useState} from 'react'
import {remote} from '../../bridge/remote'
import styles from './Editor.module.css'

export const labels={news:'World News',community:'Community',library:'Library',courses:'Courses',home:'Home',country:'Country',region:'Region'}
export type Section=keyof typeof labels
export type Content={title:string,body:string,byline?:string,topic?:string,country?:string,tone?:string,image?:string,link?:string,place?:string,capital?:string,population?:string,area?:string,phone?:string,language?:string,asset?:string,format?:string}
type Released={id:string,doc:Content,published:string}

export function Publication({doc,date,preview=false,hideByline=false}:{hideByline?:boolean,doc:Content,date?:string,preview?:boolean}){
  const file=doc.asset&&'/api/team?file='+encodeURIComponent(doc.asset)
  const resource=doc.link?.startsWith('https://')&&<a href={doc.link} target="_blank" rel="noopener noreferrer">{doc.link}</a>
  const body=<><p dir="auto">{doc.body}</p>{resource}</>
  return <article className={styles.entry}>
    <small>{[doc.topic,doc.country,doc.tone].filter(Boolean).join(' · ')}</small>
    <h3 dir="auto">{doc.title}</h3>
    <small>{[hideByline?'':doc.byline||'WorldMirror',date&&new Date(date).toLocaleDateString()].filter(Boolean).join(' · ')}</small>
    {doc.image?.startsWith('https://res.cloudinary.com/d5vjnkoy/image/upload/')&&
      <img src={doc.image} alt="" loading="lazy" referrerPolicy="no-referrer"/>}
    {file&&(doc.format==='application/pdf'?<a href={file} download>Download PDF</a>:<img src={file} alt="" loading="lazy"/>)}
    {preview&&doc.place&&<p>{[doc.place,doc.capital,doc.area,doc.population,doc.language,doc.phone].filter(Boolean).join(' · ')}</p>}
    {preview?body:<details><summary>Read more</summary>{body}</details>}
  </article>
}

export function usePublications(section:Section){
  const [rows,setRows]=useState<Released[]>([])
  const [loading,setLoading]=useState(process.env.NEXT_PUBLIC_WM_PILOT==='true')
  const [retry,setRetry]=useState(0)
  const [error,setError]=useState(false)
  useEffect(()=>{
    if(process.env.NEXT_PUBLIC_WM_PILOT!=='true')return
    let active=true
    async function load(){
      setError(false)
      setLoading(true)
      const next:Released[]=[]
      while(active){
        const page=await remote('publications',{section,offset:next.length})
        if(!active)return
        next.push(...page.rows)
        if(page.rows.length||!next.length)setRows(next.slice())
        if(page.rows.length<10)break
      }
    }
    void load().catch(()=>{if(active)setError(true)}).finally(()=>{if(active)setLoading(false)})
    return ()=>{active=false}
  },[section,retry])
  return (filter:(doc:Content)=>boolean)=>{
    const visible=rows.filter(item=>filter(item.doc))
    return {first:visible[0]?.doc,has:visible.length>0||error||loading,view:<>
      {loading&&!rows.length&&section==='news'&&<div className={styles.pending} role="status" aria-label="Loading news"/>}
      {error&&<button className="light" onClick={()=>setRetry(value=>value+1)}>Retry publications</button>}
      {visible.map(row=><Publication hideByline={section==='library'} key={row.id} doc={row.doc} date={row.published}/>)}
    </>}
  }
}
