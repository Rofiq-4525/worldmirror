const assert=require('node:assert/strict')
require('./browser.cjs')('NotebookTabs',async({open,go,click,ev,until,base,send,wait})=>{
  await open('account')
  await until('!!document.querySelector("#switch")')
  await click('#switch')
  await ev(`document.querySelector('[name=nick]').value='Tester'
    document.querySelector('[name=email]').value='tabs@example.invalid'
    document.querySelector('[name=pass]').value='synthetic-only'
    document.querySelector('#submit').click()`)
  await until('!!document.querySelector("#out")')
  await go('write')
  const {targetId}=await send('Target.createTarget',{url:base+'#/write'})
  try{
    const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true})
    const second=async expression=>{
      const result=await send('Runtime.evaluate',{expression,returnByValue:true},sessionId)
      assert(!result.exceptionDetails)
      return result.result.value
    }
    async function ready(expression){
      for(let i=0;i<100;i++){
        if(await second(expression))return
        await wait(100)
      }
      throw Error('Second tab timeout: '+expression)
    }
    const form='!!document.querySelector("#body")'
    await ready(form)
    const save=body=>`document.querySelector('#place').value='Test'
       document.querySelector('#body').value='${body}'
       document.querySelector('#save').click();true`
    await ev(save('A'))
    await until('!!document.querySelector("#app article")')
    await second(save('B'))
    const two='document.querySelectorAll("#app article").length===2'
    await ready(two)
    await open('book')
    await until(two)
    const edit='#app article:first-of-type [data-nav]'
    await click(edit)
    await second('document.querySelector("'+edit+'").click();true')
    await ready(form)
    await until(form)
    await ev(save('C'))
    await until(two)
    await second(save('D'))
    await ready('document.querySelector("#error")?.textContent.includes("another tab")')
    assert(await second('document.querySelector("#body").value==="D" && !document.querySelector("#save").disabled'))
    await second('location.hash="#/book"')
    await ready(two)
    await click(edit)
    await until(form)
    await ev(save('E'))
    await until(two)
    await second('window.confirm=()=>true;document.querySelector("[data-del]").click();true')
    await ready('document.querySelector("#app [role=alert]")?.textContent.includes("another tab")')
    await open('book')
    await until(two)
    assert.deepEqual(await ev('Array.from(document.querySelectorAll("#app article p"),n=>n.textContent)'),['E','A'])
    console.log('Independent tab saves, stale updates, draft retention and stale deletion OK')
  }finally{await send('Target.closeTarget',{targetId})}
})
