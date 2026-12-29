// Exercise the real React forms and router without a live session or email.
const assert=require('node:assert/strict')
const fs=require('node:fs')
require('./browser.cjs')('Staging',async({open,go,ev,click,until,fixtures,send})=>{
  const source=fs.readFileSync('out/core/engine.js','utf8')
  const user={uid:crypto.randomUUID(),displayName:'Fixture',email:'fixture@example.invalid'}
  const first={id:crypto.randomUUID(),version:1,place:'One',date:'2026-12-28',body:'First'}
  const second={...first,id:crypto.randomUUID(),place:'Two',body:'Second'}
  const stub=`
    window.calls=[]
    const remote=async (op,data)=>{
      window.calls.push(op||'session')
      if(!op)return {user:localStorage.getItem('test-login')?${JSON.stringify(user)}:null}
      if(op==='publicFeed')return {posts:window.emptyFeed?[]:[{
        id:'58117a14-63a2-45c2-bfe3-da6dde41cea2',topic_id:'topic-7773c2be-d7db-4430-b338-eb17b7cf1280',
        owner_id:'fd55d5f8-1b5c-4370-b73d-4ced339adbea',title:'',body:'Public fixture'
      }],comments:[],cards:[],next:null}
      if(op==='activity'&&data.action.kind==='load')return {catalog:{},payload:null,version:0}
      if(op==='googleStatus')return {available:!!window.testGoogle}
      if(op==='google')throw 'Provider unavailable'
      if(op==='recover')return {}
      if(data.expected!==${JSON.stringify(user.uid)})throw Error('Invalid owner')
      if(op==='pilot')return {panel:{members:[{email:'guest@example.invalid',state:data.change.action==='pause'?'Paused':'Active'}]}}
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
  await until('document.querySelector("#app small")?.textContent.includes("Google sign-in is unavailable")')
  assert(await ev('document.querySelector("#googleSignIn").disabled && !document.querySelector("#submit").disabled'))
  await ev('window.testGoogle=true')
  await click('#switch')
  await until('document.querySelector("#googleSignIn")?.disabled===false && !!document.querySelector("[name=nick]")')
  await click('#switch')
  await until('document.querySelector("#googleSignIn")?.disabled===false && !document.querySelector("[name=nick]")')
  for(const width of [360,1366]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:800,mobile:width<600,deviceScaleFactor:1})
    assert(await ev('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#googleSignIn").getBoundingClientRect().height>=40'))
  }
  await click('#googleSignIn')
  await until('document.querySelector("#error")?.textContent==="Provider unavailable" && !document.querySelector("#submit").disabled')
  assert.deepEqual(await ev('window.calls'),['session','googleStatus','googleStatus','googleStatus','google'])
  await click('form.panel > button[type=button]')
  await until('document.querySelector("#submit")?.textContent==="Send reset link"')
  assert.equal(await ev('!!document.querySelector("#googleSignIn")'),false)
  await ev('document.querySelector("[name=email]").value="fixture@example.invalid"')
  await click('#submit')
  await until('!!document.querySelector("#app [role=status] button")')
  await click('#app [role=status] button')
  await until('document.querySelector("#submit")?.textContent==="Sign in" && !document.querySelector("#submit").disabled')
  await until('document.querySelector("#googleSignIn")?.disabled===false')
  assert.deepEqual(await ev('window.calls.slice(-2)'),['recover','googleStatus'])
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
  fixtures.set('core/engine.js',source.replace('const remote=wmData.remote',stub+';wmData.pilot=true;window.testGoogle=true'))
  await open('account')
  await until('document.querySelector("#googleSignIn")?.disabled===false')
  assert(await ev('document.querySelector("#app").textContent.includes("Sign in with Google to join")'))
  assert.deepEqual(await ev('Array.from(document.querySelectorAll("#app input, #submit, #switch"), el=>[el.id,el.type])'),[['q','search']])
  await go('reset')
  await until('document.querySelector("#googleSignIn")?.disabled===false')
  assert.equal(await ev('document.querySelectorAll("[data-account] input, #submit, #switch").length'),0)
  await ev('localStorage.setItem("test-login","yes")')
  await open('account')
  await until('!!document.querySelector("[data-account] summary")')
  await click('[data-account] summary')
  assert.equal(await ev('document.querySelectorAll("[data-account] input").length'),0)
  await until('document.querySelector("[data-account] summary").textContent.includes("1 active")')
  await click('[data-account] details div button')
  await until('document.querySelector("[data-account] summary").textContent.includes("0 active")')
  await click('[data-account] details div button')
  await until('document.querySelector("[data-account] summary").textContent.includes("1 active")')
  await ev(`(()=>{
    const original=window.fetch
    let item
    window.confirm=()=>true
    window.fetch=async(url,init)=>{
      if(url!=='/api/wm')return original(url,init)
      const {op,command}=JSON.parse(init.body)
      if(op!=='editor')throw Error('Unexpected operation')
      const {action}=command
      if(action==='list')return Response.json({editor:'Azim Ahmed',items:item?[item]:[],total:item?1:0})
      if(action==='draft')item={section:command.section,id:crypto.randomUUID(),version:1,draft:command.doc,history:[]}
      if(action==='publish')item={...item,live:item.draft,draft:null,version:2}
      if(action==='withdraw')item={...item,draft:item.live,live:null,version:3}
      return Response.json({})
    }
  })()`)
  const desk='[data-account] details:nth-of-type(2)'
  await click(desk+' summary')
  await until('document.querySelector("[data-account]").textContent.includes("No drafts yet.")')
  await click(desk+' button')
  await until('!!document.querySelector("[name=title]")')
  await ev(`(()=>{
    for(const [name,value] of Object.entries({title:'Fixture story',body:'Temporary article',link:'https://example.org/story'})){
      document.querySelector('[name='+name+']').value=value
    }
    document.querySelector('[name=title]').form.requestSubmit()
  })()`)
  await until('document.querySelector("[data-account]").textContent.includes("Approve & publish")')
  await click(desk+' section button:nth-child(2)')
  await until('document.querySelector("[data-account]").textContent.includes("Withdraw")')
  await click(desk+' section button:nth-child(2)')
  await until('document.querySelector("[data-account]").textContent.includes("Approve & publish")')
  await ev(`(()=>{
    const original=window.fetch
    const staff={login:'fixture',name:'Test editor',kind:'person',active:true,publish:false,sections:['region'],revision:1}
    let signed=false
    window.fetch=async(url,init)=>{
      if(url!=='/api/team')return original(url,init)
      const {op,command}=JSON.parse(init.body)
      if(op==='team')return Response.json({members:[staff]})
      if(op==='login'){signed=true;return Response.json({})}
      if(!signed)return Response.json({},{status:401})
      if(command.action==='session')return Response.json(staff)
      if(command.action==='logout'){signed=false;return Response.json({})}
      return Response.json({total:0,items:[]})
    }
  })()`)
  await click('[data-nav="super-admin"]')
  await until('document.querySelector("#app").textContent.includes("Test editor")')
  assert(await ev('location.hash==="#/super-admin"'))
  await go('admin')
  await until('document.querySelector("[name=login]")?.form.querySelector("button")?.disabled===false')
  await ev(`(()=>{const el=document.querySelector("[name=login]");el.value='fixture';el.form.elements.password.value=crypto.randomUUID();el.form.requestSubmit()})()`)
  await until('document.querySelector("#app").textContent.includes("Draft only")')
  await click('#app details summary')
  await until('document.querySelector("#app").textContent.includes("No drafts yet.")')
  await click('#app details button')
  await until('!!document.querySelector("[name=place]")')
  assert.equal(await ev('document.querySelector("#app details form select").options.length'),1)
  for(const name of ['news','library','courses'])fixtures.set('data/'+name+'.json',fs.readFileSync('data/live/'+name+'.json'))
  const community=JSON.parse(fs.readFileSync('data/community.json'))
  community.cmSeed=[]
  fixtures.set('data/community.json',JSON.stringify(community))
  for(const member of [true,false]){
    if(!member)await ev('localStorage.removeItem("test-login")')
    for(const [route,word] of [['world-news','news'],['library','books'],['study','courses'],['quiz','courses']]){
      await open(route)
      if(route==='study'||route==='quiz'){
        await until('document.querySelectorAll(".csTile img").length===13')
        assert.equal(await ev('document.querySelector(".csTile b").textContent'),'Comparative Ideology Study')
        await click('.csTile')
        if(!member){
          const selector=route==='study'?'[data-cs=complete]':'[data-answer="0"]'
          await click(selector)
          await until('!!document.querySelector("#joinMirror")')
          await click('#joinMirror section > button')
          continue
        }
        if(route==='study'){
          await until('document.querySelectorAll("[data-lesson]").length===2')
          await click('[data-cs=complete]')
          await until('document.querySelectorAll("[data-lesson]")[1]?.getAttribute("aria-pressed")==="true"')
        }else{
          await until('document.querySelectorAll("[data-answer]").length===3')
          await click('[data-answer="0"]')
          await click('[data-cs=next]')
          await click('[data-answer="1"]')
          await click('[data-cs=next]')
          await until('document.querySelector(".csBody h2")?.textContent==="Score · 2 / 2"')
        }
        continue
      }
      if(route==='library'){
        await until('document.querySelectorAll(".sampleShelf article").length===7')
        assert.equal(await ev('document.querySelectorAll(".sampleShelf a[download]").length'),7)
        await click('[data-kind="1"]')
        await until('document.querySelectorAll(".sampleShelf article").length===26')
        assert.deepEqual(await ev('Array.from(document.querySelectorAll(".sampleShelf section"),s=>s.querySelectorAll("article").length)'),[12,7,7])
        await click('[data-kind="0"]')
        await until('document.querySelectorAll(".sampleShelf article").length===7')
        continue
      }
      await until('document.querySelector(".wnEmpty")?.textContent.includes("No '+word+' published yet.")')
      assert.equal(await ev('document.querySelectorAll(".wnDemo,.wnCard,.lbTile,.csHero").length'),0)
    }
  }
  await open('community')
  await until('!!document.querySelector(".cmCard")')
  assert(await ev('window.calls.includes("publicFeed")'))
  assert.equal(await ev('document.querySelectorAll(".cmCard").length'),1)
  assert(await ev('document.querySelector(".cmCard").textContent.includes("Public fixture")'))
  for(const selector of ['[data-act=write]','[data-act=like]','[data-act=comment]','[data-act=save]','[data-follow]','#notebookBtn']){
    await click(selector)
    await until('document.querySelector("#joinGoogle")?.disabled===false')
    await click('#joinMirror section > button')
    await until('!document.querySelector("#joinMirror")')
    assert.equal(await ev('location.hash'),'#/community')
  }
  assert.equal(await ev('document.querySelector("[data-act=like]").getAttribute("aria-pressed")'),'false')
  assert.equal(await ev('window.calls.includes("activity")'),false)
  await click('[data-act=read]')
  await until('!!document.querySelector(".cmBack")')
  assert.equal(await ev('!!document.querySelector("#joinMirror")'),false)
})
