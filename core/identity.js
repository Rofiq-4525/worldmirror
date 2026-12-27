import {checkRow} from './validation.js'
export {validateDataset} from './validation.js'
import {registry} from './registry.js'

// The digest verifies a known revision. It is never used as the record ID.
export const revision = 'wm-catalog-v1'
const ids=new Set()
for (const rows of Object.values(registry)) {
  const slots=new Set(), hashes=new Set()
  for (const row of rows) {
    if (slots.has(row.legacy)||hashes.has(row.sha256)||row.legacy<0||row.legacy>=rows.length)
      throw Error('Ambiguous catalog mapping')
    slots.add(row.legacy)
    hashes.add(row.sha256)
    for (const id of [row.id,row.quiz,row.edition,...(row.lessons||[])].filter(Boolean)) {
      if(ids.has(id))throw Error('Duplicate permanent ID')
      ids.add(id)
    }
  }
}
const tables = Object.fromEntries(Object.entries(registry).map(([name, rows]) =>
  [name, [...rows].sort((a,b)=>a.legacy-b.legacy)]))
export const {wmBooks:books, wmCourses:courses, wmStories:articles,
  cmPeople:authors, cmSeed:posts, cmTopics:topics} = tables

export async function bindCatalog(data) {
  for (const [key, definitions] of Object.entries(tables)) {
    if (!Object.hasOwn(data,key)) continue
    const slots = new Array(definitions.length)
    const byHash = new Map(definitions.map(row=>[row.sha256,row]))
    const byId=new Map(definitions.map(row=>[row.id,row]))
    const seen = new Set()
    for (const raw of data[key]) {
      let row=raw,def
      const marker=Array.isArray(raw)?raw.at(-1):null
      const tagged=key==='cmSeed'?Object.hasOwn(raw,'permanentId')
        :key==='cmTopics'?typeof raw==='object'
        :marker!==null&&typeof marker==='object'&&!Array.isArray(marker)
      if(tagged){
        const id=key==='cmSeed'?raw.permanentId:key==='cmTopics'?raw.id:marker.id
        def=byId.get(id)
        if(!def)throw Error('Unknown permanent ID in '+key)
        if(key==='cmSeed'){
          row={...raw}
          delete row.permanentId
        }else if(key==='cmTopics')row=raw.label
        else row=raw.slice(0,-1)
        if(key==='wmCourses'){
          const lessons=new Map()
          for(const lesson of row.slice(3)){
            const lessonId=lesson.at(-1)?.id
            if(!def.lessons.includes(lessonId)||lessons.has(lessonId))throw Error('Invalid lesson ID')
            lessons.set(lessonId,lesson.slice(0,-1))
          }
          row=[...row.slice(0,3),...def.lessons.map(id=>lessons.get(id))]
        }
      }else{
        // Only exact, frozen v1 records may be resolved without an explicit ID.
        const bytes = new TextEncoder().encode(JSON.stringify(row))
        const digest = await crypto.subtle.digest('SHA-256',bytes)
        const hash = Array.from(new Uint8Array(digest), x=>x.toString(16).padStart(2,'0')).join('')
        def=byHash.get(hash)
        if(!def)continue
      }
      if(seen.has(def.id))throw Error('Duplicate catalog entry in '+key)
      checkRow(key,row,def,tables)
      seen.add(def.id)
      slots[def.legacy]=row
    }
    if (key==='cmSeed') data[key]=slots.filter(Boolean)
    else data[key]=slots
    if (['cmPeople','cmTopics'].includes(key) && seen.size!==definitions.length)
      throw Error('Incomplete community references: '+key)
  }
  return data
}

const routes = {library:books,study:courses,quiz:courses,'world-news':articles}
export function permanent(route, index) {
  const row = routes[route]?.[index]
  return route==='quiz' ? row?.quiz : row?.id
}

export function resolveLink(route, value, data) {
  if (value===undefined) return value
  if (route==='community') {
    const author=authors.find(a=>a.id===value)
    if (author) return 'profile-'+author.legacy
    return posts.find(p=>p.id===value)?.alias ?? value
  }
  if (!Object.hasOwn(routes,route)) return value
  const row = routes[route].find(r=>String(r.legacy)===value ||
    permanent(route,r.legacy)===value || (route==='library' && r.edition===value))
  const rows = route==='library'?data.library?.wmBooks:
    route==='world-news'?data.news?.wmStories:data.courses?.wmCourses
  return row && rows?.[row.legacy] ? String(row.legacy) : null
}

export function stableLink(hash) {
  const match=/^#\/(library|study|quiz|world-news|community)\/([^/]+)$/.exec(hash)
  if (!match) return hash
  const [,route,alias]=match
  let id
  if (route==='community') {
    id=posts.find(p=>p.alias===alias)?.id ??
      authors.find(a=>'profile-'+a.legacy===alias)?.id
  } else if (/^\d+$/.test(alias)) id=permanent(route,alias)
  return id ? '#/'+route+'/'+id : hash
}

// Numeric slots exist only inside the legacy renderer. All new durable references are IDs.
function reference(rows, value, encode, field='id') {
  const found = rows.find(r=>encode ? r.legacy===value : r[field]===value)
  if (!found) throw Error('Invalid catalog reference')
  return encode ? found[field] : found.legacy
}
export function convert(feature, value, encode) {
  const ref=(rows,id,field)=>reference(rows,id,encode,field)
  const map=(rows,values,field)=>values.map(v=>ref(rows,v,field))
  if(feature==='news' && (!Array.isArray(value)||value.some(x=>typeof x!=='string')))throw Error('Invalid follows')
  if(feature==='reading') {
    const pages=Object.entries(value.pages).map(([k,v])=>{
      if(!Number.isInteger(v)||v<0||v>2)throw Error('Invalid reading position')
      return [ref(books,encode?Number(k):k,'edition'),v]
    })
    return {pages:Object.fromEntries(pages),saved:map(books,value.saved),last:map(books,value.last,'edition')}
  }
  if(feature==='courses') {
    return Object.fromEntries(Object.entries(value).map(([k,st])=>{
      const key=ref(courses,encode?Number(k):k)
      const row=courses[encode?Number(k):key]
      const lesson=id=>{
        const n=encode?id:row.lessons.indexOf(id)
        if(!Number.isInteger(n)||!row.lessons[n])throw Error('Invalid lesson')
        return encode?row.lessons[n]:n
      }
      if(!encode && st.quiz!==row.quiz)throw Error('Invalid quiz')
      if(st.attempts?.some(a=>a.quiz!==row.quiz ||
        Object.keys(a.answers).some(id=>!row.lessons.includes(id))))throw Error('Invalid attempt')
      return [key,{...st,quiz:row.quiz,page:lesson(st.page),done:st.done.map(lesson)}]
    }))
  }
  if(feature==='community') {
    const post=id=>{
      const row=posts.find(p=>encode?p.alias===id:p.id===id)
      if(row)return encode?row.id:row.alias
      if(value.own.some(x=>x.id===id))return id
      throw Error('Unknown post')
    }
    const result={...value,authors:map(authors,value.authors),topics:map(topics,value.topics),
      own:value.own.map(x=>({...x,author:ref(authors,x.author),topic:ref(topics,x.topic)})),
      likes:value.likes.map(post),saved:value.saved.map(post),
      comments:Object.fromEntries(Object.entries(value.comments).map(([id,list])=>[post(id),list]))}
    if(value.profile)result.profile={...value.profile,interests:map(topics,value.profile.interests||[])}
    return result
  }
  return value
}
