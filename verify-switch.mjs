import {chromium} from './.qa/node_modules/playwright-core/index.mjs'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
for(const mode of ['animation/en','exploded']){
 const page=await browser.newPage({viewport:mode==='exploded'?{width:390,height:844}:{width:1440,height:900},serviceWorkers:'block'})
 page.on('pageerror',e=>console.log('pageerror',e.message))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 try{
 await page.goto('http://127.0.0.1:4173/toyota/rav4/'+mode+'/',{waitUntil:'domcontentloaded'})
 const full=page.locator('canvas[data-phase=full]')
 await full.waitFor({timeout:90000})
 await page.locator('.vehicleName h1 button').click({timeout:12000})
 const target=page.locator('button.option.vehicle:not([aria-current=true])').first()
 console.log(mode,await target.innerText())
 await page.evaluate(()=>{
 window.framesSeen=[]
 const sample=()=>{
 const p=document.querySelector('.stage progress'),c=document.querySelector('canvas[data-phase]')
 const phase=c?.dataset.phase,visible=!!p&&p.checkVisibility()&&p.getBoundingClientRect().height>0&&p.getBoundingClientRect().top<innerHeight
 const row=[phase,visible,p?.value,!!p&&getComputedStyle(p).pointerEvents]
 if(JSON.stringify(window.framesSeen.at(-1))!==JSON.stringify(row))window.framesSeen.push(row)
 requestAnimationFrame(sample)
 }
 requestAnimationFrame(sample)
 })
 await page.route('**/*',async route=>{
 if(/\.(bin|glb|dat|js)(\?|$)/.test(route.request().url()))await new Promise(r=>setTimeout(r,250))
 await route.continue()
 })
 await target.click()
 await page.waitForURL(u=>!u.pathname.includes('/rav4/')&&u.pathname.includes('/'+mode+'/'))
 await full.waitFor({timeout:120000})
 await page.waitForTimeout(350)
 const rows=await page.evaluate(()=>window.framesSeen)
 console.log('Vehicle switch',mode,JSON.stringify(rows))
 assert(rows.some(([phase,visible,value])=>phase==='loading'&&visible&&value>0))
 assert(rows.every(([phase,visible,,pointer])=>phase!=='orbit'||(visible&&pointer==='none')))
 assert.equal(await page.locator('.stage progress').count(),0)
 console.log('PASS dropdown',mode,page.url())
 }catch(e){console.log(page.url(),(await page.locator('body').innerText()).slice(0,550));throw e}
 finally{await page.close()}
}
}finally{await browser.close();await server.close()}
