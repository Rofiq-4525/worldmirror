import {validateBoundaries} from '../validation.js'
export function createGlobe({readData,wmData,rememberMap,record,personalWorld,atlas,region,navigate,$,
 personalButton,myCountries,atlasUrl,personalRegion,all,regionName,LEVEL_LABEL,childOf,myLevel,mapViews,currentKey}) {
// Natural Earth 1:10m Admin 1 (public domain), simplified.
// Bangladesh district and upazila boundaries: geoBoundaries gbOpen BGD-ADM2-16705992 and BGD-ADM3-5055444, BBS & OCHA ROAP 2020, CC BY 3.0 IGO https://creativecommons.org/licenses/by/3.0/igo/ . Simplified and grouped by division.
// West Bengal district extract: geoBoundaries IND-ADM2-76128533, Pathways Data Pvt. Ltd., lgdirectory.gov.in 2021. This independent simplified extract is under ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/
let boundaryCache
function boundaries(){
 if(!boundaryCache)boundaryCache=(async()=>{
 const encoded=(await readData("maps")).gzip
 let bytes
 if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded)
 else{
  const raw=atob(encoded)
  bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 }
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json().then(validateBoundaries)
 })().catch(error=>{boundaryCache=null;throw error})
 return boundaryCache
}
let maps
function texture(){
 if(!maps) maps=Promise.all([wmData.media.earth,wmData.media.clouds].map(async src=>{let im=new Image();im.crossOrigin="anonymous";im.src=src;await im.decode();return im})).then(([earth,cloud])=>{
 let c=document.createElement('canvas');c.width=2048;c.height=1024;let ctx=c.getContext('2d');ctx.drawImage(earth,0,0);ctx.globalAlpha=.55;ctx.drawImage(cloud,0,0,2048,1024);return ctx.getImageData(0,0,2048,1024).data}).catch(error=>{maps=null;throw error})
 return maps
}
async function globe(cv,lon,lat){
 let marker=null
 const map=await texture()
 if(!cv.isConnected)return
 const ctx=cv.getContext('2d'),n=cv.width,rad=n/2-.75,frame=ctx.createImageData(n,n),pixels=frame.data
 let uv=new Int32Array(n*n),light=new Float32Array(n*n),rim=new Float32Array(n*n),prev=-1000
 function project(){
 let angle=lat*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle)
 for(let i=0;i<n*n;i++){
 let x=(i%n+.5-n/2)/rad,y=(n/2-(i/n|0)-.5)/rad,z2=1-x*x-y*y
 if(z2<0)continue
 let z=Math.sqrt(z2),u=Math.atan2(x,z*co-y*si),v=Math.asin(Math.min(1,Math.max(-1,y*co+z*si)))
 uv[i]=Math.min(1023,Math.floor(512-v*1024/Math.PI))*2048+((1024+u*1024/Math.PI)&2047)
 light[i]=.21+1.04*Math.max(0,z*.86-x*.39+y*.32)**.62;rim[i]=(1-z)**3;pixels[4*i+3]=255
 }
 prev=lat
 }
 function paint(){
 if(prev!==lat)project()
 let offset=Math.round(lon*2048/360)
 for(let i=0;i<uv.length;i++){
 let j=i*4;if(!pixels[j+3])continue
 let k=((uv[i]&~2047)|((uv[i]+offset)&2047))*4,l=light[i],r=rim[i]
 pixels[j]=map[k]*l+52*r;pixels[j+1]=map[k+1]*l+102*r+7;pixels[j+2]=map[k+2]*l+125*r+13
 }ctx.putImageData(frame,0,0)
 if(marker){
 const d=Math.PI/180,a=lat*d,b=marker.latitude*d,h=(marker.longitude-lon)*d
 const z=Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(h)
 if(z>0){
 const x=n/2+rad*Math.cos(b)*Math.sin(h),y=n/2-rad*(Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(h))
 ctx.save();ctx.beginPath();ctx.arc(n/2,n/2,rad,0,2*Math.PI);ctx.clip()
 for(const [r,c] of [[22,'#ff503f66'],[12,'white'],[8,'#e63228']]){
 ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill()}
 ctx.restore()
 }
 }
 }
 paint();cv.removeAttribute("aria-busy");if(!cv.isConnected)return
 let dragFrame=0
 function schedulePaint(){
  if(!dragFrame)dragFrame=requestAnimationFrame(()=>{
   dragFrame=0
   if(cv.isConnected&&!unfolded)paint()
  })
 }
 let hit=cv.parentNode,drag=null,moved=false,last=0,auto=!matchMedia('(prefers-reduced-motion: reduce)').matches
 hit.onpointerdown=e=>{if(!e.isPrimary)return;hit.setPointerCapture(e.pointerId);moved=false;drag=[e.clientX,e.clientY,lon,lat]}
 hit.onpointermove=e=>{if(!drag||!e.isPrimary)return;let x=e.clientX-drag[0],y=e.clientY-drag[1];if(e.pointerType==='touch'&&!moved&&Math.abs(y)>Math.abs(x))return;if(Math.hypot(x,y)>5)moved=true;if(moved){lon=drag[2]-x*.48;lat=Math.min(90,Math.max(-90,drag[3]+y*.42));schedulePaint()}}
 hit.onpointerup=hit.onpointercancel=()=>drag=null
 let unfolded=false
 hit.onclick=e=>{if(!unfolded&&(!moved||!e.detail))openMap();moved=false}
 cv.enterMap=k=>{cv.pendingPlace=k;if(!unfolded)openMap()}
 if(cv.restorePath||cv.pendingPlace)await openMap();if(!cv.isConnected)return
 async function openMap(){
  if(unfolded)return
  unfolded=true
  if(!wmData.countries.shapes){
   hit.setAttribute('aria-busy','true')
   try{wmData.countries.shapes=(await readData('shapes')).shapes}
   catch{
    unfolded=false
    if(cv.isConnected)navigate('#/'+atlasUrl(cv.pendingPlace||'world'))
    return
   }finally{hit.removeAttribute('aria-busy')}
   if(!cv.isConnected)return
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  const restore=cv.restorePath;cv.restorePath=null
  if(!restore&&!cv.pendingPlace)rememberMap([])
  const panel=hit.parentNode,stage=document.createElement('div'),sheet=document.createElement('canvas')
  const initialH=panel.clientHeight,initialTop=cv.getBoundingClientRect().top-panel.getBoundingClientRect().top
  const direct=!!cv.pendingPlace
  const startSize=cv.getBoundingClientRect().height, startLon=((lon%360)+540)%360-180,startLat=lat
  stage.className='flatStage';stage.setAttribute('role','group');stage.setAttribute('aria-label','World map')
  sheet.setAttribute('aria-hidden','true');stage.append(sheet)
  const back=document.createElement('button')
  back.type='button';back.className='globeReturn'
  back.title='Back to the globe';back.setAttribute('aria-label',back.title)
  back.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 10l6 6M3 10h12a6 6 0 0 1 6 6v3"/></svg>'
  back.onclick=()=>{
   record(null)
   stage.endIntro?.();cv.pendingPlace=null;cv.enterMap=k=>{cv.pendingPlace=k;openMap()};personalWorld();stage.remove();back.remove();panel.classList.remove('unfolding')
   unfolded=false;drag=null;moved=false;paint();hit.focus({preventScroll:true})
  }
  const targetHeight=cv.pendingPlace?panel.clientWidth/(matchMedia('(max-width:650px)').matches?1.08:1.88):panel.clientWidth/aspectForWidth()
  function aspectForWidth(){return matchMedia('(min-width:650px)').matches?2:1.58}
  stage.style.height=initialH+'px'
  panel.classList.add('unfolding');panel.append(stage,back)
  const w=sheet.width=Math.min(680,2*Math.ceil(panel.clientWidth*.72)),h=sheet.height=w/2
  const brush=sheet.getContext('2d'),image=brush.createImageData(w,h),out=image.data,pi=Math.PI
  // Reduce the globe curvature to zero, progressively exposing the far hemisphere.
  function draw(t){
   const bend=1-t, turn=(1-t)**2,shift=Math.round(startLon*turn*2048/360)
   const tilt=startLat*turn*pi/180,ct=Math.cos(tilt),st=Math.sin(tilt)
   const scale=bend?Math.sin(bend*pi/2)/bend:pi/2
   const span=bend?Math.sin(Math.min(pi/2,bend*pi))/bend:pi
   const height=startSize+(targetHeight-startSize)*t
   stage.style.height=height+'px'
   stage.style.marginTop=initialTop*(1-t)+'px'
   stage.style.marginBottom=Math.max(0,initialH-initialTop-startSize)*(1-t)+'px'
   const sx=w*((1-t)*startSize/panel.clientWidth+t*.5)/(2*scale),sy=h/(2*scale)
   out.fill(0)
   for(let y=0;y<h;y++){
    const Y=(h/2-y-.5)/sy,v=bend?Math.asin(Y*bend)/bend:Y
    const ring=Math.cos(bend*v),limit=sx*ring*span
    const sv=Math.sin(v),cvv=Math.cos(v)
    for(let x=Math.max(0,Math.ceil(w/2-limit-.5));x<Math.min(w,w/2+limit-.5);x++){
     const X=(x+.5-w/2)/(sx*ring)
     let u=bend?Math.asin(Math.min(1,Math.max(-1,bend*X)))/bend:X,a=v
     if(tilt){
      const z=cvv*Math.cos(u)
      a=Math.asin(Math.min(1,Math.max(-1,sv*ct+z*st)))
      u=Math.atan2(cvv*Math.sin(u),z*ct-sv*st)
     }
     const k=4*(Math.min(1023,Math.floor(512-a*1024/pi))*2048+((1024+u*1024/pi+shift)&2047)),j=4*(y*w+x)
     const z=ring*Math.sqrt(Math.max(0,1-(bend*X)**2)),l=t+(.21+1.04*Math.max(0,z*.86-X*ring*bend*.39+Y*bend*.32)**.62)*bend,r=(1-z)**3*bend
     out[j]=map[k]*l+52*r;out[j+1]=map[k+1]*l+102*r+7;out[j+2]=map[k+2]*l+125*r+13;out[j+3]=255
    }
   }
   brush.putImageData(image,0,0)
   if(t>.48){const mix=Math.min(1,(t-.48)/.5);brush.save();brush.globalCompositeOperation='source-atop';brush.globalAlpha=mix*mix*(3-2*mix);brush.drawImage(pre,0,0,w,h);brush.restore()}
  }
  // Natural Earth 1:50m admin 0 polygons, coordinates in hundredths of a degree
  const shapes=wmData.countries.shapes.map(([key,name,color,x,y,size,path])=>({key,name,color,x:(x+180)/360,y:(90-y)/180,size,path:new Path2D(path)}));

  const pre=document.createElement('canvas');pre.width=Math.min(3000,Math.max(1440,panel.clientWidth*3));pre.height=pre.width/2
  let z=1,cx=.5,cy=.5
  const palette=['#f4f1e7','#e7f1df','#f6f3e9','#edf2de','#f6f1df','#e3efdb','#edf4e8','#f1eedf']
  let admin=[],active=null,fx=1
  function terrain(c,W,H,scale){
   c.setTransform(1,0,0,1,0,0);c.fillStyle='#a4d8f4';c.fillRect(0,0,W,H)
   c.setTransform(W*z*fx/36000,0,0,H*z/18000,W*(.5-z*fx*cx),H*(.5-z*cy))
   c.lineJoin='round';c.strokeStyle='#879b9e';c.lineWidth=36000*scale*(.46+Math.min(.55,z*.05))/(W*z)
   for(const a of shapes){
    if(a.size*z*z<.11)continue
    c.fillStyle=a.key==='AQ'||a.key==='GL'?'#f8fbff':palette[a.color]||palette[0]
    c.fill(a.path,'evenodd');c.stroke(a.path)
   }
   if(active?.level>=2){
    c.resetTransform();c.fillStyle='rgba(239,247,246,.57)';c.fillRect(0,0,W,H)
    const fills=['#d2eddf','#fae3bf','#d7e6fa','#e6dfef','#f8d8ce','#e6efc8','#ffefbd','#c4e8eb']
    const parts=admin.length?admin:[active.selected]
    for(let i=0;i<parts.length;i++){
     const r=parts[i],m=r.unit?3600000:36000
     if(r.unit&&(r.b[2]<360*(cx-.5/(z*fx))-180||r.b[0]>360*(cx+.5/(z*fx))-180))continue
     c.setTransform(W*z*fx/m,0,0,H*z*2/m,W*(.5-z*fx*cx),H*(.5-z*cy))
     c.fillStyle=fills[i%8];c.strokeStyle='#4a7971';c.lineWidth=m*scale*(admin.length?.85:1.6)/(W*z)
     c.fill(r.path,'evenodd');c.stroke(r.path)
    }
   }
   c.resetTransform()
   if(marker){
    const x=W*(.5+z*fx*((marker.longitude+180)/360-cx)),y=H*(.5+z*((90-marker.latitude)/180-cy))
    for(const [r,col] of [[12,'#197bff36'],[7,'white'],[5,'#1874ed']]){c.beginPath();c.arc(x,y,r*scale,0,Math.PI*2);c.fillStyle=col;c.fill()}
   }
  }
  if(!direct&&!restore)terrain(pre.getContext('2d'),pre.width,pre.height,pre.width/panel.clientWidth)
  async function activate(){
   const names=document.createElement('div'),tools=document.createElement('div')
   tools.className='mapTools';tools.innerHTML='<button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button>'
   stage.append(names,tools)
   const [plus,minus]=tools.children,points=new Map()
   const marks={NorthAmerica:[.21,.227],SouthAmerica:[.32,.59],Europe:[.535,.194],Africa:[.535,.47],Asia:[.746,.252],Oceania:[.851,.617],Antarctica:[.5,.933]}
   const nav=document.createElement('div')
   nav.className='mapTrail';stage.append(nav)
   const views={Asia:[28,-12,154,76],Europe:[-14,33,48,72],Africa:[-21,-36,55,38],NorthAmerica:[-167,5,-49,78],SouthAmerica:[-84,-57,-33,14],Oceania:[108,-50,180,4],Antarctica:[-115,-90,115,-60]}
   const focus={US:[-126,24,-66,50],RU:[24,40,179,79],FR:[-6,41,10,52],ES:[-10,35,5,44],PT:[-10,36,-6,43],NO:[4,57,32,72],NZ:[165,-48,179,-34],AU:[112,-44,154,-10],CL:[-76,-56,-65,-17],GB:[-9,49,2,61],DK:[7,54,16,58],JP:[128,30,146,46],NL:[3,50,8,54],FJ:[176,-20,180,-15]}
   let chain=[],flight=0,request=0,flying=false
   const current=()=>chain.at(-1),home={key:'world',name:atlas.get('world').label,rows:[],level:0}
   function continent(k){let a=atlas.get(k);while(a&&a.type!=='continent')a=atlas.get(a.parent);return a?.key||Object.keys(marks).find(id=>atlas.get(id)===a)}
   function syncNav(){
    nav.replaceChildren();nav.hidden=!chain.length
    for(const [i,node] of [home,...chain].entries()){
     const b=document.createElement('button');b.textContent=node.name;b.onclick=()=>{request++;chain.length=i;fly(node)}
     nav.append(b)
    }
    if(current()?.notice){const hint=document.createElement('small');hint.textContent=current().notice;nav.append(hint)}
    if(current()&&region(current().key)){const b=document.createElement('button');b.textContent='Details';b.className='openInfo';b.onclick=()=>navigate('#/region/'+current().key);nav.append(b)}
    nav.scrollLeft=nav.scrollWidth
    updatePersonal()
   }
   function updatePersonal(){
    const holder=$('#myPlace'),node=current()
    if(!node){personalWorld();return}
    if(node.level===1){
     personalButton(holder,node.key,'Country',myCountries(node.key),key=>{
      const item=shapes.find(x=>x.key===key)
      if(item)choose(item)
      else navigate('#/'+atlasUrl(key))
     })
     return
    }
    const r=region(node.key)
    if(r&&!node.rows.length){personalRegion(holder,r);return}
    const items=node.rows.slice()
    if(r)for(const child of all())if(child.parent===r.id&&!items.some(x=>x.key===child.id))items.push({key:child.id,name:regionName(child)})
    personalButton(holder,node.key,r?LEVEL_LABEL[childOf(r)]||'Area':myLevel(node.key),items,key=>{
     const row=node.rows.find(x=>x.key===key)
     if(row)choose(row)
     else navigate('#/region/'+key)
    },node.name)
   }
   const clamp=(n,s)=>Math.max(.5/s,Math.min(1-.5/s,n))
   let stopIntro=null,firstView=direct
   function fly(node,instant=false){
    if(!instant)rememberMap(chain)
    stopIntro?.()
    const fromGlobe=firstView;firstView=false
    const token=++flight,from=[cx,cy,z],oldFx=fx,oldH=stage.getBoundingClientRect().height
    const zoomContinent=node.level===1&&(!active||active.level<=1)
    const intro=!instant&&node.level===1&&!reduce&&!!stage.animate
    const holder=$('#myPlace'),previous=intro?document.createElement('div'):null
    if(intro){
     previous.style.cssText='position:absolute;inset:0 0 auto;pointer-events:none;z-index:1'
     previous.inert=true
     previous.append(...Array.from(holder.children,node=>node.cloneNode(true)))
     previous.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
    }
    flying=true
    stage.style.height=''
    let start=null
    admin=node.rows;active=node;stage.classList.toggle('focused',!!chain.length)
    syncNav()
    fx=node.box?Math.max(1,Math.min(1.75,2*stage.clientHeight/stage.clientWidth*Math.cos((node.box[1]+node.box[3])*Math.PI/360))):1
    let X=.5,Y=.5,Z=1
    if(node.box){
     const [w,s,e,n]=node.box
     Z=Math.max(1.05,Math.min(24000,302/fx/Math.max(.001,e-w),136/Math.max(.001,n-s)))
     X=clamp(.5+(e+w)/720+.012/(Z*fx),Z*fx);Y=clamp(.5-(n+s)/360-.052/Z,Z)
    }
    node.fit=Z
    const endFx=fx,endH=stage.getBoundingClientRect().height
    if(instant){const v=mapViews.get(currentKey());cx=v?.cx??X;cy=v?.cy??Y;z=v?.z??Z;flying=false;render();return}
    if(intro){
     cx=X;cy=Y;z=Z
     render()
     const ease='cubic-bezier(.22,.68,.22,1)',duration=fromGlobe?620:480
     const effects=[],temp=[]
     const tween=(el,frames,ms,delay=0,easing=ease)=>{
      const a=el.animate(frames,{duration:ms,delay,easing,fill:'both'})
      effects.push(a);return a
     }
     const delta=oldH-endH
     if(fromGlobe){
      const cover=document.createElement('div'),copy=document.createElement('canvas')
      cover.className='mapSnapshot';copy.width=cv.width;copy.height=cv.height
      copy.getContext('2d').drawImage(cv,0,0)
      copy.style.cssText='top:'+initialTop+'px;left:50%;width:'+startSize+'px;height:'+startSize+'px;margin-left:'+(-startSize/2)+'px'
      cover.append(copy);panel.append(cover);temp.push(cover)
      tween(copy,[{transform:'scale(1)'},{transform:'scale(2.35)'}],640)
      tween(cover,[{opacity:1},{opacity:0}],490,55,'ease-in-out')
      tween(cover,[{clipPath:'inset(0 0 '+Math.max(0,-delta)+'px 0 round 20px)'},{clipPath:'inset(0 0 0px 0 round 20px)'}],duration)
     }
     {
      const plane=document.createElement('canvas')
      plane.width=pre.width;plane.height=pre.height
      const pc=plane.getContext('2d')
      if(direct){
       const saved=[z,cx,cy,fx,active];z=1;cx=cy=.5;fx=1;active=null
       terrain(pc,plane.width,plane.height,plane.width/stage.clientWidth)
       ;[z,cx,cy,fx,active]=saved
      }else pc.drawImage(pre,0,0)
      plane.style.cssText='position:absolute;inset:0;pointer-events:none;transform-origin:0 0'
      stage.insertBefore(plane,names);temp.push(plane)
      const pose=(x,y,s,r,h)=>'translate('+((.5-x*s*r)*100)+'%,'+((.5-y*s)*100*h/endH)+'%) scale('+(s*r)+','+(s*h/endH)+')'
      tween(plane,[{transform:pose(...from,oldFx,oldH)},{transform:pose(cx,cy,z,fx,endH)}],duration)
      tween(plane,[{opacity:1},{opacity:0}],200,duration-200,'ease-in-out')
     }
     if(Math.abs(delta)>1)tween(stage,[{clipPath:'inset(0 0 '+Math.max(0,-delta)+'px 0 round 20px)'},{clipPath:'inset(0 0 0px 0 round 20px)'}],duration)
     for(const el of [names,tools,nav,back])tween(el,[{opacity:0},{opacity:1}],290,duration-300)
     if(!holder.hidden){
      const fresh=[...holder.children]
      holder.append(previous);temp.push(previous)
      tween(previous,[{opacity:1,transform:'translateY('+delta+'px)'},{opacity:0,transform:'translateY('+Math.min(0,delta*.35)+'px)'}],330)
      for(const el of fresh)tween(el,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],460,240)
     }
     const finish=()=>{
      if(stopIntro!==finish)return
      stopIntro=null;stage.endIntro=null;flying=false
      for(const a of effects)a.cancel()
      for(const el of temp)el.remove()
     }
     stopIntro=finish;stage.endIntro=finish

     tween(stage,[{opacity:1},{opacity:1}],duration).onfinish=finish
     return
    }
    const blendHeight=zoomContinent&&!reduce
    if(blendHeight){
     stage.style.height=oldH+'px'
     names.replaceChildren()
     sheet.width=Math.min(2200,stage.clientWidth*2)
     sheet.height=Math.round(sheet.width*endH/stage.clientWidth)
    }
    function frame(t){
     if(token!==flight||!stage.isConnected)return
     if(start===null)start=t
     const p=reduce?1:Math.min(1,Math.max(0,(t-start)/(zoomContinent?550:360)))
     const k=zoomContinent?p*p*p*(10+p*(-15+6*p)):p*p*(3-2*p)
     fx=oldFx+(endFx-oldFx)*k
     z=Math.exp(Math.log(from[2])*(1-k)+Math.log(Z)*k)
     const f=Math.abs(Z-from[2])<.00001?k:(1/z-1/from[2])/(1/Z-1/from[2])
     cx=clamp(from[0]+(X-from[0])*f,z*fx);cy=clamp(from[1]+(Y-from[1])*f,z)
     if(blendHeight&&p<1){
      stage.style.height=(oldH+(endH-oldH)*k)+'px'
      brush.drawImage(pre,0,0,pre.width,pre.height,sheet.width*(.5-z*fx*cx),sheet.height*(.5-z*cy),sheet.width*z*fx,sheet.height*z)
     }else{
      if(p===1){stage.style.height='';flying=false}
      render(p<1)
      if(p===1&&blendHeight)names.animate?.([{opacity:0},{opacity:1}],{duration:180,easing:'ease-out'})
     }
     if(p<1)requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
   }
   function enter(k){
    request++
    chain=[{key:k,name:atlas.get(k).label,rows:[],level:1,box:views[k],notice:k==='Antarctica'?'No independent countries':''}]
    fly(current())
   }
   async function choose(a,silent=false){
    const id=++request,country=!a.unit
    if(!silent&&country&&!current()&&z<1.95){const cont=continent(a.key);if(!cont)return;enter(cont);return}
    let db
    try{db=await boundaries()}catch(error){
     console.error('Map boundaries unavailable',error)
     if(id===request&&stage.isConnected)alert('Could not load map boundaries. Select the area again to retry.')
     return
    }
    if(id!==request||!stage.isConnected)return
    const rows=(db[a.key]||[]).map(([key,name,b,color,path,size])=>({key,name:regionName(region(key))||atlas.get(key)?.label||name||key,b,color,size,unit:true,x:(180+b[4])/360,y:(90-b[5])/180,path:new Path2D(path)}))
    const box=a.b||focus[a.key]||(rows.length?[Math.min(...rows.map(r=>r.b[0])),Math.min(...rows.map(r=>r.b[1])),Math.max(...rows.map(r=>r.b[2])),Math.max(...rows.map(r=>r.b[3]))]:[360*a.x-180.16,89.84-180*a.y,360*a.x-179.84,90.16-180*a.y])
    const name=country?atlas.get(a.key).label:a.name
    if(country){
     const k=continent(a.key)
     if(!k)return
     chain=[{key:k,name:atlas.get(k).label,rows:[],level:1,box:views[k]}]
    }
    chain.push({key:a.key,name,box,rows,level:country?2:current().level+1,selected:a,notice:!rows.length&&country?'No internal boundaries':''})
    if(!silent)fly(current())
   }
   sheet.addEventListener('click',e=>{
    if(dragged)return
    const rect=sheet.getBoundingClientRect(),x=cx+((e.clientX-rect.left)/rect.width-.5)/(z*fx),y=cy+((e.clientY-rect.top)/rect.height-.5)/z
    if(current()?.level>=2&&!admin.length)return
    const list=admin.length?admin:shapes,m=admin.length?3600000:36000
    const a=list.find(r=>(r.unit||atlas.has(r.key))&&brush.isPointInPath(r.path,x*m,y*m/2,'evenodd'))
    if(a)choose(a)
   })
   let redraw=0
   function render(anim=false){
    redraw=0
    if(!stage.isConnected)return
    let W=stage.clientWidth,H=stage.clientHeight,d=Math.min(3,Math.max(2,devicePixelRatio||1))
    if(!W||!H)return
    if(sheet.width!==Math.round(W*d)||sheet.height!==Math.round(H*d)){sheet.width=Math.round(W*d);sheet.height=Math.round(H*d)}
    terrain(brush,sheet.width,sheet.height,d)
    names.replaceChildren();plus.disabled=z>=24000;minus.disabled=z<=1;if(anim===true)return
    const used=[[0,0,33,33],[W-tools.offsetWidth-10,H-tools.offsetHeight-10,W,H]]
    if(chain.length)used.push([0,0,nav.offsetWidth+37,nav.offsetHeight+9])
    function label(key,text,u,v,type,item){
     const x=W*(.5+(u-cx)*z*fx),y=H*(.5+(v-cy)*z)
     if(x<0||y<0||x>W||y>H)return
     const b=document.createElement(key?'button':'span')
     b.className=key?'landTag '+type:'seaName'
     if(key){b.dataset.map=key;b.onclick=()=>type==='continent'?enter(key):choose(item)}
     b.textContent=text
     if((type==='continent'&&W<540||!key)&&text.includes(' ')){const i=text.indexOf(' ');b.replaceChildren(text.slice(0,i),document.createElement('br'),text.slice(i+1))}
     b.style.left=x+'px';b.style.top=y+'px';names.append(b)
     if(type==='continent')return
     let l=x-b.offsetWidth/2,r=x+b.offsetWidth/2,t=y-b.offsetHeight/2,f=y+b.offsetHeight/2
     const fits=(dx,dy)=>l+dx>0&&r+dx<W&&t+dy>0&&f+dy<H&&!used.some(([a,b,c,d])=>l+dx<c&&r+dx>a&&t+dy<d&&f+dy>b)
     if(fits(0,0)){used.push([l,t,r,f]);return}
     if(item&&(type==='unit'&&admin.length<=45||['IN','PK','BD','JP','FR','GB','ES','DE','IT','NP','KR','LK','BR','MX','CA','AU','NZ','VN','TH','ID','PH','MY','EG','NG','KE','TR','IR','SA','AF','MM','ZA','AR','CN'].includes(key))){
      const sign=x<W*.5?-1:1
      for(let dist=20;dist<=Math.min(type==='unit'?98:48,W*.26);dist+=8){
       for(const [a,h] of [[1,0],[-1,0],[.8,.6],[.8,-.6],[-.8,.6],[-.8,-.6],[0,1],[0,-1]]){
        const dx=sign*a*dist,dy=h*dist
        if(!fits(dx,dy))continue
        b.style.left=x+dx+'px';b.style.top=y+dy+'px'
        used.push([l+dx,t+dy,r+dx,f+dy])
        brush.save();brush.scale(sheet.width/W,sheet.height/H);brush.beginPath();brush.moveTo(x,y);brush.lineTo(x+dx,y+dy);brush.lineWidth=.8;brush.strokeStyle='#365e69aa';brush.stroke()
        brush.beginPath();brush.arc(x,y,1.8,0,Math.PI*2);brush.fillStyle='#27545f';brush.fill();brush.restore();return
       }
      }
     }
     b.remove()
    }
    if(current()?.level>=2){
     if(!admin.length)label(null,current().name,.5*(current().box[0]+current().box[2])/360+.5,.5-.5*(current().box[1]+current().box[3])/180,'unit')
     const ranked=admin.slice().sort((a,b)=>Number(b.key==='inwb')-Number(a.key==='inwb'))
     for(const a of ranked)label(a.key,a.name,a.x,a.y,'unit',a)
    }else if(!chain.length&&z<1.95){
     for(const [key,[x,y]] of Object.entries(marks))label(key,atlas.get(key).label,x,y,'continent')
     for(const [text,x,y] of [['প্রশান্ত মহাসাগর',.107,.537],['আটলান্টিক মহাসাগর',.385,.36],['ভারত মহাসাগর',.675,.665]])label(null,text,x,y)
    }else{
     const order=['BD','IN','US','CN','BR','FR','AU','EG','PK','JP','ID','KR','TH','SA','DE','GB','IT','MY','PH','ES','VN','CA','NZ','MX','NP','LK']
     const rank=a=>order.includes(a.key)?order.indexOf(a.key):20
     for(const a of shapes.filter(a=>atlas.has(a.key)&&(!chain.length||continent(a.key)===current().key)).sort((a,b)=>rank(a)-rank(b)))label(a.key,atlas.get(a.key).label,a.key==='RU'&&current()?.key==='Europe'?.60:a.x,a.y,'country',a)
    }
   }
   function move(k,x=.5,y=.5,dx=0,dy=0){
    stopIntro?.()
    if(k<1&&current()&&z*k<(current().fit||1)*.74){request++;chain.pop();fly(current()||home);return}
    flight++;if(flying){flying=false;stage.style.height=''}const old=z;z=Math.min(24000,Math.max(1,z*k))
    const bound=n=>Math.max(.5/z,Math.min(1-.5/z,n))
    cx=clamp(cx+((x-.5)*(1/old-1/z)-dx/z)/fx,z*fx);cy=bound(cy+(y-.5)*(1/old-1/z)-dy/z)
    mapViews.set(currentKey(),{cx,cy,z})
    if(!redraw)redraw=requestAnimationFrame(render)
   }
   plus.onclick=()=>move(2);minus.onclick=()=>move(.5)
   stage.title='To zoom, hold + / − or Ctrl and scroll';stage.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();let r=stage.getBoundingClientRect();move(Math.exp(-e.deltaY*.002), (e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)},{passive:false})
   function center(){
    const [a,b=a]=points.values()
    return [(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)]
   }
   let dragStart,dragged=false
   stage.onpointerdown=e=>{
    if(nav.contains(e.target)||tools.contains(e.target)||points.size>=2)return
    if(!points.size){dragged=false;dragStart=[e.clientX,e.clientY]}
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size>1)dragged=true
    e.target.setPointerCapture(e.pointerId)
   }
   stage.onpointermove=e=>{
    if(!points.has(e.pointerId))return
    if(e.pointerType==='touch'&&!dragged&&points.size===1&&Math.abs(e.clientY-dragStart[1])>Math.abs(e.clientX-dragStart[0]))return
    if(!dragged&&Math.hypot(e.clientX-dragStart[0],e.clientY-dragStart[1])<5)return
    dragged=true
    for(const id of points.keys())if(!stage.hasPointerCapture(id))stage.setPointerCapture(id)
    const [x,y,d]=center(),r=stage.getBoundingClientRect()
    points.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const [xx,yy,dd]=center()
    move(d&&dd?dd/d:1,(x-r.left)/r.width,(y-r.top)/r.height,(xx-x)/r.width,(yy-y)/r.height)
   }
   stage.onpointerup=stage.onpointercancel=e=>points.delete(e.pointerId)
   stage.addEventListener('click',e=>{if(dragged&&e.detail&&!tools.contains(e.target)&&!nav.contains(e.target)){e.stopImmediatePropagation();e.preventDefault()}},true)
   stage.ondblclick=e=>{if(e.target===sheet){let r=stage.getBoundingClientRect();move(2,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}}
   if(restore){
    cv.enterMap=enter
    const [k,...rest]=restore
    if(k&&views[k]){
     chain=[{key:k,name:atlas.get(k).label,rows:[],level:1,box:views[k]}]
     for(const key of rest){
      const item=(current().level===1?shapes:current().rows).find(a=>a.key===key)
      if(!item)break
      await choose(item,true)
      if(!stage.isConnected)return
     }
    }
    fly(current()||home,true)
   }else if(!cv.pendingPlace)render()
   cv.enterMap=enter
   if(cv.pendingPlace){const key=cv.pendingPlace;cv.pendingPlace=null;enter(key)}
   else if(!restore)updatePersonal()
   if(!stage.isConnected)return
   const observer=new ResizeObserver(()=>{if(!stage.isConnected)observer.disconnect();else if(!flying)render()});observer.observe(stage)
  }
  let epoch=null

  function step(now){
   if(!stage.isConnected)return
   if(epoch===null)epoch=now
   const p=reduce?1:Math.min(1,Math.max(0,(now-epoch)/620))
   draw(p*p*(3-2*p))
   if(p<1){requestAnimationFrame(step);return}
   stage.style.cssText=cv.pendingPlace?'height:'+targetHeight+'px':'';activate()
  }
  if(restore||direct)await activate();else step(performance.now())
 }
 hit.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){lon+=e.key==='ArrowLeft'?-12:12;paint()}}
 cv.controls={
  rotate(value){auto=value},
  locate(coords){
   if(!cv.isConnected)return
   marker=coords;lon=coords.longitude;lat=coords.latitude
   auto=false
   paint()
  }
 }
 function tick(t){if(!cv.isConnected)return;if(t-last>55){if(!unfolded&&auto&&!drag&&!document.hidden&&cv.getBoundingClientRect().bottom>0){lon+=Math.min(t-last,100)*.0027;paint()}last=t}requestAnimationFrame(tick)}
 requestAnimationFrame(tick)
}

return globe
}
