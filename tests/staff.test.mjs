import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import ts from 'typescript'

const origin='https://example.invalid'
function endpoint(){
  const code=readFileSync('src/app/api/team/route.ts','utf8')
  const js=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  const require=createRequire(import.meta.url),api={},cookies=new Map(),calls=[]
  const uid=crypto.randomUUID()
  const db={rpc:async(name,args)=>{
    calls.push({name,args})
    if(name==='wm_staff_login')return {data:crypto.randomUUID()}
    if(name==='wm_file')return {data:{mime:'application/pdf',bytes:'JVBERi0xLjQK'}}
    return {data:{ok:true}}
  }}
  const auth={pilot:true,enabled:true,site:origin,client:async()=>db,guestClient:()=>db,identity:async()=>({uid})}
  const jar={get:name=>cookies.get(name),set:(name,value,options)=>cookies.set(name,{value,options})}
  Function('require','exports',js)(id=>id==='next/headers'?{cookies:async()=>jar}:id.endsWith('/session')?auth:require(id),api)
  const post=(body,from=origin)=>api.POST(new Request(origin+'/api/team',{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(body)}))
  return {post,api,cookies,calls,uid}
}
test('separate staff session, origin, owner identity and file disposition',async()=>{
  const {post,api,cookies,calls,uid}=endpoint()
  const command={action:'list',offset:0}
  const staff={op:'staff',command}
  assert.equal((await post(staff)).status,401)
  assert.equal((await post(staff,'https://foreign.invalid')).status,403)
  assert.equal((await post({op:'team',command:{action:'list'},expected:crypto.randomUUID()})).status,403)
  assert.equal(calls.length,0)
  assert.equal((await post({op:'team',command:{action:'list'},expected:uid})).status,200)
  const response=await post({op:'login',login:'tester',password:crypto.randomUUID()})
  assert.deepEqual(await response.json(),{})
  const [session]=cookies.values()
  assert(session.options.httpOnly&&session.options.secure&&session.options.sameSite==='strict')
  assert.equal((await post(staff)).status,200)
  assert.equal(calls.at(-1).args.bearer,session.value)
  const file=await api.GET(new Request(origin+'/api/team?file='+uid))
  assert.match(file.headers.get('Content-Disposition'),/^attachment/)
  assert.equal(file.headers.get('X-Content-Type-Options'),'nosniff')
  await post({op:'staff',command:{action:'logout'}})
  assert.equal((await post(staff)).status,401)
})
