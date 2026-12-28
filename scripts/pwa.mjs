import sharp from 'sharp'
import {mkdir,readFile,writeFile} from 'node:fs/promises'

await mkdir('public/pwa',{recursive:true})
for(const [name,size,ratio] of [['icon-192',192,.92],['icon-512',512,.92],['maskable',512,.78],['apple',180,.84]]){
  const width=Math.round(size*ratio)
  const image=await sharp('public/worldmirror.svg').resize(width,width).png().toBuffer()
  await sharp({create:{width:size,height:size,channels:3,background:'#ffffff'}})
    .composite([{input:image,gravity:'centre'}]).png().toFile('public/pwa/'+name+'.png')
}
const {atlas,countryFacts}=JSON.parse(await readFile('data/countries.json','utf8'))
const rows=Object.entries(countryFacts).map(([id,[capital,,,,currencies,phone]])=>
  [id,...atlas[1][id].slice(0,2),capital,currencies.join(', '),phone])
await writeFile('public/pwa/countries.json',JSON.stringify(rows))
