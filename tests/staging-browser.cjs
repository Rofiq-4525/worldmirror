// Exercise the real React forms and router without a live session or email.
const assert=require('node:assert/strict')
const fs=require('node:fs')
require('./browser.cjs')('Staging',async({open,go,ev,click,until,fixtures})=>{
  const source=fs.readFileSync('out/core/engine.js','utf8')
  const user={uid:crypto.randomUUID(),displayName:'Fixture',email:'fixture@example.invalid'}
  const first={id:crypto.randomUUID(),version:1,place:'One',date:'2026-12-28',body:'First'}
  const second={...first,id:crypto.randomUUID(),place:'Two',body:'Second'}
  const stub=`
    window.calls=[]
    const remote=async (op,data)=>{
      window.calls.push(op||'session')
      if(!op)return {user:localStorage.getItem('test-login')?${JSON.stringify(user)}:null}
      if(op==='recover')return {}
      if(data.expected!==${JSON.stringify(user.uid)})throw Error('Invalid owner')
      if(op==='count')return {count:2}
      if(op==='list'){
        if(!data.after)return {notes:[${JSON.stringify(first)}],next:${JSON.stringify({date:first.date,id:first.id})}}
        if(data.after.id===${JSON.stringify(first.id)})return {notes:[${JSON.stringify(second)}],next:null}
      }
      throw Error('Unexpected operation')
    }`
  assert(source.includes('const remote=wmData.remote'))
  fixtures.set('core/engine.js',source.replace('const remote=wmData.remote',stub))
  await open('account')
  await until('!!document.querySelector("#switch")')
  await click('form.panel > button[type=button]')
  await until('document.querySelector("#submit")?.textContent==="Send reset link"')
  await ev('document.querySelector("[name=email]").value="fixture@example.invalid"')
  await click('#submit')
  await until('!!document.querySelector("#app [role=status] button")')
  await click('#app [role=status] button')
  await until('document.querySelector("#submit")?.textContent==="Sign in" && !document.querySelector("#submit").disabled')
  assert.deepEqual(await ev('window.calls'),['session','recover'])
  await ev('localStorage.setItem("test-login","yes")')
  await open('account')
  await until('!!document.querySelector("#out")')
  assert.deepEqual(await ev('window.calls'),['session','count'])
  await go('book')
  await until('document.querySelectorAll("#app article").length===2')
  assert.deepEqual(await ev('Array.from(document.querySelectorAll("#app article p"),p=>p.textContent)'),['First','Second'])
  await go('write/'+crypto.randomUUID())
  await until('document.querySelector("#app").innerText.includes("no longer available")')
  assert.equal(await ev('!!document.querySelector("#save")'),false)
  await go('write')
  await until('!!document.querySelector("#body")')
  await ev(`document.querySelector("#body").value="Draft"
    window.testChannel=new BroadcastChannel("wm-auth")
    window.testChannel.postMessage("changed")`)
  await until('window.calls?.filter(op=>op==="session").length===2')
  assert.equal(await ev('document.querySelector("#body").value'),'Draft')
  await ev('localStorage.removeItem("test-login");window.testChannel.postMessage("changed")')
  await until('location.hash==="#/" && !!document.querySelector("#planet")')
  await go('account')
  await until('!!document.querySelector("#switch")')
})
