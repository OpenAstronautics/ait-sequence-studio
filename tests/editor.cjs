const {chromium}=require('playwright-core'), fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert');
const root=process.cwd(),url=pathToFileURL(path.join(root,'dist/index.html')).href,review=process.env.REVIEW||fs.mkdtempSync(path.join(require("os").tmpdir(),"aitstudio-")),asset=n=>path.join(root,'examples/演示素材',n),dst=n=>path.join(review,n);
(async()=>{const b=await chromium.launch({executablePath:process.env.EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-networking']});
const p=await b.newPage({offline:true,viewport:{width:1440,height:900},acceptDownloads:true,deviceScaleFactor:1,colorScheme:'dark'});p.setDefaultTimeout(26000);p.setDefaultNavigationTimeout(90000);
const errors=[];p.on('pageerror',e=>{console.log('PAGE',e.message,e.stack?.slice(0,300));errors.push(e)});p.on('console',m=>{if(m.type()==='error')console.log('LOG',m.text().slice(0,160))});
const B=name=>p.getByRole('button',{name,exact:true}),click=name=>B(name).first().click(),txt=s=>p.getByText(s,{exact:true}).first(),dialog=()=>p.locator('dialog[open]'),wait=ms=>p.waitForTimeout(ms),L=s=>p.locator(s),ok=()=>dialog().locator('[type=submit]').click(),snap=async name=>{await wait(145);await p.mouse.move(2,2);await wait(120);await p.screenshot({path:dst(name+'.png')});console.log(name)},get=()=>p.locator('body').innerText(),open=async(...n)=>{await p.locator('#open').setInputFiles(n);await dialog().waitFor()},feed=async(...n)=>open(...n.map(asset)),save=async(name,cb=ok)=>{const event=p.waitForEvent('download');await cb();const down=await event;await down.saveAs(dst(name));await dialog().waitFor({state:'hidden'})};
const zips=['联试基线_R01.zip','联试修订_R02.zip'];
try{
await p.goto(url);await p.waitForSelector('.launch');
{
await txt("审阅版本变更").click();await L('.diffgrid').waitFor();await snap("01");
const nodes=L(".nodes8 .entry8 > button:first-of-type"), boxes=L(".entry8 input"), picked=L(".entry8.pickedItem");
await nodes.nth(0).click();await nodes.nth(2).click({modifiers:['Control']});assert.equal(await picked.count(),2);
await nodes.nth(5).click({modifiers:['Shift']});assert.equal(await picked.count(),4);
await nodes.nth(7).click({modifiers:['Control','Shift']});assert.equal(await picked.count(),6);await snap("02");
await click("对比所选 6 对");await wait(200);console.log("compare",await L('.workstatus').innerText());await click('清除选择');await L('.branchPick input').first().click();assert.equal(await picked.count(),2);
await boxes.first().click();assert.equal(await picked.count(),1);assert(await L('.branchPick input').first().evaluate(e=>e.indeterminate));await click('清除选择');
await click('文件视图');await nodes.first().click();await nodes.nth(2).click({modifiers:['Control']});assert.equal(await picked.count(),2);await snap('03');await click("对比两份文件");await L('.diffgrid').waitFor();
await boxes.nth(1).click();await boxes.nth(3).click({modifiers:['Shift']});assert.equal(await picked.count(),3);await p.keyboard.press("Control+a");assert.equal(await picked.count(),22);await p.keyboard.press("Escape");assert.equal(await picked.count(),0);await click("软件设置");await click("补全与语言服务");await snap("04");
}
await p.reload();
{
await txt('多分系统指令编写').click();await L('.editgrid').waitFor();
await L('[data-cell=C3]').dblclick();const entry=p.getByLabel("编辑单元格");await entry.fill('IMG.S');await L(".wordPopup button").first().waitFor();await snap('05-help');console.log('choices',await L(".wordPopup").innerText());await p.keyboard.press('Tab');await dialog().waitFor();assert.equal(await L('.dlg-insertCommand').count()+await L('.cmdResults').count()>0,true);await snap("06-params");await p.keyboard.press('Escape');
await L('[data-cell=B4]').dblclick();await entry.fill('图');await L('.wordPopup button').first().waitFor();await p.keyboard.press('Tab');await wait(200);assert.equal(await L('[data-cell=B4]').innerText(),'图像');
await L('[data-cell=B5]').dblclick();await entry.fill('图');await p.keyboard.press('Escape');await wait(120);assert.equal(await L('.wordPopup').count(),0);await p.keyboard.press('Escape');await wait(100);console.log('original retained',await L('[data-cell=B5]').innerText());await L('[data-cell=D5]').click();await p.keyboard.press("Control+j");await L(".wordPopup").waitFor();await snap('07-manual');
}
{
await p.addInitScript(()=>{
 const calls=window.testCalls=[];
 window.__TAURI__={core:{invoke:async(action,x)=>{
  calls.push([action,x]);
  if(action==='lsp_choose')return '测试服务.exe';
  if(action==='lsp_call'){await new Promise(r=>setTimeout(r,x.text==='abc'?640:30));return [{label:x.text+'-lsp',detail:'服务'}]}
  if(action==='complete_local')return x.prefix+'-ai';
  if(action==='window_action')return 'false';
  if(action==='save_copy')return x.name
 }}}
});
await p.reload();await txt('多分系统指令编写').click();await L('.editgrid').waitFor();await click("补全与语言服务");await click("选择并连接…");await txt('断开服务').waitFor();await p.getByLabel('模型名称').fill('mock');await p.getByLabel('启用 AI 续写建议').check();await ok();
await L('[data-cell=G4]').dblclick();const field=p.getByLabel("编辑单元格");await field.fill("abc");await wait(420);await field.fill('abcd');await wait(940);
console.log('suggestions',await L('.wordPopup').innerText());assert(!(await L('.wordPopup').innerText()).includes('abc-lsp'));
await txt('abcd-ai').click();await wait(200);assert.equal(await L('[data-cell=G4]').innerText(),'abcd-ai');
const calls=await p.evaluate(()=>window.testCalls.filter(x=>x[0]==='complete_local'||x[0]==='lsp_call'));for(const [m,v] of calls)assert.deepEqual(Object.keys(v).sort(),m==='complete_local'?['model','port','prefix']:['character','language','text']);
await p.keyboard.press('Control+z');await wait(180);assert.notEqual(await L('[data-cell=G4]').innerText(),'abcd-ai');
await L('[data-cell=G4]').dblclick();await field.fill("保存时提交");await p.keyboard.press("Control+s");await dialog().waitFor();assert.equal(await L('[data-cell=G4]').innerText(),'保存时提交');await p.keyboard.press('Escape');
}
assert.equal(errors.length,0);console.log("PASS Desktop renderer, reports",review)
}finally{
 // Edge can delay pipe teardown after the page closes. Preserve any assertion
 // failure while bounding shutdown of this private test runner.
 await Promise.race([b.close(),new Promise(resolve=>setTimeout(resolve,8000))])
}
})().then(()=>process.exit(0),err=>{console.error(err);process.exit(1)})
