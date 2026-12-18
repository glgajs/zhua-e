require('./runtime.cjs')
const {chromium}=require('C:/Users/cjj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
  const browser=await chromium.launch({headless:true})
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await p.addInitScript(()=>{let seed=789;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)})
    await p.goto(pathToFileURL('index.html').href)
    const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()))
    const tick=ms=>p.evaluate(t=>advanceTime(t),ms)
    const shot=name=>p.screenshot({path:'output/'+name+'.png'})
    const xy=(x,y)=>p.evaluate(([x,y])=>[ox+x*scale,oy+y*scale],[x,y])
    const tap=async(x,y)=>p.touchscreen.tap(...await xy(x,y))
    const choose=async type=>{
      let s=await state(),o=s.basket.find(o=>o.centerVisible&&(!type||o.type===type))
      assert(o,'visible '+type)
      await p.touchscreen.tap(o.x,o.y);await tick(220)
      return o.type
    }
    await shot('mobile')
    let s=await state()
    assert(!s.started);assert.equal(s.basket.length,30)
    await tap(41,54);assert.equal((await state()).sound,!s.sound)
    await tap(41,54)
    const first=await choose()
    assert.deepEqual((await state()).tray,[first])
    await tap(83,737);assert.equal((await state()).tray.length,0)
    assert.equal((await state()).powers.undo,2)
    await choose();await tap(357,737);await tick(300)
    s=await state();assert.equal(s.sets,1);assert.equal(s.basket.length,27)
    await tap(220,737);await tick(500)
    assert.equal((await state()).powers.shuffle,2)
    s=await state()
    await p.mouse.move(...await xy(78,357));await p.mouse.down()
    await p.mouse.move(...await xy(332,357),{steps:5});await p.mouse.up();await tick(500)
    let after=await state()
    assert.equal(after.tray.length,0);assert.equal(after.powers.shuffle,2)
    assert.notDeepEqual(s.basket,after.basket)
    await shot('flick')
    await tap(399,54);s=await state();assert.equal(s.mode,'pause')
    await tick(10000);assert.equal((await state()).timeMs,s.timeMs);await shot('pause')
    await tap(220,455);await tick(185000);assert.equal((await state()).mode,'timeout')
    await shot('timeout')
    await tap(220,455);assert.equal((await state()).started,false)
    await tap(399,54);await tap(220,520);assert.equal((await state()).mode,'play')
    console.log('touch, sound, undo, complete, shuffle, flick, pause, timeout, retry passed')
    const fill=async n=>{
      for(let i=0;i<n;i++){
        const s=await state(),o=s.basket.find(o=>o.centerVisible&&s.tray.filter(t=>t===o.type).length<2)
        await choose(o.type)
      }
    }
    await fill(6)
    await shot('six')
    s=await state()
    await choose(s.tray.find(t=>s.tray.filter(v=>v===t).length===2&&s.basket.some(o=>o.centerVisible&&o.type===t)))
    assert.equal((await state()).sets,1);assert.equal((await state()).tray.length,4)
    await fill(3);assert.equal((await state()).mode,'full')
    await shot('full')
    await tap(220,455)
    console.log('seventh slot match and full passed')
    for(let lvl=1;lvl<=6;lvl++){
      s=await state()
      assert.equal(s.level,lvl)
      if(lvl===6)await shot('last')
      const result=await p.evaluate(()=>{
        // Click exposed pieces in the topmost group of sets, preferring pairs in the tray.
        let moves=0
        while(mode==='play'&&moves<120){
          let candidates=board.filter(o=>locate(o.x,o.y)===o).reverse()
          const count=(items,k)=>items.filter(o=>o.k===k).length
          const score=o=>100*count(tray,o.k)+(count(candidates,o.k)>=3?25:0)+o.id
          candidates.sort((a,b)=>score(b)-score(a))
          if(!candidates.length)throw Error('no targets')
          const {x,y}=candidates[0]
          for(let name of ['pointerdown','pointerup']){
            canvas.dispatchEvent(new PointerEvent(name,{isPrimary:true,clientX:ox+x*scale,clientY:oy+y*scale,pointerId:1}))
          }
          advanceTime(220)
          moves++
        }
        advanceTime(800)
        return {moves,mode,sets,total:levels[level][1]}
      })
      console.log(lvl,result)
      assert.equal(result.mode,'win');assert.equal(result.sets,result.total)
      if(lvl===6){
        await shot('win')
        await tap(220,520)
        const replay=await state()
        assert.equal(replay.level,6);assert.equal(replay.sets,0);assert.equal(replay.basket.length,90)
        await choose();await tick(160000);await tap(220,520)
        break
      }
      await tap(220,455)
    }
    assert.equal((await state()).level,1)
    assert.deepEqual(errors,[])
    console.log('all passed')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
