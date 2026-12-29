import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {bindCatalog,books,courses,articles,authors,topics,posts} from '../core/identity.js'
import {regionIndex,validateDataset,validateBoundaries} from '../core/validation.js'

export async function catalog(){
  const data={}
  for(const name of ['media','countries','regions','maps','library','news','courses','community']){
    const source=JSON.parse(await readFile(new URL('../data/'+name+'.json',import.meta.url),'utf8'))
    validateDataset(name,source)
    data[name]=await bindCatalog(source)
  }
  validateBoundaries(JSON.parse(gunzipSync(Buffer.from(data.maps.gzip,'base64'))))
  const live=await bindCatalog(JSON.parse(await readFile(new URL('../data/live/courses.json',import.meta.url),'utf8')))
  for(const course of courses.filter(c=>c.cover)){
    if(!live.wmCourses[course.legacy]||data.courses.wmCourses[course.legacy])throw Error('Missing or overlapping live course')
    await readFile(new URL('../public/courses/'+course.cover+'.webp',import.meta.url))
  }
  const values=[data.library.wmBooks,data.courses.wmCourses,data.news.wmStories,
    data.community.cmPeople,data.community.cmTopics,data.community.cmSeed]
  for(const [i,defs] of [books,courses,articles,authors,topics,posts].entries()){
    if(values[i].filter(Boolean).length!==defs.filter(d=>!d.cover).length)throw Error('Incomplete registered catalog')
  }
  JSON.stringify(data.countries,(_,value)=>{
    if(typeof value==='string'&&value.startsWith('@media:')&&!Object.hasOwn(data.media,value.slice(7)))throw Error('Missing media reference')
    return value
  })
  const countries=new Set(Object.keys(data.countries.countryFacts))
  if(data.news.wmStories.some(row=>!countries.has(row[0])))throw Error('Unknown news country')
  const regions=regionIndex(data.regions)
  const [zones,units]=data.countries.atlas
  const placeIds=new Set(['world','inwb:division',...Object.keys(units),...Object.keys(zones),...regions.keys()])
  for(const zone of Object.values(zones))for(const key of Object.keys(zone[4]))placeIds.add(key)
  const {topics:labels}=await import('../src/features/news/catalog.ts')
  return {...data,countries,regions,placeIds,newsFollows:new Set([...countries,...labels])}
}
