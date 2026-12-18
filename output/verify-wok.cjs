require('./runtime.cjs')
const {chromium}=require('C:/Users/cjj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch()
 try{
 const p=await b.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{let seed=432;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)})
 await p.goto(pathToFileURL('index.html').href)
 await p.waitForFunction(()=>window.render_game_to_text&&typeof board!=='undefined'&&board.length>0)
 const shot=name=>p.screenshot({path:'output/'+name+'.png'})
 const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()))
 const tick=ms=>p.evaluate(ms=>advanceTime(ms),ms)
 const tap=async(x,y)=>{await p.touchscreen.tap(x/3,y/3);await tick(225)}
 const pick=async type=>{
   const s=await state()
   const o=s.pot.slice().reverse().find(o=>o.centerVisible&&(!type||o.type===type))
   assert(o,'visible '+type)
   await p.touchscreen.tap(o.x,o.y);await tick(250)
 }
 const fresh=async()=>{await tap(100,201);await tap(603,1823)}
 let s=await state()
 assert.equal(s.pot.length,126);assert.equal(s.timeMs,600000)
 assert.equal(s.mode,'ready');assert.equal(s.started,false)
 await shot('start-screen')
 await tap(493,879);await tap(944,2450);await p.keyboard.press('Enter')
 await tick(630000);assert.deepEqual(await state(),s)
 await p.getByRole('button',{name:'开始游戏'}).tap()
 await tick(1250)
 s=await state();assert.equal(s.mode,'play');assert.equal(s.started,true)
 assert(s.timeMs<600000&&s.timeMs>590000);assert.equal(s.tray.length,0)
 assert.equal(s.pot.length,126);assert.equal(await p.locator('#begin').isVisible(),false)
 await shot('dinner')
 await tap(1010,250);assert.equal((await state()).mode,'help')
 await shot('guide');await tap(603,1640)
 await tap(883,250);assert.equal((await state()).sound,!s.sound)
 await tap(883,250)
 await pick('玉米鹅');await pick('葱花卷');await pick('玉米鹅')
 await tap(262,2450)
 s=await state();assert.equal(s.held.length,3);assert.equal(s.tray.length,0)
 await tick(1900);await shot('shelf')
 await tap(415,565);await tap(603,2450)
 s=await state();assert.equal(s.sets,1);assert.deepEqual(s.held,['葱花卷'])
 await tap(415,565);assert.equal((await state()).held.length,0)
 await tap(944,2450);await tick(850)
 s=await state();assert.equal(s.powers.shuffle,0);assert.equal(s.pot.length,122)
 await p.mouse.move(150,501);await p.mouse.down();await p.mouse.move(242,322,{steps:6});await p.mouse.up()
 await tick(695)
 let after=await state();assert.equal(after.swipeCount,1);assert.notDeepEqual(after.pot,s.pot)
 await shot('toss')
 await tap(102,201);s=await state();assert.equal(s.mode,'pause')
 await tick(610000);assert.equal((await state()).timeMs,s.timeMs)
 await tap(603,1640);await tick(615000);assert.equal((await state()).mode,'timeout')
 await tap(603,1640);assert.equal((await state()).started,true)
 console.log('touch, pause, timeout, restart, volume, shelf, magnet, shuffle & toss passed')
 for(const k of ['玉米鹅','玉米鹅','葱花卷','葱花卷','木耳','锅贴'])await pick(k)
 await shot('danger')
 await pick('玉米鹅');assert.equal((await state()).tray.length,4);assert.equal((await state()).sets,1)
 for(const k of ['红薯','酱肘子','玉米鹅'])await pick(k)
 assert.equal((await state()).mode,'full')
 await shot('lost');await tap(603,1640)
 await fresh()
 console.log('seventh slot and loss passed')
 for(let lv=1;lv<=6;lv++){
   const before=await state()
   assert.equal(before.level,lv)
   if(lv===6)await shot('boss')
   const result=await p.evaluate(()=>{
     let n=0,seen=new Set();
     const inv=()=>{
       const pool=board.concat(tray,held,flies.map(f=>f.o))
       if(new Set(pool.map(o=>o.id)).size!==pool.length||pool.length!==3*(levels[level][1]-sets))throw Error('inventory')
       for(let k=0;k<levels[level][0];k++)if(pool.filter(o=>o.k===k).length%3!==0)throw Error('incomplete set')
     }
     inv()
     while(mode==='play'&&n<450){
       let bins={}
       for(let i=board.length-1;i>=0;i--){
         let o=board[i]
         if(hit(o.x,o.y)===o)(bins[o.k]??=[]).push(o)
       }
       for(let i=0;i<board.length;i++)if(!seen.has(board[i].id)){
          let o=board[i]
          if(hit(o.x,o.y)===o)seen.add(o.id)
       }
       let set=Object.values(bins).find(os=>os.length>=3)
       if(!set){
         toss(180,-600);update(680);n++;continue
       }
       for(let o of set.slice(0,3)){
         const target=locate(o.x,o.y)
         if(target!==o)throw Error('hit mismatch')
         collect([target]);update(220);n++
       }
       inv()
     }
     advanceTime(900)
     return {n,level,mode,sets,swipeCount,remaining:board.length,seen:seen.size}
   })
   console.log(result)
   assert.equal(result.mode,'win');assert.equal(result.sets,before.goal)
   if(lv===6){
     await shot('cleared')
     await tap(603,1823);assert.equal((await state()).pot.length,300)
     await pick();await tick(610000);await tap(603,1823);assert.equal((await state()).level,1)
   }else await tap(603,1640)
 }
 assert.deepEqual(errors,[])
 console.log('all checks passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
