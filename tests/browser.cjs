// Node 22+ with WebSocket and Edge. Run from the project root.
// All account data is synthetic. Only localhost serves application code.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const http = require('node:http')
const {spawn} = require('node:child_process')
module.exports = function suite(label,test){
const dist = path.resolve('out')
assert(fs.existsSync(path.join(dist,'index.html')), 'Run npm run build before testing')
const fixtures=new Map()
// CI only checks UI behavior. Intercept registered media without contacting a CDN.
const mockImages=process.env.WM_MOCK_MEDIA==='1'
const registered=mockImages && new Set(Object.values(require('../data/media.json')))
const assets=new Map()
function asset(file){
  if(!assets.has(file))assets.set(file,fs.readFileSync(path.join(dist,file)))
  return assets.get(file)
}
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'WorldMirror-'+label+'-'))
const profile = path.join(out, 'profile')
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const failures = new Set()
const events = [], statuses = {}, pending = new Map()
let edge, socket, seq=0, expectedError='', requests=0, releaseNews
console.log('Evidence:', out)
const server = http.createServer((req,res)=>{
  const file=req.url==='/'?'index.html':req.url.slice(1)
  if(file==='index.html'&&failures.has('offline')){req.socket.destroy();return}
  if(file.includes('..')||!/^(index\.html|sw\.js|manifest\.webmanifest|offline\.html|pwa\/[\w.-]+|courses\/[a-z0-9-]+\.webp|library\/(ebooks|magazines)\/[a-z0-9-]+\.(webp|pdf)|_next\/static\/[\w./-]+|core\/((engine|storage|identity|validation|registry|explorer\/globe)\.js|(?:base|tokens)\.css|fonts\/[\w.]+)|data\/\w+\.json)$/.test(file)||(!assets.has(file)&&!fs.existsSync(path.join(dist,file)))){
    res.writeHead(404);res.end();return
  }
  const type={webp:'image/webp',pdf:'application/pdf',png:'image/png',webmanifest:'application/manifest+json',html:'text/html',js:'text/javascript',css:'text/css',json:'application/json'}
  res.setHeader('Content-Type',type[path.extname(file).slice(1)]||'application/octet-stream')
  res.setHeader('Cache-Control','no-store')
  if(failures.has(file)){res.writeHead(503);res.end();return}
  if(file==='data/news.json' && releaseNews===null){
    releaseNews=()=>res.end(fs.readFileSync(path.join(dist,file)));return
  }
  res.end(fixtures.get(file)??asset(file))
})
function send(method,params={},sessionId){
  return new Promise((resolve,reject)=>{
    const id=++seq
    pending.set(id,{resolve,reject})
    socket.send(JSON.stringify({id,method,params,sessionId}))
  })
}
async function ev(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.className||'Evaluation failed')
  return r.result.value
}
async function until(expr){
  for(let i=0;i<100;i++){if(await ev(expr))return;await wait(100)}
  throw Error('Timeout: '+expr)
}
const click=selector=>ev('document.querySelector('+JSON.stringify(selector)+').click()')
const go=async route=>{await ev("location.hash='#/"+route+"'");await wait(300)}
const shot=async name=>{
  await ev(`(async()=>{
    await document.fonts.ready
    const urls=new Set()
    for(const el of document.querySelectorAll('*')){
      if(!el.getClientRects().length)continue
      for(const pseudo of [null,'::before','::after']){
        const image=getComputedStyle(el,pseudo).backgroundImage
        for(const match of image.matchAll(/url\\("([^"]+)"\\)/g))urls.add(match[1])
      }
    }
    await Promise.all([...document.images].filter(img=>img.src&&img.getClientRects().length)
      .map(img=>img.decode()).concat([...urls].map(src=>{
        const img=new Image();img.src=src;return img.decode()
      })))
    return true
  })()`)
  await wait(800)
  const png=await send('Page.captureScreenshot',{format:'png'})
  fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(png.data,'base64'))
}
async function run(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base='http://127.0.0.1:'+server.address().port+'/'
  const browser=process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  assert(fs.existsSync(browser),'Set EDGE_PATH to the browser executable')
  edge=spawn(browser,['--headless=new','--no-first-run','--disable-sync','--disable-background-networking','--user-data-dir='+profile,'--remote-debugging-port=0','about:blank'],{windowsHide:true,stdio:'ignore'})
  const info=path.join(profile,'DevToolsActivePort')
  for(let i=0;i<100&&!fs.existsSync(info);i++)await wait(150)
  const port=parseInt(fs.readFileSync(info,'utf8'),10)
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json')).json()
  socket=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject})
  socket.onmessage=async msg=>{
    const {id,result,error,method,params:p}=JSON.parse(msg.data)
    if(id){const call=pending.get(id);pending.delete(id);if(error)call.reject(Error(error.message));else call.resolve(result);return}
    if(method==='Fetch.requestPaused'){
      const filename=path.basename(new URL(p.request.url).pathname)
      const mime={'.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'}[path.extname(filename)]
      assert(mime && /^[a-zA-Z0-9_-]+[.][a-z0-9]+$/.test(filename),filename)
      if(mockImages)assert(registered.has(p.request.url),'Unregistered media')
      const body=mockImages
        ?Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="60"><rect width="120" height="60" fill="#abc"/></svg>').toString('base64')
        :assetOffline(filename)
      await send('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,body,
        responseHeaders:[{name:'Content-Type',value:mockImages?'image/svg+xml':mime},{name:'Access-Control-Allow-Origin',value:'*'}]})
    }
    if(method==='Network.requestWillBeSent' && !['GET','HEAD'].includes(p.request.method))requests++
    if(method==='Network.responseReceived'){
      const url=new URL(p.response.url),code=p.response.status,key=url.hostname+' '+code
      statuses[key]=(statuses[key]||0)+1
      if(code>=400 && url.pathname!=='/favicon.ico' && !failures.has(url.pathname.slice(1))) events.push('HTTP '+code)
    }
    if(method==='Network.loadingFailed' && !p.canceled)events.push(p.errorText)
    if(method==='Runtime.exceptionThrown')events.push(p.exceptionDetails.exception?.className||'exception')
    if(method==='Runtime.consoleAPICalled'&&p.type==='error'){
      if(!expectedError||!p.args[0]?.description?.includes(expectedError))events.push('unexpected console error '+(p.args[0]?.description?.match(/(?:data\/[a-z]+\.json|[A-Za-z]+Error)/)?.[0]||'unknown'))
    }
  }
  for(const domain of ['Page','Network','Runtime'])await send(domain+'.enable')
  function assetOffline(filename){
    return fs.readFileSync(path.join(process.env.WM_MEDIA_DIR,filename)).toString('base64')
  }
  if(process.env.WM_MEDIA_DIR || mockImages){
    console.log(mockImages?'Using simulated CI images':'Using local media fixtures')
    await send('Fetch.enable',{patterns:[{urlPattern:'https://res.cloudinary.com/*'}]})
  }
  const open=async route=>{
    await send('Page.navigate',{url:'about:blank'})
    await wait(200)
    await send('Page.navigate',{url:base+(route?'#/'+route:'')})
    await wait(450)
  }
  await test({open,send,base,ev,click,until,go,shot,wait,failures,
    expectError:value=>{expectedError=value},hold:()=>{releaseNews=null},release:()=>releaseNews(),
    fixtures})
  assert.equal(requests,0)
  assert.deepEqual(events,[])
}
const deadline=setTimeout(()=>{edge?.kill();process.exit(2)},240000)
run().then(()=>console.log('PASS')).catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{
  console.log({statuses,events,requests})
  fs.writeFileSync(path.join(out,'network.json'),JSON.stringify({statuses,events,requests}))
  if(socket?.readyState===1)await Promise.race([send('Browser.close').catch(()=>{}),wait(1000)])
  socket?.close();edge?.kill();server.close();server.closeAllConnections();clearTimeout(deadline)
})

}
