const text=v=>typeof v==='string'&&v.trim().length>0
const array=Array.isArray
const record=v=>v!==null&&typeof v==='object'&&!array(v)
const index=(n,limit)=>Number.isInteger(n)&&n>=0&&n<limit
function check(valid,key){
  if(!valid)throw Error('Invalid '+key)
}

export function checkRow(key,row,def,tables){
  if(key==='cmSeed'){
    check(record(row)&&row.id===def.alias&&text(row.body)&&typeof row.title==='string'&&
      index(row.author,tables.cmPeople.length)&&index(row.topic,tables.cmTopics.length),key)
  }else if(key==='cmTopics')check(text(row),key)
  else if(key==='cmPeople')check(row.length===4&&row.every(x=>typeof x==='string')&&text(row[0]),key)
  else if(key==='wmStories')check(row.length===4&&row.every(text)&&/^[A-Z]{2}$/.test(row[0]),key)
  else if(key==='wmBooks')check(row.length===6&&index(row[1],tables.cmPeople.length)&&row.every((v,i)=>i===1||text(v)),key)
  else if(key==='wmCourses'){
    const linked=def.book===null ? row[0]===-1 : index(row[0],tables.wmBooks.length)&&tables.wmBooks[row[0]].id===def.book
    check(linked&&
      text(row[1])&&text(row[2])&&row.length===3+def.lessons.length,key)
    for(const lesson of row.slice(3)){
      check(array(lesson)&&lesson.length===6&&lesson.slice(0,4).every(text)&&
        array(lesson[4])&&lesson[4].length===3&&lesson[4].every(text)&&index(lesson[5],3),'lesson')
    }
  }
}

export function regionIndex(data){
  const rows=new Map()
  const levels=['division','district','upazila','union','village']
  function add(id,parent,level,name,en){
    check(text(id)&&!rows.has(id)&&!Object.hasOwn(Object.prototype,id)&&text(name)&&typeof en==='string'&&text(level),'region')
    rows.set(id,{parent,level})
  }
  for(const [i,key] of ['RAW_DIVISIONS','RAW_DISTRICTS','RAW_UPAZILAS','RAW_UNIONS','RAW_VILLAGES'].entries()){
    for(const r of data[key]){
      check(r.level===levels[i],key)
      add(r.id,r.parent,r.level,r.name_bn,r.name_en)
    }
  }
  for(const r of data.westBengal)add(...r)
  const parents={district:'division',upazila:'district',union:'upazila',village:'union',subdivision:'district',borough:'district',ward:'borough'}
  for(const {parent,level} of rows.values()){
    check(level==='division'?parent===null:Object.hasOwn(parents,level)&&rows.get(parent)?.level===parents[level],'region parent')
  }
  for(const [id,spots] of Object.entries(data.places)){
    check(rows.get(id)?.level==='district'&&array(spots)&&spots.length&&spots.every(p=>text(p.name)&&typeof p.description==='string'),'attraction')
  }
  return rows
}
function countries(data){
  const [zones,units]=data.atlas
  const visited=new Set()
  function visit(id){
    check(text(id)&&!visited.has(id)&&Object.hasOwn(units,id),'atlas relationship')
    visited.add(id)
    const [name,en,kids]=units[id]
    check(text(name)&&text(en)&&array(kids),'atlas unit')
    kids.forEach(visit)
  }
  for(const zone of Object.values(zones)){
    check(text(zone[0])&&text(zone[1])&&record(zone[4]),'atlas zone')
    for(const group of Object.values(zone[4])){
      check(text(group[0])&&text(group[1])&&array(group[2]),'atlas group')
      for(const code of group[2]){
        check(/^[A-Z]{2}$/.test(code)&&text(data.countryFlags[code])&&array(data.countryFacts[code]),'country')
        visit(code)
      }
    }
  }
  for(const [capital,area,pop,lang,codes,phone] of Object.values(data.countryFacts)){
    check(text(capital)&&Number.isFinite(area)&&Number.isFinite(pop)&&text(lang)&&text(phone)&&
      array(codes)&&codes.every(k=>Object.hasOwn(data.moneyBook,k)),'country facts')
  }
  for(const [name,pics] of Object.values(data.moneyBook)){
    check(text(name)&&array(pics)&&pics.every(p=>array(p)&&p.length===6&&text(p[0])&&p.every(x=>typeof x==='string')),'currency')
  }
  for(const story of Object.values(data.landStories)){
    check(text(story.name)&&text(story.title)&&array(story.paras)&&story.paras.every(text)&&
      array(story.pics)&&story.pics.every(p=>array(p)&&p.length===7&&text(p[6])),'gallery')
  }
  for(const groups of Object.values(data.civicData.countries)){
    check(array(groups)&&groups.every(group=>array(group)&&group.every(id=>{
      const person=data.civicData.people[id]
      return array(person)&&person.length===6&&person.every(x=>typeof x==='string')&&text(person[0])
    })),'civic references')
  }

}
function validateShapes(data){
  check(array(data.shapes)&&data.shapes.length,'shapes')
  for(const shape of data.shapes)check(array(shape)&&shape.length===7&&shape.slice(2,6).every(Number.isFinite)&&text(shape[6]),'shape')
}
export function validateDataset(name,data){
  if(name==='regions')regionIndex(data)
  if(name==='countries'||name==='atlas')countries(data)
  if(name==='countries'||name==='shapes')validateShapes(data)
  if(name==='media')for(const url of Object.values(data)){
    check(text(url)&&new URL(url).origin==='https://res.cloudinary.com','media URL')
  }
  if(name==='maps')check(text(data.gzip),'compressed map')
}
export function validateBoundaries(db){
  check(record(db)&&Object.keys(db).length,'boundaries')
  for(const list of Object.values(db)){
    check(array(list),'map rows')
    for(const [id,,box,color,path,size] of list){
      check(text(id)&&array(box)&&box.length===6&&box.every(Number.isFinite)&&Number.isFinite(color)&&text(path)&&Number.isFinite(size),'map row')
    }
  }
  return db
}
