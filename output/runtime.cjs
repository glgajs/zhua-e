const {registerHooks}=require('node:module');
const {pathToFileURL}=require('node:url');
const pwDir='C:/Users/cjj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const {chromium}=require(pwDir);
const launch=chromium.launch.bind(chromium);
chromium.launch=opts=>launch({...opts,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
registerHooks({resolve(spec,ctx,next){
  if(spec==='playwright') return {url:pathToFileURL(pwDir+'/index.mjs').href,shortCircuit:true};
  return next(spec,ctx)
}});
