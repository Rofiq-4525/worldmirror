import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {catalog} from '../scripts/catalog.mjs'
import {bindCatalog,resolveLink,permanent,revision,convert,courses} from '../core/identity.js'
import {validateDataset,validateBoundaries} from '../core/validation.js'
import {mergeNote,namespace} from '../core/storage.js'
import {selectExport,transfer,undoTransfer} from '../core/transfer.js'

const raw=name=>JSON.parse(readFileSync('data/'+name+'.json','utf8'))
const dataset=await catalog()
test('renames and reordering preserve registry links and lesson identity',async()=>{
  for(const [name,key,title,route] of [['library','wmBooks',0,'library'],['courses','wmCourses',1,'study'],['news','wmStories',1,'world-news']]){
    const source=raw(name),row=source[key][0]
    row[title]='Edited'
    if(name==='courses'){
      row[3][0]='Edited first lesson'
      ;[row[3],row[4]]=[row[4],row[3]]
    }
    source[key].reverse()
    const bound=await bindCatalog(source)
    assert.equal(bound[key][0][title],'Edited')
    assert.equal(resolveLink(route,permanent(route,0),{[name]:bound}),'0')
    if(name==='courses'){
      assert.equal(bound[key][0][3][0],'Edited first lesson')
      assert.equal(resolveLink('quiz',courses[0].quiz,{courses:bound}),'0')
    }
  }
  const community=raw('community')
  community.cmPeople[0][0]='Edited author'
  community.cmSeed[0].body='Edited post'
  community.cmTopics[0].label='Edited topic'
  const result=await bindCatalog(community)
  assert.equal(result.cmPeople[0][0],'Edited author')
  assert.equal(result.cmSeed[0].body,'Edited post')
  assert.equal(result.cmTopics[0],'Edited topic')
})
test('old v1 topics can still be read without metadata',async()=>{
  const previous=JSON.parse(readFileSync('tests/fixtures/topics-v1.json','utf8'))
  const legacy=await bindCatalog({cmTopics:[...previous].reverse()})
  assert.deepEqual(legacy.cmTopics,previous)
})
test('invalid IDs, references, region parents, map bounds and quiz choices are rejected',async()=>{
  const bad=raw('library')
  bad.wmBooks[0].at(-1).id=bad.wmBooks[1].at(-1).id
  await assert.rejects(bindCatalog(bad),/Duplicate/)
  const course=raw('courses')
  course.wmCourses[0][3][5]=9
  await assert.rejects(bindCatalog(course),/lesson/)
  const book=raw('library')
  book.wmBooks[0][1]=999
  await assert.rejects(bindCatalog(book),/wmBooks/)
  const regions=raw('regions')
  regions.RAW_DISTRICTS[0].parent='unknown'
  assert.throws(()=>validateDataset('regions',regions),/parent/)
  assert.throws(()=>validateBoundaries({x:[['a','',[],0,'M0',1]]}),/map row/)
})
const note={id:'a',place:'Test',body:'Synthetic',date:'2026-12-28',photo:''}
const owner='example',prefix=namespace('demo',owner)
const opts={owner,consent:true,catalog:dataset}
test('private transfer is opt-in, owner-scoped, repeatable and reversible',()=>{
  const current=JSON.stringify({revision,value:convert('reading',{pages:{0:1},last:[0],saved:[0]},true)})
  const source=selectExport({owner,approved:['district','places','notes','country','reading','wm.news.follow'],
    indexed:{'district:example':'dist-26','places:example':{'div-30':'dist-26'},'notes:example':[note]},
    local:{'wm.country':'BD',[prefix+'reading']:current,'wm.news.follow':'["BD"]'}})
  assert.throws(()=>transfer(source,{...opts,owner:'other'}))
  assert.throws(()=>transfer(source,{...opts,consent:false}))
  assert.throws(()=>selectExport({owner,approved:['identity']}))
  const target={[prefix+'notes']:[{...note,id:'b'}]}
  const dry=transfer(source,{...opts,target})
  assert.equal(dry.report.ready,6)
  assert.deepEqual(dry.snapshot,target)
  const staged=transfer(source,{...opts,target,apply:true})
  assert.equal(staged.report.applied,6)
  assert.equal(staged.snapshot[prefix+'notes'].length,2)
  assert.deepEqual(undoTransfer(staged.snapshot,staged.receipt,owner),target)
  const repeated=transfer(source,{...opts,target:staged.snapshot,apply:true})
  assert.equal(repeated.report.duplicates,6)
  assert.equal(repeated.report.applied,0)
  staged.snapshot[prefix+'notes'][1].body='Changed'
  assert.throws(()=>undoTransfer(staged.snapshot,staged.receipt,owner),/conflict/)
})
test('conflicts and invalid dates block the whole transfer',()=>{
  for(const incoming of [{...note,body:'Changed'},{...note,date:'2026-02-31'}]){
    const source=selectExport({owner,approved:['notes','country'],indexed:{'notes:example':[incoming]},local:{'wm.country':'BD'}})
    const target={[prefix+'notes']:[note]}
    const result=transfer(source,{...opts,target,apply:true})
    assert.equal(result.report.applied,0)
    assert.equal(result.report.invalid+result.report.conflicts,1)
    assert.deepEqual(result.snapshot,target)
  }
  assert.throws(()=>mergeNote([],note,note,false),{name:'NoteConflict'})
})

test('a stale local feature snapshot cannot replace a newer saved value',async()=>{
  const {createStorage}=await import('../core/storage.js')
  const data=new Map()
  globalThis.window={localStorage:{getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,v)},addEventListener(){}}
  globalThis.document={addEventListener(){}}
  try{
    const a=createStorage(),b=createStorage()
    for(const vault of [a,b]){
      vault.use('demo',owner)
      assert.deepEqual(vault.read('news',[]),[])
    }
    a.write('news',['BD'])
    assert.throws(()=>b.write('news',['IN']),{name:'StaleRecord'})
    assert.deepEqual(b.read('news',[]),['BD'])
  }finally{
    delete globalThis.window
    delete globalThis.document
  }
})
