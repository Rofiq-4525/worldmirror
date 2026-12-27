import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import ts from 'typescript'

const site='https://preview.example.test'
const expected=crypto.randomUUID()
const note={place:'Fixture',date:'2026-12-28',body:'Example'}
function fixture(){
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
        select(){return this},
        single(){return {data:{...note,id:crypto.randomUUID(),version:1}}},
        maybeSingle(){return {data:null}}
      }
    }
  }
  const session={client:async()=>db,enabled:true,headers:{},site,identity:async()=>({uid:expected})}
  const source=readFileSync('src/app/api/wm/route.ts','utf8')
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
  const handlers={}
  const require=createRequire(import.meta.url)
  Function('require','exports',outputText)(name=>name.endsWith('/session')?session:require(name),handlers)
  const post=(body,origin=site)=>handlers.POST(new Request(site+'/api/wm',{
    method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)
  }))
  return {session,post,calls}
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
