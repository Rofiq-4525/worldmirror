// node tests/phase1b.cjs — synthetic only, no writes to the source tree.
const assert=require('node:assert/strict')
const {bindCatalog,books,authors,courses,articles,posts,revision,resolveLink,convert}=require('../core/identity.js')
const {planImport,rollbackImport,reviewLegacy}=require('../core/migration.js')
const {namespace}=require('../core/storage.js')
const copy=name=>structuredClone(require('../data/'+name+'.json'))

async function imports(){
  const catalog={newsFollows:new Set(['BD'])}
  for(const name of ['library','courses','community','news']){
    const source=copy(name)
    for(const rows of Object.values(source))rows.reverse()
    catalog[name]=await bindCatalog(source)
    // Compare every rendered field to source order, excluding the new ID metadata.
    const expected=copy(name)
    for(const [key,rows] of Object.entries(expected)){
      expected[key]=rows.map(row=>{
        if(key==='cmSeed'){delete row.permanentId;return row}
        if(key==='cmTopics')return row.label
        row.pop()
        if(key==='wmCourses')for(const lesson of row.slice(3))lesson.pop()
        return row
      })
    }
    assert.deepEqual(catalog[name],expected)
  }
  const book=copy('library')
  book.wmBooks.splice(0,1,['new',0,'new','x','y','z'])
  const missing={...catalog,library:await bindCatalog(book)}
  assert.equal(resolveLink('library','0',missing),null)
  assert.equal(resolveLink('library',books[0].id,missing),null)
  assert.equal(resolveLink('library',books[1].edition,missing),'1')
  assert.equal(resolveLink('quiz',courses[0].quiz,catalog),'0')
  assert.equal(resolveLink('community',authors[0].id,catalog),'profile-0')
  assert.equal(resolveLink('community',posts[0].id,catalog),'s0')
  assert.equal(resolveLink('world-news',articles[0].id,catalog),'0')
  assert.notEqual(namespace('auth','A'),namespace('demo','A'))
  const row=(key,value)=>({key,value,owner:'A',revision})
  const read=row('wm.read.v1',{saved:[0],pages:{0:2},last:[0]})
  const study=row('wm.courses.v1',{0:{done:[0],page:1,score:2}})
  const news=row('wm.news.follow',['BD'])
  const cm=row('wm.community.v1',{authors:[0],topics:[1],own:[],likes:['s1'],saved:['s0'],comments:{}})
  const records=[read,study,news,cm]
  const untouched=structuredClone(records)
  const target={'wm.read.v1':'legacy-unchanged'}
  const options={owner:'A',catalog,target}
  const raw={'wm.read.v1':JSON.stringify(read.value)}
  const unlabelled=planImport(reviewLegacy(raw,{},revision),options)
  assert.equal(unlabelled.report.unknownOwner,1)
  assert.equal(unlabelled.report.missing,3)
  assert.equal(planImport(reviewLegacy(raw,{'wm.read.v1':'A'},revision),options).report.ready,1)
  assert.equal(raw['wm.read.v1'],JSON.stringify(read.value))
  const dry=planImport([...records,read,{...news,owner:null},{...news,owner:'B'},
    null,row('wm.read.v1',{saved:[99],pages:{},last:[]})],options)
  assert.deepEqual(dry.report,{input:9,ready:4,duplicate:1,unknownOwner:2,missing:1,invalid:1,conflict:0,interrupted:0,imported:0})
  assert.deepEqual(dry.snapshot,target)
  assert.equal(planImport([read],{...options,catalog:missing}).report.missing,1)
  const partial=planImport(records,{...options,dryRun:false,limit:1})
  assert.equal(partial.report.interrupted,3)
  const resume=planImport(records,{...options,target:partial.snapshot,dryRun:false})
  assert.equal(resume.report.imported,3)
  const replay=planImport(records,{...options,target:resume.snapshot,dryRun:false})
  assert.equal(replay.report.duplicate,4)
  assert.equal(replay.report.imported,0)
  const key=namespace('demo','A')+'reading'
  assert.equal(planImport([read],{...options,target:{[key]:'changed'}}).report.conflict,1)
  assert.equal(planImport([{...read,revision:'unknown'}],options).report.invalid,1)
  const stored=JSON.parse(resume.snapshot[key]).value
  assert.equal(stored.pages[books[0].edition],2)
  assert.deepEqual(convert('reading',stored,false),read.value)
  assert.equal(convert('courses',JSON.parse(resume.snapshot[namespace('demo','A')+'courses']).value,false)[0].page,1)
  const receipts=[...partial.rollback,...resume.rollback]
  assert.deepEqual(rollbackImport(resume.snapshot,receipts),target)
  assert.throws(()=>rollbackImport({...resume.snapshot,[key]:'modified'},receipts))
  assert.deepEqual(records,untouched)
  console.log('Reorder, deletion, registry and staged migration PASS',dry.report)
}

require('./browser.cjs')('1B', async ({open,send,base,ev,click,until,go,wait,fixtures})=>{
  await imports()
  await open('')
  await until('!!document.querySelector("#planet")')
  const legacy={'wm.news.follow':'["BD"]','wm.read.v1':'{"saved":[0],"last":[0],"pages":{"0":2}}',
    'wm.community.v1':'{"saved":["s0"]}','wm.courses.v1':'{"0":{"page":1,"done":[0]}}'}
  await ev('Object.entries('+JSON.stringify(legacy)+').forEach(([k,v])=>localStorage.setItem(k,v))')
  await open('library/0')
  await until('!!document.querySelector("#lbSave")')
  const has=async(selector,attr='aria-pressed')=>ev('document.querySelector('+JSON.stringify(selector)+').getAttribute("'+attr+'")')
  const page=()=>ev("document.querySelector('.lbHint').innerText")
  assert.match(await page(),/Page 1/)
  assert.equal(await has('#lbSave'),'false')
  await click('.lbTurn button:last-child')
  await click('#lbSave')
  const login=async (name,create)=>{
    await go('account')
    await until('!!document.querySelector("#switch")')
    if(create){
      await click('#switch')
      await ev("document.querySelector('[name=nick]').value='Test'")
    }
    await ev("document.querySelector('[name=email]').value='"+name+"@example.invalid';document.querySelector('[name=pass]').value='test-only';document.querySelector('#submit').click()")
    await wait(800)
    await until('!!document.querySelector("#out")')
    return ev("JSON.parse(localStorage.getItem('wm:v2:device:session')).uid")
  }
  async function logout(){
    await go('account')
    await click('#out')
    await wait(900)
    await until('!!document.querySelector("#planet")')
  }
  const userA=await login('a',true)
  const get=(uid,feature)=>ev("JSON.parse(localStorage.getItem('"+namespace('demo',uid)+feature+"'))?.value")
  async function cleanUser(){
    await go('library/0')
    assert.match(await page(),/Page 1/)
    assert.equal(await has('#lbSave'),'false')
    await go('community')
    assert.equal(await has('[data-act=save]'),'false')
    await go('world-news/0')
    assert.equal(await has('#wnFollow'),'false')
    await go('study')
    assert(!await ev('!!document.querySelector(".csContinue")'))
    await go('quiz')
    assert(!await ev('document.body.innerText.includes("Best score")'))
  }
  await cleanUser()
  await go('library')
  await click('[data-read="0"]')
  await until("location.hash==='#/library/"+books[0].id+"'")
  await click('#lbSave')
  await click('.lbTurn button:last-child')
  await click('.lbTurn button:last-child')
  await go('study/0')
  await click('[data-cs=complete]')
  await go('quiz/0')
  for(let i=0;i<2;i++){await click('[data-answer="0"]');await click('[data-cs=next]')}
  const state=(await get(userA,'courses'))[courses[0].id]
  assert.equal(state.page,courses[0].lessons[1])
  assert.equal(state.attempts[0].quiz,courses[0].quiz)
  await go('world-news/0');await click('#wnFollow')
  await go('community')
  await click('[data-act=save]')
  assert.equal(await has('[data-act=save]'),'true')
  const selected=(await get(userA,'community')).saved[0]
  assert(posts.some(row=>row.id===selected))
  await click('#countryBtn')
  await click('[data-code=IN]')
  await until('document.querySelector("#countryCode").textContent==="IN"')
  await go('district')
  await ev("document.querySelector('#dist').value='dist-30';document.querySelector('#app form').requestSubmit()")
  await until("location.hash==='#/'")
  const {targetId}=await send('Target.createTarget',{url:base+'#/community'})
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true})
  const tab=async expr=>(await send('Runtime.evaluate',{expression:expr,returnByValue:true},sessionId))?.result?.value
  const tabUntil=async expr=>{
    for(let i=0;i<100;i++){
      try{if(await tab(expr))return}catch{}
      await wait(100)
    }
    throw Error('Other tab timed out: '+expr)
  }
  await tabUntil('document.querySelector("[data-act=save]")?.getAttribute("aria-pressed")==="true"')
  await logout()
  const home='location.hash==="#/" && !!document.querySelector("#planet")'
  await tabUntil(home)
  await go('library/0')
  assert.match(await page(),/Page 2/)
  const userB=await login('b',true)
  assert.notEqual(userA,userB)
  assert.equal(await ev('document.querySelector("#countryCode").textContent'),'BD')
  await cleanUser()
  await go('district')
  assert.notEqual(await ev("document.querySelector('#dist').value"),'dist-30')
  await tab('location.hash="#/community"')
  await tabUntil('document.querySelector("[data-act=save]")?.getAttribute("aria-pressed")==="false"')
  await logout();await tabUntil(home)
  assert.equal(await login('a',false),userA)
  assert.equal(await ev('document.querySelector("#countryCode").textContent'),'IN')
  await tab('location.hash="#/community"')
  await tabUntil('document.querySelector("[data-act=save]")?.getAttribute("aria-pressed")==="true"')
  await send('Target.closeTarget',{targetId})
  await go('library/0')
  assert.match(await page(),/Page 3/)
  assert.equal(await has('#lbSave'),'true')
  await go('world-news/0')
  assert.equal(await has('#wnFollow'),'true')
  await go('study')
  assert(await ev('!!document.querySelector(".csContinue")'))
  await go('quiz')
  assert(await ev('document.body.innerText.includes("Best score")'))
  await go('community')
  assert.equal(await has('[data-act=save]'),'true')
  assert.equal((await get(userA,'courses'))[courses[0].id].attempts.length,1)
  console.log('Guest, A, B, logout, re-login, cross-tab, private progress PASS')
  const library=copy('library')
  library.wmBooks.reverse()
  library.wmBooks.unshift(['unregistered',0,'new','x','y','z'])
  fixtures.set('data/library.json',JSON.stringify(library))
  await open('library/0')
  await until('!!document.querySelector(".lbHint")')
  assert.equal(await ev('document.querySelector(".lbIntro h1").textContent'),copy('library').wmBooks[0][0])
  assert.match(await page(),/Page 3/)
  library.wmBooks.pop()
  fixtures.set('data/library.json',JSON.stringify(library))
  await open('library/0')
  await until('document.body.innerText.includes("Content unavailable")')
  await go('library/'+books[0].id)
  assert(await ev('document.body.innerText.includes("Content unavailable")'))
  await go('library')
  assert(!await ev('!!document.querySelector("[data-read=\\\"0\\\"]")'))
  for(const [key,value] of Object.entries(legacy))assert.equal(await ev("localStorage.getItem('"+key+"')"),value)
  console.log('Numeric and permanent routes, insertion, deletion, intact legacy PASS')
})
