// Test-only in-memory transport backed by this disposable browser profile.
// No reads or writes to a real account, even for the community publishing flow.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {books,courses}=require('../core/identity.js')
const {wmCourses}=require('../data/courses.json')
require('./browser.cjs')('MemberActivity',async({open,go,click,ev,until,fixtures,send})=>{
  const source=fs.readFileSync('out/core/engine.js','utf8')
  const a=crypto.randomUUID(),b=crypto.randomUUID()
  const stub=`
    const owner=localStorage.getItem('test-as')||'${a}'
    const remote=async (op,fields)=>{
      if(!op)return {user:{uid:owner,displayName:'Tester',email:'fixture@example.invalid'}}
      if(op!=='activity'||fields.expected!==owner)throw Error('Wrong session')
      const x=fields.action
      const key='server-'+owner+'-'+x.section
      const previous=JSON.parse(localStorage.getItem(key)||'{"version":0}')
      const feed=JSON.parse(localStorage.getItem('server-feed')||'{"posts":[],"comments":[],"cards":[],"next":null}')
      if(x.kind==='load'){
        const name=x.section==='reading'?'library':x.section
        const catalog=await (await fetch('data/'+name+'.json')).json()
        if(x.section==='reading')catalog.cmPeople=(await (await fetch('data/community.json')).json()).cmPeople
        if(x.section==='courses')catalog.wmBooks=(await (await fetch('data/library.json')).json()).wmBooks
        return {catalog,...previous}
      }
      if(x.kind==='feed')return feed
      if(x.kind==='save'){
        if(previous.version!==x.version)throw Object.assign(Error(),{name:'NoteConflict'})
        const row={version:x.version+1,payload:x.payload}
        localStorage.setItem(key,JSON.stringify(row))
        return row
      }
      const id=crypto.randomUUID()
      if(x.kind==='post')feed.posts.unshift({id,owner_id:owner,topic_id:x.topic,body:x.body,title:x.title})
      else if(x.kind==='comment')feed.comments.push({id,owner_id:owner,post_id:x.target,body:x.body})
      else if(x.kind==='profile')feed.cards.push({owner_id:owner,nickname:x.nickname,interests:x.interests,bio:x.bio,version:1})
      else throw Error('Unexpected operation')
      localStorage.setItem('server-feed',JSON.stringify(feed))
      return {id,version:1}
    }`
  fixtures.set('core/engine.js',source.replace('const remote=wmData.remote',stub))
  const field=(selector,text)=>ev('document.querySelector('+JSON.stringify(selector)+').value='+JSON.stringify(text))
  const saved=section=>ev('JSON.parse(localStorage.getItem("server-'+a+'-'+section+'")).payload')
  const switchUser=uid=>ev('localStorage.setItem("test-as","'+uid+'")')
  const submit=async()=>{await click('.cmPrimary');await until('!document.querySelector(".cmSheet[open]") && !history.state?.layer')}
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:830,mobile:true,deviceScaleFactor:1})
  await open('community/profile-3')
  await until('!!document.querySelector("[data-act=edit]")')
  await click('[data-act=edit]')
  await field('input[name=name]','Reader A')
  await field('[name=bio]','Public bio')
  await click('[name=interests]')
  await submit()
  await click('[data-act=write]')
  await field('[name=body]','Members only')
  await submit()
  await until('document.querySelector(".cmCard p")?.textContent==="Members only"')
  await click('[data-act=save]')
  const post=await ev('document.querySelector(".cmCard").dataset.id')
  assert.deepEqual((await saved('community')).saved,[post])
  await go('library/0')
  await until('!!document.querySelector("#lbSave")')
  await click('#lbSave')
  await click('.lbTurn button:last-child')
  assert.equal((await saved('reading')).pages[books[0].edition],1)
  await go('study/0')
  await until('!!document.querySelector("[data-cs=complete]")')
  await click('[data-cs=complete]')
  await click('[data-cs=complete]')
  await until('!!document.querySelector(".csAnswer")')
  for(const lesson of wmCourses[0].slice(3,-1)){
    await click('[data-answer="'+lesson[5]+'"]')
    await click('[data-cs=next]')
  }
  const course=(await saved('courses'))[courses[0].id]
  assert.equal(course.score,2)
  assert.deepEqual(course.done,courses[0].lessons)
  assert.equal(course.attempts.length,1)
  await switchUser(b)
  await open('community/'+post)
  await until('document.querySelector(".cmAuthor b")?.textContent==="Reader A"')
  assert.equal(await ev('document.querySelector("[data-act=save]").getAttribute("aria-pressed")'),'false')
  await click('[data-act=comment]')
  await field('.cmSheet textarea','Response B')
  await click('.cmPrimary')
  await until('document.querySelector(".cmReplies p")?.textContent.includes("Response B")')
  await click('.wnClose')
  await until('!history.state?.layer')
  await click('.cmAuthor')
  await until('location.hash==="#/community/member-'+a+'" && document.querySelector(".cmInfo p")?.textContent==="Public bio"')
  await click('[data-follow]')
  await go('library/0')
  await until('document.querySelector(".lbHint")?.textContent.includes("Page 1")')
  assert.equal(await ev('document.querySelector("#lbSave").getAttribute("aria-pressed")'),'false')
  await switchUser(a)
  await open('library/0')
  await until('document.querySelector(".lbHint")?.textContent.includes("Page 2")')
  assert.equal(await ev('document.querySelector("#lbSave").getAttribute("aria-pressed")'),'true')
  await go('community/'+post)
  await until('document.querySelector("[data-act=save]")?.getAttribute("aria-pressed")==="true"')
  await click('[data-act=comment]')
  await until('document.querySelector(".cmReplies p")?.textContent==="MemberResponse B"')
  assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true)
  console.log('Member publishing, private saves, comments, profile links, reading and quizzes OK')
})
