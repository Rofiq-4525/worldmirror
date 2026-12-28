import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import ts from 'typescript'

const site='https://preview.example.test'
const expected=crypto.randomUUID()
const note={place:'Fixture',date:'2026-12-28',body:'Example'}
function load(path,session){
  const source=readFileSync(path,'utf8')
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
  const handlers={}
  const require=createRequire(import.meta.url)
  Function('require','exports',outputText)(name=>name.endsWith('/session')?session:require(name),handlers)
  return handlers
}
function fixture(rows=[]){
  const calls=[]
  const db={
    auth:{signInWithPassword:async()=>({error:null}),signOut:async()=>({error:null})},
    from(name){
      assert.equal(name,'wm_notes')
      return {
        insert(row){calls.push(row);return this},
        update(row){calls.push(row);return this},
        delete(){return this},
        eq(key,value){calls.push([key,value]);return this},
        select(fields,options){
          if(options?.head)calls.push([fields,options])
          return this
        },
        count:rows.length,
        order(field,options){calls.push([field,options.ascending]);return this},
        or(filter){calls.push(filter);return this},
        limit(n){calls.push(n);return {data:rows.slice(0,n)}},
        single(){return {data:{...note,id:crypto.randomUUID(),version:1}}},
        maybeSingle(){return {data:null}}
      }
    }
  }
  const session={client:async()=>db,enabled:true,headers:{},site,identity:async()=>({uid:expected})}
  const handlers=load('src/app/api/wm/route.ts',session)
  const post=(body,origin=site)=>handlers.POST(new Request(site+'/api/wm',{
    method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)
  }))
  return {session,post,calls,handlers,db}
}

test('reject foreign origins, invalid dates, owner injection, photos and account changes',async()=>{
  const {post,calls,session}=fixture()
  const row={op:'create',expected,...note}
  assert.equal((await post(row,'https://other.example.test')).status,403)
  for(const extra of [{owner_id:expected},{photo:'x'},{date:'2025-02-29'},{body:'  '}])
    assert.equal((await post({...row,...extra})).status,400)
  assert.equal((await post({...row,expected:crypto.randomUUID()})).status,401)
  session.identity=async()=>null
  assert.equal((await post(row)).status,401)
  assert.deepEqual(calls,[])
})
test('derive owner and require both owner and version for edits and deletion',async()=>{
  const {post,calls}=fixture()
  assert.equal((await post({op:'create',expected,...note})).status,201)
  assert.deepEqual(calls.pop(),{owner_id:expected,...note})
  for(const op of ['update','delete']){
    const id=crypto.randomUUID()
    assert.equal((await post({op,expected,id,version:2,...op==='update'?note:{}})).status,409)
    assert.deepEqual(calls.slice(-3),[['owner_id',expected],['id',id],['version',2]])
  }
})

test('bound streamed JSON by actual bytes, including split Bengali text',async()=>{
  const {handlers,session,calls}=fixture()
  const request=(chunks,headers={})=>new Request(site+'/api/wm',{
    method:'POST',headers:{origin:site,'content-type':'application/json',...headers},
    body:new ReadableStream({start(controller){
      for(const chunk of chunks)controller.enqueue(chunk)
      controller.close()
    }}),duplex:'half'
  })
  const raw=Buffer.from(JSON.stringify({op:'create',expected,...note,body:'বাংলা'}))
  const split=raw.indexOf('বা')+1
  const chunks=[raw.subarray(0,split),raw.subarray(split),Buffer.alloc(90000-raw.length,32)]
  assert.equal((await handlers.POST(request(chunks))).status,201)
  assert.equal(calls[0].body,'বাংলা')
  let opened=false
  session.client=()=>{opened=true;throw Error()}
  for(const headers of [{},{'content-length':'3'}]){
    assert.equal((await handlers.POST(request([...chunks,Buffer.from(' ')],headers))).status,413)
  }
  assert.equal((await handlers.POST(request([raw],{'content-length':'90001'}))).status,413)
  assert.equal((await handlers.POST(request([raw],{'content-type':'text/plain'}))).status,415)
  const malformed=Buffer.from(raw)
  malformed[split]=255
  for(const data of [malformed,Buffer.from('{'),Buffer.alloc(0)])
    assert.equal((await handlers.POST(request([data]))).status,400)
  assert.equal(opened,false)
})

test('profile reads a count only, diary reads bounded pages ordered by date and id',async()=>{
  const rows=Array.from({length:41},()=>({...note,id:crypto.randomUUID(),version:1})).sort((a,b)=>a.id.localeCompare(b.id))
  const {post,calls}=fixture(rows)
  assert.deepEqual(await (await post({op:'count',expected})).json(),{count:41})
  assert.deepEqual(calls.splice(0),[['id',{count:'exact',head:true}],['owner_id',expected]])
  const first=await (await post({op:'list',expected})).json()
  const after={date:note.date,id:rows[39].id}
  assert.deepEqual(first,{notes:rows.slice(0,40),next:after})
  assert.deepEqual(calls,[['owner_id',expected],['date',false],['id',true],41])
  const last=fixture(rows.slice(40))
  assert.deepEqual(await (await last.post({op:'list',expected,after})).json(),{notes:rows.slice(40),next:null})
  assert.equal(last.calls[3],'date.lt.'+after.date+',and(date.eq.'+after.date+',id.gt.'+after.id+')')
  for(const invalid of [{...after,id:'bad'},{...after,date:'2026-02-29'},{...after,owner_id:expected}])
    assert.equal((await post({op:'list',expected,after:invalid})).status,400)
  for(const op of ['count','list'])
    assert.equal((await post({op,expected:crypto.randomUUID()})).status,401)
})

test('callbacks stay on staging and only valid exchanges start recovery',async()=>{
  const {session,db}=fixture()
  let exchanges=0
  db.auth.exchangeCodeForSession=async code=>{exchanges++;return {error:code!=='fixture'}}
  const {GET}=load('src/app/auth/callback/route.ts',session)
  for(const [url,route] of [
    [site+'/auth/callback','expired'],
    ['https://other.example.test/auth/callback?code=fixture','expired'],
    [site+'/auth/callback?code=old&flow=reset','expired'],
    [site+'/auth/callback?code=fixture&flow=reset','reset'],
    [site+'/auth/callback?code=fixture&next=https://other.example.test','account']
  ]){
    const result=await GET(new Request(url))
    assert.equal(result.status,303)
    assert.equal(result.headers.get('location'),site+'/#/'+route)
  }
  assert.equal(exchanges,3)
  session.enabled=false
  assert.equal((await GET(new Request(site+'/auth/callback?code=fixture'))).status,404)
  assert.equal(exchanges,3)
})

test('Google uses only the configured Supabase authorization endpoint and an SSR PKCE cookie',async()=>{
  const {post,session,db}=fixture()
  const {createServerClient}=await import('@supabase/ssr')
  const authOrigin='https://fixture.supabase.co'
  session.authOrigin=authOrigin
  const writes=[]
  const sdk=createServerClient(authOrigin,'sb_publishable_fixture',{
    cookies:{getAll:()=>[],setAll:values=>writes.push(...values)},
    global:{fetch:async()=>{throw Error('Unexpected external request')}}
  })
  db.auth.signInWithOAuth=options=>sdk.auth.signInWithOAuth(options)
  session.googleEnabled=async()=>false
  assert.deepEqual(await (await post({op:'googleStatus'})).json(),{available:false})
  assert.equal((await post({op:'google'})).status,503)
  session.googleEnabled=async()=>true
  assert.equal((await post({op:'google'},'https://other.example.test')).status,403)
  assert.equal((await post({op:'google',redirectTo:site})).status,400)
  assert.equal(writes.length,0)
  const result=await post({op:'google'})
  assert.equal(result.status,200)
  const payload=await result.json()
  assert.deepEqual(Object.keys(payload),['url'])
  const url=new URL(payload.url)
  assert.equal(url.origin+url.pathname,authOrigin+'/auth/v1/authorize')
  assert.equal(url.searchParams.get('provider'),'google')
  assert.equal(url.searchParams.get('redirect_to'),site+'/auth/callback')
  assert.equal(url.searchParams.get('code_challenge_method'),'s256')
  assert.ok(url.searchParams.get('code_challenge'))
  assert.ok(writes.some(cookie=>cookie.name.endsWith('-code-verifier')&&cookie.value))
  url.hostname='other.example.test'
  db.auth.signInWithOAuth=async()=>({data:{url:url.href},error:null})
  assert.equal((await post({op:'google'})).status,503)
  session.enabled=false
  assert.equal((await post({op:'google'})).status,404)
})

test('cancelling OAuth returns to sign-in without an exchange',async()=>{
  const {session}=fixture()
  let called=false
  session.client=async()=>{called=true;throw Error()}
  const {GET}=load('src/app/auth/callback/route.ts',session)
  const result=await GET(new Request(site+'/auth/callback?error=access_denied&code=ignored'))
  assert.equal(result.headers.get('location'),site+'/#/account')
  assert.equal(called,false)
})
