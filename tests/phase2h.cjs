const assert=require('node:assert/strict')
require('./browser.cjs')('2H',async ({open,go,click,ev,until,send,wait})=>{
  async function signup(name) {
    await until('!!document.querySelector("#switch")')
    await click('#switch')
    await ev(`document.querySelector('[name=nick]').value='Test'
      document.querySelector('[name=email]').value='${name}@example.invalid'
      document.querySelector('[name=pass]').value='test-only'
      document.querySelector('#submit').click()`)
  }
  const empty='document.body?.innerText.includes("Write your first")'
  const articles='document.querySelectorAll("#app article").length'
  await open('book')
  await signup('one')
  await until(empty)
  for (const [index,route] of ['geo-BD','div-30'].entries()) {
    await go('write/'+route)
    await until('!!document.querySelector("#place")?.value')
    if (index) assert.equal(await ev('document.querySelector("#place").value'),'ঢাকা')
    await ev(`document.querySelector('#date').value='2026-01-0${2-index}'
      document.querySelector('#body').value='Synthetic ${index}\\n<b>line</b>'`)
    await click('#save')
    await until(articles+'==='+ (index+1))
  }
  await send('Page.reload')
  await wait(500)
  await until(articles+'===2')
  assert.equal(await ev('document.querySelector("#app article p").innerText'),'Synthetic 0\n<b>line</b>')
  const route=await ev('document.querySelector("#app article [data-nav]").dataset.nav')
  await open(route)
  await until('document.querySelector("#body")?.value.startsWith("Synthetic 0")')
  await ev('document.querySelector("#body").value="Discard"')
  await click('#app form [data-nav=book]')
  await until(articles+'===2')
  assert.equal(await ev('document.body.innerText.includes("Discard")'),false)
  await ev('window.confirm=()=>false')
  await click('[data-del]')
  assert.equal(await ev(articles),2)
  await ev('window.confirm=()=>true')
  await click('article:last-child [data-del]')
  await until(articles+'===1')
  await open('book')
  await until(articles+'===1')
  await go('account')
  await click('#out')
  await wait(500)
  await go('account')
  await signup('two')
  await until('!!document.querySelector("#out")')
  await open(route)
  await until('!!document.querySelector("#body")')
  assert.equal(await ev('document.querySelector("#body").value'),'')
  assert.equal(await ev('document.querySelector("#preview").hasAttribute("src")'),false)
  await go('book')
  await until(empty)
  console.log('Place defaults, ordering, multiline text, reload, cancel, deletion and cross-account link isolation OK')
})
