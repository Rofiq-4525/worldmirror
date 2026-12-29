import {useLayoutEffect, useRef, useState} from 'react'
import {Button} from '../../components/Controls'

export type Place = {
  id: string
  name: string
  subtitle: string
  selected: boolean
  flag?: string
  count?: string
  compact?: boolean
  graphic?: Graphic
}
type Graphic = {kind:'map',draw:(canvas:HTMLCanvasElement)=>void}
  | {kind:'continent',index:number,src:string,count:string}
  | {kind:'division'|'area',bg:string,ink:string,d:string}

function Artwork({graphic:g}:{graphic:Graphic}){
  const canvas=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    if(g.kind==='map'&&canvas.current)g.draw(canvas.current)
  },[g])
  if(g.kind==='map')return <canvas ref={canvas} width={128} height={128} aria-hidden="true"/>
  if(g.kind==='continent')return <svg aria-hidden="true" viewBox="0 0 80 76">
    <svg width="76" height="76" overflow="hidden">
      <image href={g.src} x={-(g.index%4)*76} y={g.index>=4?-78:0} width="304" height="152" preserveAspectRatio="none"/>
    </svg>
    <circle cx="66" cy="13" r="13" fill="#0b584a" stroke="#fff" strokeWidth="2"/>
    <text x="66" y="18.3" textAnchor="middle" fill="white" fontFamily="BanglaDigits,Hind,sans-serif" fontWeight="700" fontSize="16">{g.count}</text>
  </svg>
  const division=g.kind==='division'
  return <svg viewBox={division?'0 0 80 52':'0 0 56 56'} aria-hidden="true">
    <circle cx={division?40:28} cy={division?26:28} r={division?25:27} fill={g.bg}/>
    <path d={g.d} stroke={g.ink} fill="none" strokeWidth={division?1.65:1.8} strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
}
function PlaceCard({place,choose}:{place:Place,choose:(id:string)=>void}) {
  return <Button className={place.flag && place.name.length > 13 ? 'placeCard longCountry' : 'placeCard'}
    data-place={place.id} aria-pressed={place.selected} onClick={() => choose(place.id)}>
    {place.graphic&&<Artwork graphic={place.graphic}/>}
    {place.flag && <div className="flagStamp">
      <img className="flagIcon" loading="lazy" decoding="async" src={place.flag} alt="" />
      <div className="flagCount" aria-hidden="true" style={place.compact ? {fontSize:'15cqw'} : undefined}>{place.count}</div>
    </div>}
    <span><b>{place.name}</b>{place.subtitle && place.subtitle !== place.name && <small>{place.subtitle}</small>}</span>
  </Button>
}

export type Cards = {places:Place[],choose:(id:string,grid:HTMLDivElement)=>Promise<void>}
export function PlaceCards({places,choose,className}:Cards & {className:string}) {
  const ref=useRef<HTMLDivElement>(null)
  const [failed,setFailed]=useState(false)
  async function open(id:string){
    const grid=ref.current
    if(!grid||grid.inert)return
    grid.inert=true
    setFailed(false)
    try { await choose(id,grid) }
    catch { setFailed(true) }
    finally { grid.inert=false }
  }
  return <>
    {!!places.length&&<div ref={ref} id="myPlaceCards" className={className}>
      {places.map(place=><PlaceCard key={place.id} place={place} choose={open}/>)}
    </div>}
    {failed&&<p className="warn">Please try again.</p>}
  </>
}
