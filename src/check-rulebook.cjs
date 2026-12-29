'use strict';
// Run from any folder with Node.js. No access to local engineering data.
const a=require('node:assert/strict'), R=require('./rulebook.cjs'), {plan,files}=require('./rule-demo.json');
const store=Object.fromEntries(files.map(([id,name,fmt,rows])=>[id,{id,name,rows,width:Math.max(...rows.map(r=>r.length)),sheet:id==='image'?fmt:'正文'}]));
const resolve=(id,sheet)=>store[id]?.sheet===sheet?store[id]:null;
const db=R.compile(plan,resolve),data=store.seq.rows,main=R.scan(db,data);
a.deepEqual(db.errors,[]);a.equal(db.entries.length,12);
a.deepEqual(main.states,{pass:8,review:3,error:4,blank:0});a.equal(main.issues.length,8);
a.deepEqual(main.issues.slice(0,2).map(x=>[x.i,x.j,x.why]),[[2,3,'数值越界'],[2,4,'数值越界']]);
const row=(n)=>main.records.find(r=>r.i===n-1);
a.equal(row(4).cmd.params[0].name,'色彩模式');a.equal(row(7).cmd.params[0].name,'格式');a.equal(row(7).issues[0].why,'枚举不匹配');
a.equal(row(8).issues[0].why,'缺少必填参数');a.equal(row(8).issues[0].addr.file,'attrs');
a.equal(row(10).level,'review');a.equal(row(11).issues[0].why,'未收录指令');a.equal(row(12).issues[0].why,'应为安全整数');
a.equal(row(13).issues[0].why,'多条定义');a.equal(row(14).level,'pass');a.equal(row(15).cmd.params.length,0);
const unconfirmed=structuredClone(plan);delete unconfirmed.catalogs[2].zero;
a.equal(R.scan(R.compile(unconfirmed,resolve),data).records.find(r=>r.i===14).level,'review');
const packed={...plan,target:'packed',scope:0,command:2,slots:[1],layout:'packed',note:3,range:4};
const second=R.scan(R.compile(packed,resolve),store.packed.rows);
a.deepEqual(second.states,{pass:2,review:0,error:4,blank:0});
a.deepEqual(second.issues.map(x=>x.why),['数值越界','数值越界','重复的参数键','未知参数名']);
a.equal(R.audit(R.compile({...plan,scope:-1},resolve),data[3],3).issues[0].why,'多条定义');
a.equal(R.audit(db,['','','SET_MODE'],1).issues[0].why,'缺少分系统标识');
a.equal(R.audit(db,['','图像','SET_MODE','灰度','富余'],1).issues[0].why,'多余的参数值');
a.equal(R.audit(db,['','图像','IMG.EXPORT','PNG',''],1).issues.length,0);
const disabled=R.compile({...plan,paused:true},resolve);
a.equal(R.scan(disabled,data).states.pass,0);
a.equal(R.scan(R.compile(plan,id=>id==='attrs'?null:store[id]),data).states.pass,0);
a.ok(R.validatePlan({...plan,slots:[2]}));a.ok(R.validatePlan({...packed,eq:';'}));a.ok(R.validatePlan({...plan,command:-1}));
for(const [expr,value,level] of [['[5,40)','5',null],['[5,40)','40','error'],['>0','0','error'],['0～1','0',null],['≥-2','-3','error'],['≤2','1e301','error'],['1~5','0x2','error'],['1..2','1.5',null],['1~5','NaN','error'],['-2~-1','-1.5',null],['1~3','1.2.3','error'],['[1,1)','1','review'],['附录','5','review'],['A|B','b','error'],['A|B','B',null],['','5','review']]){
 const x=R.testValue({spec:R.spec({expr})},value);a.equal(x?.level??null,level,expr+' '+value);
}
const old=store.image.rows[0];store.image.rows[0]=old.map(()=> '任意重复标题');
a.deepEqual(R.scan(R.compile(plan,resolve),data).states,main.states);
console.log('PASS · rulebook · 3 layouts, 2 targets, scope, ranges, duplicates, stale refs and custom headings.');
