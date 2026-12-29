const {chromium}=require('playwright-core'), fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert');
const root=process.cwd(),url=pathToFileURL(path.join(root,'dist/index.html')).href,review=process.env.REVIEW||fs.mkdtempSync(path.join(require("os").tmpdir(),"aitstudio-")),asset=n=>path.join(root,'examples/演示素材',n),dst=n=>path.join(review,n);
(async()=>{const b=await chromium.launch({executablePath:process.env.EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-networking']});
const p=await b.newPage({offline:true,viewport:{width:1440,height:900},acceptDownloads:true,deviceScaleFactor:1,colorScheme:'dark'});p.setDefaultTimeout(26000);p.setDefaultNavigationTimeout(90000);
const errors=[];p.on('pageerror',e=>{console.log('PAGE',e.message,e.stack?.slice(0,300));errors.push(e)});p.on('console',m=>{if(m.type()==='error')console.log('LOG',m.text().slice(0,160))});
const L=s=>p.locator(s),B=s=>p.getByRole('button',{name:s,exact:true}),M=s=>p.getByRole('menuitem',{name:s,exact:true}),press=k=>p.keyboard.press(k),snap=async name=>{await p.waitForTimeout(180);await p.screenshot({path:dst(name+'.png')});console.log('PASS '+name)};
const filter=L('#fileFilter'),node=L('.nodes8 .entry8'),tabs=L('.dockHeader [role=tab]'),selected=L('.dockHeader [aria-selected=true]'),fly=L('.fly11');
try{
await p.goto(url);await p.waitForSelector('.launch');
await press('F10');assert.equal(await L(':focus').innerText(),'文件');await M('帮助').click();await M('关于 AIT Sequence Studio').click();
await L('.meridian-about').waitFor();assert.equal(await L('.version-number').innerText(),'v0.1.1');await snap('11-about');
await B('详细信息').click();assert.match(await L('.ait-info').innerText(),/0.3.0/);await snap('11-meta');await B('返回关于').click();await press('Escape');
await p.getByText("审阅版本变更",{exact:true}).first().click();await L('.diffgrid').waitFor();
assert.equal(await tabs.count(),1);assert.equal(await selected.innerText(),'审阅');
await B('文件视图').click();await filter.fill('巡检');assert.equal(await node.count(),2);
assert.equal(await node.locator('mark').count(),2);await B('选择全部').click();assert.equal(await L('.pickedItem').count(),2);await snap('11-review');
await filter.fill('r０１\\热控  巡检序列.CSV');assert.equal(await node.count(),1);assert.equal(await L('.bulkLine').count(),0);
assert(await L('.nodes8 mark').count()>=3);await filter.fill('不存在<.*>');await L('.filterEmpty').waitFor();
await press('Escape');assert.equal(await node.count(),22);
await L('.branchPick button').first().click();const size=await node.count();assert(size<22);
await filter.fill('巡检');assert.equal(await node.count(),2);await press('Escape');assert.equal(await node.count(),size);
await filter.fill('修订  巡检');await press('Enter');await L('.editgrid').waitFor();
await press('Control+Shift+e');await filter.waitFor();await press('Escape');await p.reload();
await p.getByText("审阅版本变更",{exact:true}).first().click();await L('.diffgrid').waitFor();
await B('新标签页').click();await L('#dockFind').waitFor();assert.equal(await tabs.count(),2);await snap('11-tools');
await L('#dockFind').fill('来源');await press('Enter');await L('.toolDock .sourceInfo,.toolDock .pairProof').first().waitFor();assert.equal(await tabs.count(),2);
await selected.focus();await press('Control+t');await L('#dockFind').fill('巡检');assert.equal(await L('.dockResults button').count(),2);
await press('Control+w');await selected.waitFor();assert.equal(await tabs.count(),2);assert.equal(await L('.diffgrid').count(),1);
await tabs.first().focus();await press('ArrowRight');await tabs.first().click({button:'middle'});assert.equal(await tabs.count(),1);
await selected.focus();await press('Delete');await L('#dockFind').waitFor();assert.equal(await tabs.count(),1);
await B('展开面板').click();assert((await L('.toolDock').boundingBox()).width>1390);await snap('11-expand');await B('收起右栏').click();
await B('切换右栏').click();assert(Math.abs((await L('.toolDock').boundingBox()).width-390)<=1);
await L('#dockFind').fill('审阅');await press('Enter');assert.equal(await selected.innerText(),'审阅');
await B('新标签页').click();await L('.dockCards button[aria-label="本地查询"]').click();await L('.dockQuery textarea').fill('查询草稿');await press('Control+w');await L('.dlg-confirm').waitFor();await press('Escape');assert.equal(await L('.dockQuery textarea').inputValue(),'查询草稿');
await tabs.first().click();await M('视图').click();await M('对比布局').hover();await fly.waitFor();await snap('11-layout');
await M('统一差异').click();await fly.waitFor({state:'hidden'});assert.equal(await L('.menus11 [role=menu]').count(),0);
await M('文件').click();await press('Home');await press('ArrowDown');await press('ArrowDown');await press('ArrowRight');await fly.waitFor();
assert.match(await L(':focus').innerText(),/导入文件/);await press('Escape');await fly.waitFor({state:'hidden'});assert.equal(await L('.menus11 [role=menu]').count(),1);
await press('Escape');await M('视图').click();await M('侧栏').click();await M('工作台侧栏').click();await filter.fill('巡检');assert.equal(await node.count(),2);
await p.addInitScript(()=>{window.__TAURI__={core:{invoke:async k=>k==='window_action'?'false':'Windows · WebView2'}}});
await p.setViewportSize({width:845,height:560});await p.emulateMedia({colorScheme:'light'});await M('视图').click();await M('对比布局').hover();await fly.waitFor();
const rect=await fly.boundingBox();assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=845&&rect.y+rect.height<=560);await snap('11-small');
await press('Escape');await press('Escape');
await p.reload();await L('.launch').waitFor();
const close=await L('[data-win=close]').boundingBox(),help=await M('帮助').boundingBox(),title=await L('.projectChoice').boundingBox();
assert(close.x+close.width<=846&&title.x>=help.x+help.width);await snap('11-caption');
assert.equal(errors.length,0);console.log('PASS Studio navigation and dock');
}catch(err){console.error(err.stack);await p.screenshot({path:dst('11-failed.png')}).catch(()=>{});throw err}
finally{
 // Edge can delay pipe teardown after the page closes. Preserve any assertion
 // failure while bounding shutdown of this private test runner.
 await Promise.race([b.close(),new Promise(resolve=>setTimeout(resolve,8000))])
}
})().then(()=>process.exit(0),err=>{console.error(err);process.exit(1)})
