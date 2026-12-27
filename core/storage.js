import {convert,revision} from './identity.js'

const root='wm:v2:'
const sessionKey=root+'device:session'
export function namespace(kind,uid) {
  if(kind==='guest' || kind==='device')return root+kind+':'
  if(!['demo','auth'].includes(kind)||!uid)throw Error('Missing identity')
  return root+kind+':'+encodeURIComponent(uid)+':'
}

// Each page owns one immutable session generation. Old promises never write to the new scope.
export function createStorage(local) {
  const memory=new Map()
  let disk
  try { disk=window.localStorage;disk.getItem(sessionKey) } catch {disk=null}
  const get=k=>disk?disk.getItem(k):memory.get(k)
  const put=(k,v)=>disk?disk.setItem(k,v):memory.set(k,v)
  const initial=get(sessionKey)
  let prefix, closed=false
  const blocked=new Set()
  const observed=new Map()
  function invalidate() {
    if(closed)return
    closed=true
    history.replaceState(null,"","#/")
    document.documentElement.style.visibility='hidden'
    location.reload()
  }
  function current(){
    if(closed||get(sessionKey)!==initial){invalidate();return false}
    return true
  }
  function guard(){if(!current())throw Error('Expired session')}
  window.addEventListener('storage',e=>{if(e.key===sessionKey||e.key===null)current()})
  window.addEventListener('pageshow',current)
  window.addEventListener('focus',current)
  document.addEventListener('visibilitychange',current)
  function key(name){
    guard()
    if(!prefix)throw Error('No active scope')
    return prefix+name
  }
  return {
    async registration(email,record){
      guard()
      const k=namespace('device')+'demo-account:'+email
      if(record)return local(k,record)
      return (await local(k))??local('user:'+email)
    },
    async publicEdits(next){
      guard()
      const k=namespace('device')+'public-edits'
      if(next)return local(k,next)
      return (await local(k))??local('edits')
    },
    async session(){
      if(!initial)return null
      let uid
      try {uid=JSON.parse(initial)?.uid} catch {return null}
      if(typeof uid!=='string'||!uid)return null
      const user=await local(namespace('demo',uid)+'identity')
      guard()
      return user?.uid===uid ? user : null
    },
    async switchTo(user,route){
      guard()
      if(user)await local(namespace('demo',user.uid)+'identity',user)
      guard()
      put(sessionKey,JSON.stringify({uid:user?.uid??null,generation:crypto.randomUUID()}))
      closed=true
      document.documentElement.style.visibility='hidden'
      history.replaceState(null,'','#/'+route)
      location.reload()
    },
    use(kind,uid){guard();prefix=namespace(kind,uid)},
    deviceCountry(){
      return get(namespace('device')+'country')||get('wm.country')||'BD'
    },
    country(){return get(key('country'))||this.deviceCountry()},
    setCountry(code){put(key('country'),code)},
    read(name,fallback){
      const k=key(name)
      try {
        const raw=get(k)
        observed.set(k,raw)
        if(!raw)return fallback
        const record=JSON.parse(raw)
        if(record.revision!==revision)throw Error('Unknown revision')
        return convert(name,record.value,false)
      } catch {
        blocked.add(k) // Never replace an unknown version or broken record with defaults.
        return fallback
      }
    },
    write(name,value){
      const k=key(name)
      if(blocked.has(k))throw Error('Unreadable storage')
      const next=JSON.stringify({revision,value:convert(name,value,true)})
      const latest=get(k)
      if(latest!==next&&observed.get(k)!==latest){
        const error=Error('Reload this page before saving changes from another tab.')
        error.name='StaleRecord'
        throw error
      }
      put(k,next)
      observed.set(k,next)
    },
    // Existing owner-scoped notes and preferences remain readable. Legacy keys are read-only.
    async personal(name,legacyUid){
      const v=await local(key(name))
      const result=v??(legacyUid ? await local(name+':'+legacyUid) : undefined)
      guard()
      return result
    },
    async editNote(db,owner,expected,note,remove){
      const dest=key('notes')
      function apply(list){
        guard()
        if(dest!==namespace('demo',owner)+'notes'||key('notes')!==dest)throw Error('Account changed')
        return mergeNote(list,expected,note,remove)
      }
      const list=db?await updateNotebook(db,dest,'notes:'+owner,apply)
        :await local(dest,apply(await local(dest)??[]))
      guard()
      return list
    },
    async savePersonal(name,value){
      await local(key(name),value)
      guard()
    },
    get persistent(){return !!disk}
  }
}

// Apply exactly one edit to the latest list. Never replace a different tab's revision.
export function mergeNote(list,expected,note,remove) {
  if (!Array.isArray(list)) throw Error('Invalid notebook')
  const matches=list.filter(item=>item.id===note.id)
  if(matches.length>1 || JSON.stringify(matches[0])!==JSON.stringify(expected) || (remove&&!expected)) {
    const error=Error('This note changed in another tab.')
    error.name='NoteConflict'
    throw error
  }
  const rest=list.filter(item=>item.id!==note.id)
  return remove ? rest : [note,...rest]
}

// Both reads and the write belong to one transaction, including first use of legacy notes.
export function updateNotebook(db,key,legacy,apply) {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('data','readwrite')
    const store=tx.objectStore('data')
    let value,failure
    tx.oncomplete=()=>resolve(value)
    tx.onabort=()=>reject(failure||tx.error)
    function read(source) {
      const request=store.get(source)
      request.onsuccess=()=>{
        if(request.result===undefined&&source!==legacy)return read(legacy)
        try{
          value=apply(request.result===undefined?[]:request.result)
          store.put(value,key)
        }catch(error){failure=error;tx.abort()}
      }
    }
    read(key)
  })
}
