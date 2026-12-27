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
      put(k,JSON.stringify({revision,value:convert(name,value,true)}))
    },
    // Existing owner-scoped notes and preferences remain readable. Legacy keys are read-only.
    async personal(name,legacyUid){
      const v=await local(key(name))
      const result=v??(legacyUid ? await local(name+':'+legacyUid) : undefined)
      guard()
      return result
    },
    async savePersonal(name,value){
      await local(key(name),value)
      guard()
    },
    get persistent(){return !!disk}
  }
}
