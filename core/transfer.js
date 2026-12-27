// Offline only. Never import sessions, credentials, demo roles or unknown keys.
import {namespace} from './storage.js'
import {revision,convert} from './identity.js'
import {planImport,reviewLegacy,rollbackImport} from './migration.js'

const format='wm-transfer-v1'
const personal=['notes','district','places','country']
const shared=['wm.news.follow','wm.read.v1','wm.courses.v1','wm.community.v1']
const current=['news','reading','courses','community']
const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const copy=value=>structuredClone(value)
const requireValid=ok=>{if(!ok)throw Error('Invalid reviewed transfer')}
function validateNote(n){
  requireValid(plain(n)&&Object.keys(n).every(k=>['id','date','body','photo','place'].includes(k)))
  requireValid(typeof n.id==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(n.id))
  requireValid(typeof n.body==='string'&&n.body.length>0&&n.body.length<=12000)
  requireValid(typeof n.place==='string'&&n.place.length>0&&n.place.length<=150)
  requireValid(typeof n.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(n.date)&&
    Number.isFinite(Date.parse(n.date))&&new Date(n.date).toISOString().slice(0,10)===n.date)
  requireValid(n.photo===undefined||n.photo===''||(typeof n.photo==='string'&&n.photo.length<=900000&&
    /^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(n.photo)))
}
function validatePersonal(key,value,catalog){
  if(key==='notes'){
    requireValid(Array.isArray(value))
    value.forEach(validateNote)
    requireValid(new Set(value.map(n=>n.id)).size===value.length)
  }else if(key==='district')requireValid(value===''||catalog.regions.get(value)?.level==='district')
  else if(key==='country')requireValid(catalog.countries.has(value))
  else if(key==='places'){
    requireValid(plain(value))
    for(const [id,child] of Object.entries(value)){
      requireValid(catalog.placeIds.has(id)&&catalog.placeIds.has(child))
    }
  }else requireValid(false)
}

// Scope must be selected explicitly from an owner-reviewed export, never the logged-in session.
export function selectExport({owner,local={},indexed={},approved=[]}){
  requireValid(typeof owner==='string'&&owner.trim()&&Array.isArray(approved))
  const prefix=namespace('demo',owner)
  const records={}
  for(const key of approved){
    if(current.includes(key)){
      requireValid(Object.hasOwn(local,prefix+key))
      records[key]=JSON.parse(local[prefix+key])
      continue
    }
    requireValid(personal.includes(key)||shared.includes(key))
    const store=key==='country'||shared.includes(key)?local:indexed
    const old=key==='country'?'wm.country':key+':'+owner
    const source=shared.includes(key)?key:Object.hasOwn(store,prefix+key)?prefix+key:old
    requireValid(Object.hasOwn(store,source))
    records[key]=copy(store[source])
  }
  return {format,owner,revision,records}
}

// Snapshot contains only reviewed keys. All changes are staged together or rejected together.
export function transfer(source,{owner,catalog,target={},apply=false,consent=false}){
  requireValid(source?.format===format&&source.revision===revision&&plain(source.records))
  requireValid(typeof owner==='string'&&owner.trim()&&source.owner===owner&&consent===true)
  const prefix=namespace('demo',owner)
  requireValid(plain(target)&&Object.keys(target).every(k=>k.startsWith(prefix)&&[...current,...personal].includes(k.slice(prefix.length))))
  const before=copy(target)
  const report={ready:0,duplicates:0,conflicts:0,invalid:0,applied:0}
  const changes=[]
  const old=reviewLegacy(source.records,Object.fromEntries(shared.map(k=>[k,owner])),revision)
    .filter(row=>Object.hasOwn(source.records,row.key))
  const plan=planImport(old,{owner,catalog,target,dryRun:false})
  report.ready+=plan.report.imported
  report.duplicates+=plan.report.duplicate
  report.conflicts+=plan.report.conflict
  report.invalid+=plan.report.invalid+plan.report.missing+plan.report.unknownOwner
  const next=plan.snapshot
  for(const [key,value] of Object.entries(source.records)){
    if(shared.includes(key))continue
    const dest=prefix+key
    try{
      if(current.includes(key)){
        requireValid(value?.revision===revision&&value.value!=null)
        const decoded=convert(key,value.value,false)
        const encoded=convert(key,decoded,true)
        if(key==='news')requireValid(decoded.every(id=>catalog.newsFollows.has(id)))
        if(key==='community'){
          requireValid(decoded.own.every(p=>p.author===3&&typeof p.body==='string'))
          requireValid(Object.values(decoded.comments).every(list=>Array.isArray(list)&&list.every(v=>typeof v==='string')))
        }
        const serialized=JSON.stringify({revision,value:encoded})
        if(Object.hasOwn(next,dest)){
          if(next[dest]===serialized)report.duplicates++
          else report.conflicts++
        }else{
          next[dest]=serialized
          plan.rollback.push([dest,serialized])
          report.ready++
        }
        continue
      }
      validatePersonal(key,value,catalog)
      const exists=Object.hasOwn(before,dest)
      const prior=before[dest]
      if(exists)validatePersonal(key,prior,catalog)
      let result=copy(value)
      if(key==='notes'){
        result=copy(prior??[])
        const ids=new Map(result.map(n=>[n.id,n]))
        for(const note of value){
          if(ids.has(note.id)){
            if(same(ids.get(note.id),note))report.duplicates++
            else report.conflicts++
          }else{result.push(copy(note));report.ready++}
        }
        if(result.length===(prior??[]).length)continue
      }else if(exists){
        if(same(prior,value))report.duplicates++
        else report.conflicts++
        continue
      }else report.ready++
      next[dest]=result
      changes.push({key,exists,prior,after:copy(result)})
    }catch{report.invalid++}
  }
  if(!apply||report.conflicts||report.invalid)return {report,snapshot:before}
  report.applied=report.ready
  return {report,snapshot:next,receipt:{format,owner,changes,legacy:plan.rollback}}
}
export function undoTransfer(snapshot,receipt,owner){
  requireValid(receipt?.format===format&&receipt.owner===owner&&typeof owner==='string'&&owner.trim())
  const prefix=namespace('demo',owner)
  for(const [key] of receipt.legacy)requireValid(['news','community','reading','courses'].some(k=>key===prefix+k))
  const restored=rollbackImport(snapshot,receipt.legacy)
  for(const {key,exists,prior,after} of receipt.changes){
    requireValid(personal.includes(key))
    const dest=prefix+key
    if(!same(restored[dest],after))throw Error('Rollback conflict')
    if(exists)restored[dest]=copy(prior)
    else delete restored[dest]
  }
  return restored
}
