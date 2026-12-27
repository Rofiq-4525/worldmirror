// Offline, explicit imports only. This module never opens a browser store.
import {convert, revision, books, courses, posts} from './identity.js'
import {namespace} from './storage.js'

const sources=new Map([
  ['wm.news.follow','news'], ['wm.community.v1','community'],
  ['wm.read.v1','reading'], ['wm.courses.v1','courses']
])

function unique(values) {
  if(!Array.isArray(values)) throw Error('invalid')
  if(new Set(values).size!==values.length)throw Error('duplicate')
}
function validate(feature,v,catalog) {
  if(!v || typeof v!=='object')throw Error('missing')
  if(feature==='reading'){
    unique(v.saved);unique(v.last)
    if(Object.keys(v.pages).some(k=>String(Number(k))!==k))throw Error('invalid')
    for(const index of [...v.saved,...v.last,...Object.keys(v.pages).map(Number)]){
      if(!Number.isInteger(index)||!books[index])throw Error('invalid')
      if(!catalog.library?.wmBooks[index])throw Error('missing')
    }
    if(v.last.some(i=>!Object.hasOwn(v.pages,i)))throw Error('missing')
  } else if(feature==='courses'){
    for(const [key,state] of Object.entries(v)){
      if(!Number.isInteger(Number(key))||!courses[key]||String(Number(key))!==key)throw Error('invalid')
      if(!catalog.courses?.wmCourses[key])throw Error('missing')
      unique(state.done)
      if(state.score!=null && (!Number.isInteger(state.score)||state.score<0||state.score>2))throw Error('invalid')
      if(state.attempts)throw Error('invalid') // No verified attempts in v1.
    }
  } else if(feature==='community'){
    for(const field of ['saved','likes','authors','topics'])unique(v[field])
    unique(v.own.map(x=>x.id))
    if(!catalog.community)throw Error('missing')
    for(const item of v.own){
      if(!/^[0-9a-f-]{36}$/i.test(item.id)||item.author!==3)throw Error('invalid')
    }
    for(const id of [...v.saved,...v.likes,...Object.keys(v.comments)]){
      if(posts.some(p=>p.alias===id)&&!catalog.community.cmSeed.some(x=>x.id===id))throw Error('missing')
    }
  } else {
    unique(v)
    if(v.some(id=>!catalog.newsFollows?.has(id)))throw Error('invalid')
  }
}

// Input is a reviewed, owner-labelled export. Never infer ownership from session state.
// Returns a new staging snapshot, not live writes. Persist the whole snapshot atomically.
export function planImport(records,{owner,catalog,target={},dryRun=true,limit=Infinity}={}) {
  const next=structuredClone(target)
  const report={input:records.length,ready:0,duplicate:0,unknownOwner:0,missing:0,
    invalid:0,conflict:0,interrupted:0,imported:0}
  const rollback=[]
  const seen=new Map()
  for(const row of records){
    if(!row||row.value==null){report.missing++;continue}
    if(!owner||row.owner!==owner){report.unknownOwner++;continue}
    const feature=sources.get(row.key)
    if(!feature||row.revision!==revision){report.invalid++;continue}
    const dest=namespace('demo',owner)+feature
    try {
      validate(feature,row.value,catalog)
      const record=JSON.stringify({revision,value:convert(feature,row.value,true)})
      const prior=seen.get(dest)??next[dest]
      if(prior!==undefined){
        if(prior===record)report.duplicate++
        else report.conflict++
        continue
      }
      seen.set(dest,record)
      if(report.imported>=limit){report.interrupted++;continue}
      report.ready++
      if(dryRun)continue
      next[dest]=record
      rollback.push([dest,record])
      report.imported++
    } catch(error) {
      if(['duplicate','missing'].includes(error.message))report[error.message]++
      else report.invalid++
    }
  }
  return {report,snapshot:next,rollback}
}

export function rollbackImport(snapshot, receipts){
  const restored=structuredClone(snapshot)
  for(const [key,expected] of receipts) {
    if(!key.startsWith('wm:v2:demo:')||restored[key]!==expected)
      throw Error('Rollback conflict')
    delete restored[key] // Only the returned staging copy changes.
  }
  return restored
}

// Read an exported object only. Owner labels must come from a separate explicit review.
// No access to localStorage, IndexedDB, passwords or the current session.
export function reviewLegacy(exported, ownership={}, sourceRevision) {
  return [...sources.keys()].map(key=>{
    const row={key,owner:ownership[key],revision:sourceRevision}
    if(!Object.hasOwn(exported,key))return row
    const raw=exported[key]
    try {row.value=typeof raw==='string'?JSON.parse(raw):structuredClone(raw)}
    catch {row.value='invalid'}
    return row
  })
}
