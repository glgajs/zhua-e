require('./runtime.cjs');
const {chromium}=require('C:/Users/cjj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('url');
(async()=>{
  let b=await chromium.launch();
  for(const [name,vp] of [['final-mobile',{width:402,height:874}],['final-wide',{width:1280,height:720}]]){
    let p=await b.newPage({viewport:vp,isMobile:vp.width<500,hasTouch:vp.width<500});
    await p.goto(pathToFileURL('index.html').href);
    await p.waitForTimeout(350);
    await p.screenshot({path:'output/'+name+'.png'});
    await p.close()
  }
  await b.close()
})().catch(e=>{console.error(e);process.exit(1)})

