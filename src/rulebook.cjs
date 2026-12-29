// No column is inferred from a business name. Row start is one-based, columns are zero-based.
'use strict';
const text=v=>String(v??''),clean=v=>text(v).trim(),blank=v=>clean(v)==='',at=(r,j)=>j>=0?text(r?.[j]):'';
const number=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/;
const numeric=v=>number.test(clean(v))&&Number.isFinite(Number(v));
function spec(param){
 const {expr='',min='',max='',choices='',separator='|'}=param;
 let lo=clean(min),hi=clean(max),low=true,high=true,e=clean(expr),list=clean(choices);
 const invalid=message=>({kind:'review',view:[e,list,lo,hi].filter(Boolean).join(' / ')||'未定义',message});
 if([!!e,!!list,!!(lo||hi)].filter(Boolean).length>1)return invalid('同时出现多种约束，请核对来源');
 if(e){
  let m=e.match(/^([[(])\s*([^,，]*)[,，]([^,，]*)\s*([\])])$/);
  if(m){low=m[1]==='[';high=m[4]===']';lo=clean(m[2]);hi=clean(m[3]);if(!lo&&!hi)return invalid('空区间')}
  else if((m=e.match(/^(.+?)\s*(?:~|～|至|\.\.)\s*(.+)$/))){lo=clean(m[1]);hi=clean(m[2])}
  else if((m=e.match(/^(>=|<=|>|<|≥|≤)\s*(.+)$/))){if(['>=','>','≥'].includes(m[1])){lo=m[2];low=m[1]!=='>'}else{hi=m[2];high=m[1]!=='<'}}
  else if(separator&&e.includes(separator))list=e;
  else return invalid('无法解释约束原文')
 }
 if(list){
  const values=list.split(separator||'|').map(clean);
  if(values.some(blank)||values.length!==new Set(values).size)return invalid('枚举包含空项或重复项');
  return {kind:'list',values,view:values.join(' / ')}
 }
 if(lo||hi){
  if(lo&&!numeric(lo)||hi&&!numeric(hi))return invalid('上下限不是有效数值');
  const a=lo?Number(lo):-Infinity,b=hi?Number(hi):Infinity;
  if(a>b||a===b&&(!low||!high))return invalid('上下限相互矛盾');
  return {kind:'number',a,b,low,high,view:(lo&&low?'[':'(')+(lo||'−∞')+', '+(hi||'+∞')+(hi&&high?']':')')}
 }
 return {kind:'any',view:'未提供范围'}
}
function testValue(p,v){
 const t=p.spec;
 if(blank(v)&&p.required)return {level:'error',why:'缺少必填参数'};
 if(t.kind==='review')return {level:'review',why:t.message};
 if(blank(v))return null;
 if(t.kind==='list'&&!t.values.includes(text(v)))return {level:'error',why:'枚举不匹配'};
 if(t.kind==='number'){
  if(!numeric(v))return {level:'error',why:'应为数值'};
  const n=Number(v);
  if(n<t.a||n>t.b||n===t.a&&!t.low||n===t.b&&!t.high)return {level:'error',why:'数值越界'}
 }
 if(p.integer&&(!numeric(v)||!Number.isSafeInteger(Number(v))))return {level:'error',why:'应为安全整数'};
 if(t.kind==='any'&&!p.integer)return {level:'review',why:'未提供取值约束'};
 return null
}
const columns=['name','min','max','expr','choices','def','unit','help','required'];
function validatePlan(p){
 const token=v=>typeof v==='string'&&v.length<=80,idx=n=>Number.isInteger(n)&&n>=0&&n<256,optional=n=>n===-1||idx(n),start=n=>Number.isInteger(n)&&n>=1&&n<=10000;
 if(!p||typeof p.target!=='string'||typeof p.sheet!=='string'||!start(p.start)||!idx(p.command)||!optional(p.scope)||!optional(p.note)||!optional(p.range)||!['slots','packed'].includes(p.layout)||!Array.isArray(p.slots)||!p.slots.every(idx))return '请指定目标文件、指令列、起始行和参数位置';
 const dest=[p.command,p.scope,p.note,p.range,...p.slots].filter(n=>n>=0);
 if(new Set(dest).size!==dest.length)return '序列写入列不能重叠';
 if(p.layout==='packed'&&(p.slots.length!==1||!token(p.sep)||!token(p.eq)||!p.sep||!p.eq||p.sep===p.eq||p.sep.includes(p.eq)||p.eq.includes(p.sep)))return '请选一个参数列，并指定两个不同的分隔符';
 if(!Array.isArray(p.catalogs)||!p.catalogs.length||p.catalogs.length>256)return '至少添加一张来源表';
 for(const c of p.catalogs){
  if(!c||typeof c.source!=='string'||!c.source||typeof c.sheet!=='string'||c.source===p.target&&c.sheet===p.sheet||typeof c.scope!=='string'||!clean(c.scope)||!token(c.separator)||!token(c.yes)||!token(c.no)||!idx(c.code)||!start(c.first)||!optional(c.desc)||!optional(c.title)||!['long','wide','join'].includes(c.mode))return '请指定来源、分系统标识、指令列和起始行，来源与目标须分开';
  if(c.mode==='join'&&(!c.join||typeof c.joinSheet!=='string'||c.join===p.target&&c.joinSheet===p.sheet||!start(c.joinFirst)||!idx(c.joinKey)))return '请指定参数表、起始行及关联列';
  if(typeof c.separator!=='string'||!c.separator)return '请指定枚举分隔符';
  if(c.zero!==undefined&&(!Array.isArray(c.zero)||c.zero.some(k=>typeof k!=='string'||blank(k))))return '请检查无参数指令列表';
  if(!Array.isArray(c.groups)||c.groups.length>256||c.mode!=='wide'&&c.groups.length!==1)return '请检查来源参数映射';
  for(const g of c.groups){
   if(!g||typeof g.literal!=='string'||typeof g.must!=='boolean'||typeof g.integer!=='boolean'||!columns.every(k=>optional(g[k]))||g.name<0&&!clean(g.literal))return '请为每组参数指定名称列，或直接填写参数名';
   if(g.required>=0&&(!clean(c.yes)||!clean(c.no)||clean(c.yes)===clean(c.no)))return '请填入来源表中必填和可选的两种不同标记'
  }
 }
 return ''
}
function compile(plan,resolve){
 const entries=[],errors=[],index=new Map(),byCode=new Map();
 const bad=validatePlan(plan);
 function result(){return {plan,entries,errors,index,byCode}}
 if(bad||plan.paused){errors.push(bad||'结构发生变化，请重新确认列映射');return result()}
 function get(file,sheet,cols,first){
  const t=resolve(file,sheet);if(!t||t.block){errors.push(t?.block||'来源文件或工作表不可用');return null}
  if(t.rows.length<first){errors.push(t.name+' 没有可用数据行');return null}
  if(cols.some(x=>x>=t.width)){errors.push(t.name+' 的列已超出表格范围');return null}return t
 }
 for(const c of plan.catalogs){
  const offset=entries.length,joined=c.mode==='join',gcols=c.groups.flatMap(g=>columns.map(k=>g[k]));
  const src=get(c.source,c.sheet,[c.code,c.title,c.desc,...(joined?[]:gcols)],c.first);
  const ps=joined?get(c.join,c.joinSheet,[c.joinKey,...gcols],c.joinFirst):src;
  if(!src||!ps)continue;
  const extra=new Map(),single=new Map(),seen=new Set();
  if(joined)for(let i=c.joinFirst-1;i<ps.rows.length;i++){
   const key=at(ps.rows[i],c.joinKey);if(blank(key)){if(ps.rows[i].some(x=>!blank(x)))errors.push(ps.name+' 第 '+(i+1)+' 行缺少关联值');continue}
   if(!extra.has(key))extra.set(key,[]);extra.get(key).push(i)
  }
  function append(cmd,r,i,g){
   const name=g.name>=0?at(r,g.name):g.literal;
   const addr={file:ps.id,sheet:ps.sheet,row:i,col:g.name>=0?g.name:([g.expr,g.choices,g.min,g.max,g.def].find(j=>!blank(at(r,j)))??0)};
   if(blank(name)){
    if(columns.some(k=>!blank(at(r,g[k]))))cmd.problems.push('第 '+(i+1)+' 行缺少参数名');return
   }
   const req=clean(at(r,g.required));
   const p={name,addr,required:g.required<0?!!g.must:req===clean(c.yes),integer:!!g.integer,separator:c.separator||'|'};
   for(const k of ['min','max','expr','choices','def','unit','help'])p[k]=at(r,g[k]);
   p.spec=spec(p);
   if(g.required>=0&&![clean(c.yes),clean(c.no)].includes(req))cmd.problems.push(name+' 的必填标记未定义');
   if(cmd.params.some(a=>a.name===p.name))cmd.problems.push('重复参数名 · '+name);
   if(!blank(p.def)&&testValue(p,p.def)?.level==='error')cmd.problems.push(name+' 的默认值不满足来源约束');
   if(plan.layout==='packed'&&(name.includes(plan.eq)||name.includes(plan.sep)))cmd.problems.push(name+' 含有参数分隔符');
   cmd.params.push(p)
  }
  for(let i=c.first-1;i<src.rows.length;i++){
   const r=src.rows[i],code=at(r,c.code);
   if(blank(code)){if(r.some(x=>!blank(x)))errors.push(src.name+' 第 '+(i+1)+' 行缺少指令标识');continue}
   const title=at(r,c.title),desc=at(r,c.desc);
   let e=c.mode==='long'&&single.get(code);
   if(!e){
    e={id:entries.length,scope:c.scope,code,title,desc,params:[],problems:[],source:src.name,addr:{file:src.id,sheet:src.sheet,row:i,col:c.code}};
    entries.push(e);single.set(code,e);seen.add(code);
    for(const [map,k] of [[index,JSON.stringify([e.scope,code])],[byCode,code]]){if(!map.has(k))map.set(k,[]);map.get(k).push(e)}
   }else{
    if(title&&e.title&&title!==e.title||desc&&e.desc&&desc!==e.desc)e.problems.push('同一指令的名称或说明存在冲突');
    if(title&&!e.title)e.title=title;if(desc&&!e.desc)e.desc=desc
   }
   if(joined){for(const j of extra.get(code)||[])append(e,ps.rows[j],j,c.groups[0])}
   else for(const g of c.groups)append(e,r,i,g)
  }
  for(const e of entries.slice(offset)){
   e.catalog=plan.catalogs.indexOf(c);
   const zero=c.zero?.includes(e.code);
   if(!e.params.length&&!zero)e.problems.push('未找到参数定义，请在来源映射中确认是否无参数');
   if(zero&&e.params.length)e.problems.push('无参数标记与来源定义有冲突')
  }
  if(joined)for(const key of extra.keys())if(!seen.has(key))errors.push(ps.name+' 的关联项 '+key+' 没有对应的指令');
 }
 if(!entries.length&&!errors.length)errors.push('未找到有效指令');
 return result()
}
function lookup(db,row){
 const p=db.plan,key=at(row,p.command),scope=at(row,p.scope);
 return (p.scope<0?db.byCode.get(key):db.index.get(JSON.stringify([scope,key])))||[]
}
const formatRule=p=>p.spec.view+(p.unit?' '+p.unit:'')+(p.integer?' · 整数':'');
const describe=e=>e.params.map(x=>x.name+' '+formatRule(x)).join('；');
function extract(p,e,row){
 const values=[],extra=[];
 if(p.layout==='slots'){
  for(let k=0;k<e.params.length;k++)values.push(at(row,p.slots[k]));
  for(const j of p.slots.slice(e.params.length))if(!blank(at(row,j)))extra.push({j,value:at(row,j),why:'多余的参数值'})
 }else{
  const j=p.slots[0],s=at(row,j),pairs=new Map();
  if(!blank(s))for(const part of s.split(p.sep)){
   const split=part.indexOf(p.eq),key=split<0?'':part.slice(0,split),v=part.slice(split+p.eq.length);
   if(!key||pairs.has(key)||!e.params.some(x=>x.name===key))extra.push({j,value:part,why:!key?'参数格式不完整':pairs.has(key)?'重复的参数键':'未知参数名'});
   else pairs.set(key,v)
  }
  for(const x of e.params)values.push(pairs.get(x.name)??'')
 }
 return {values,extra}
}
function audit(db,row,i){
 const p=db.plan,issues=[],key=at(row,p.command),scope=at(row,p.scope);
 const add=(j,level,why,want='',name='',value=at(row,j),addr=null)=>issues.push({i,j,level,why,want,name,value,addr});
 if(db.errors.length){add(p.command,'review','来源需核对',db.errors[0]);return {issues}}
 if(blank(key))add(p.command,'error','缺少指令标识');
 if(p.scope>=0&&blank(scope))add(p.scope,'review','缺少分系统标识');
 if(issues.length)return {issues};
 const matches=lookup(db,row);
 if(matches.length!==1){
  add(p.command,'review',matches.length?'多条定义':'未收录指令',matches.length?matches.map(x=>x.scope+' · '+x.source+' 第 '+(x.addr.row+1)+' 行').join(' / '):'检查所属分系统和指令表版本');return {issues}
 }
 const cmd=matches[0],{values,extra}=extract(p,cmd,row);
 for(const why of cmd.problems)add(p.command,'review',why,'检查来源定义','',key,cmd.addr);
 cmd.params.forEach((x,k)=>{
  const j=p.layout==='packed'?p.slots[0]:p.slots[k];
  if(j==null){add(p.command,'review','缺少参数目标列','调整序列映射',x.name,'',x.addr);return}
  const res=testValue(x,values[k]);if(res)add(j,res.level,res.why,formatRule(x),x.name,values[k],x.addr)
 });
 for(const x of extra)add(x.j,'error',x.why,'本指令未定义此项','',x.value);
 if(p.note>=0&&cmd.desc&&at(row,p.note)&&cmd.desc!==at(row,p.note))add(p.note,'review','说明与来源不同',cmd.desc,'',at(row,p.note),cmd.addr);
 if(p.range>=0&&at(row,p.range)&&describe(cmd)!==at(row,p.range))add(p.range,'review','范围说明与来源不同',describe(cmd),'',at(row,p.range),cmd.addr);
 return {cmd,issues,values}
}
function scan(db,rows){
 const records=[],issues=[],marks=new Map(),states={pass:0,error:0,review:0,blank:0};
 for(let i=db.plan.start-1;i<rows.length;i++){
  if(!rows[i].some(v=>!blank(v))){states.blank++;continue}
  const r=audit(db,rows[i],i);const level=r.issues.some(x=>x.level==='error')?'error':r.issues.length?'review':'pass';
  states[level]++;records.push({i,level,...r});issues.push(...r.issues);
  for(const x of r.issues){const k=i+'/'+x.j;if(!marks.has(k)||x.level==='error')marks.set(k,x)}
 }
 return {records,issues,states,marks}
}
module.exports={spec,testValue,validatePlan,compile,lookup,extract,describe,formatRule,scan,audit,blank,at,columns};
