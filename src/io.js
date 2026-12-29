import {validatePlan} from './rulebook.cjs';
import {zipSync,unzipSync,strToU8} from 'fflate';
import {createPlatformAdapter,roleActions} from '@ait/ait-sdk';
import {encode,decode,joinCSV,readText,bytes64} from './codec';
import sample from './sample.json';
import {native,saveNative} from './platform';
const limit=24*1024*1024;
export const adapter=createPlatformAdapter({runtime:native?'native':'web',capabilities:roleActions('editor',{editor:['readLocal','downloadCopy']}),
 rules:{readLocal:{capability:'readLocal',validateInput:f=>f instanceof File&&f.size<=limit,validateOutput:v=>v instanceof Uint8Array},
 downloadCopy:{capability:'downloadCopy',validateInput:x=>x?.data instanceof Uint8Array&&/^[^\\/:*?"<>|]{1,170}\.(xlsx|tsv|csv|txt|aitseqproj|zip)$/i.test(x.name),validateOutput:x=>typeof x==='string'}},
 transport:async(action,item)=>{
 if(action==='readLocal')return {ok:true,value:new Uint8Array(await item.arrayBuffer())};
 if(native){try{return {ok:true,value:await saveNative(item)}}catch(e){return {ok:true,value:'!error!'+String(e)}}}
 const url=URL.createObjectURL(new Blob([item.data],{type:'application/octet-stream'})),a=document.createElement('a');a.href=url;a.download=item.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 return {ok:true,value:item.name}
 }});
export const ext=p=>p.slice(p.lastIndexOf('.')+1).toLowerCase(),base=p=>p.split('/').pop(),stem=p=>base(p).replace(/\.[^.]+$/,'');
export const goodPath=s=>typeof s==='string'&&s.length>0&&s.length<=350&&!s.split('/').some(z=>!z||z==='.'||z==='..'||/[\\:*?"<>|\x00-\x1f]|[. ]$/.test(z)||['__proto__','prototype','constructor'].includes(z));
export const supported=p=>/\.(xlsx|csv|tsv|txt)$/i.test(p);
export function col(n){let s='';do{s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26)-1}while(n>=0);return s}
export const cols=a=>a.reduce((n,r)=>Math.max(n,r.length),0);
function extract(b,match){
 let n=0,total=0;const names=new Set();
 const pkg=unzipSync(b,{filter:x=>{if(++n>3200)throw Error('ZIP 成员过多');if(!match(x.name))return false;if(names.has(x.name))throw Error("同一压缩包内存在重复路径 · "+x.name);names.add(x.name);
 if(!goodPath(x.name)||(total+=x.originalSize)>48*1024*1024)throw Error('压缩包路径无效或展开超过 48 MiB');return true}});
 return pkg
}
const parse=b=>{if(!b)throw Error('缺少工作簿部件');const s=decode(b,'UTF-8');if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('不支持此 XML');const doc=new DOMParser().parseFromString(s,'application/xml');if(doc.querySelector('parsererror'))throw Error('XML 无法解析');return doc};
const list=(n,k)=>Array.from(n.getElementsByTagNameNS('*',k)),str=n=>list(n,'t').map(t=>t.textContent).join('');
function readBook(b){
 const pkg=extract(b,p=>/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(p)),book=parse(pkg['xl/workbook.xml']),rels=parse(pkg['xl/_rels/workbook.xml.rels']);
 const shared=pkg['xl/sharedStrings.xml']?list(parse(pkg['xl/sharedStrings.xml']),'si').map(str):[];
 let count=0,readonly=false;const sheets=[];
 for(const node of list(book,'sheet')){
  const path=list(rels,'Relationship').find(k=>k.getAttribute('Id')===node.getAttribute('r:id'))?.getAttribute('Target');
  if(!path)throw Error('无法定位工作表');const doc=parse(pkg[path.startsWith('/')?path.slice(1):'xl/'+path.replace(/^\.\//,'')]);
  const a=[];let nr=0,nc=0,seen=false;
  for(const row of list(doc,'row')){
   const pos=+(row.getAttribute('r')||a.length+1);if(pos>10000||pos<1||!Number.isInteger(pos))throw Error('工作表超出原型 10,000 行限制');
   while(a.length<pos)a.push([]);
   const r=a[pos-1];let k=0;
   for(const c of list(row,'c')){
    if(++count>220000)throw Error('工作簿超过原型 22 万单元格限制');
    const ref=c.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
    const i=ref?[...ref].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0)-1:k;k=i+1;
    if(i>=256)throw Error('工作表超过原型 256 列限制');
    const t=c.getAttribute('t'),v=list(c,'v')[0]?.textContent,f=list(c,'f')[0];
    if(f||t==='e'||t==='d'){readonly=true}
    const x=f?'='+f.textContent:t==='inlineStr'?str(c):v==null?null:t==='s'?shared[+v]:t==='b'?v==='1':(!t||t==='n')&&v!==''&&isFinite(+v)?+v:v;
    if(x==null)continue;
    while(r.length<i)r.push(null);r[i]=x;nr=pos;nc=Math.max(nc,i+1);seen=true;
   }
  }
  const dimension=list(doc,'dimension')[0]?.getAttribute('ref'),end=dimension?.split(':').pop()?.match(/^([A-Z]+)(\d+)$/);
  const bad=end&&(Number(end[2])<nr||[...end[1]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)<nc);
  if(list(doc,'mergeCell').length)readonly=true;
  sheets.push({name:node.getAttribute('name'),rows:a,head:[],warning:bad?'文件标注范围 '+dimension+' 偏小，已按实际单元格读取到 '+col(nc-1)+nr:'',used:seen});
 }
 if(!sheets.length)throw Error('工作簿没有工作表');return {sheets,readonly}
}
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function makeBook(sheets){
 const pkg={},ns='http://schemas.openxmlformats.org/',main=ns+'spreadsheetml/2006/main',rel=ns+'officeDocument/2006/relationships';
 const put=(p,t)=>pkg[p]=strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+t);
 const links=a=>'<Relationships xmlns="'+ns+'package/2006/relationships">'+a.map(([typ,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+typ+'" Target="'+path+'"/>').join('')+'</Relationships>';
 put('[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>');
 put('_rels/.rels',links([['officeDocument','xl/workbook.xml']]));
 put('xl/_rels/workbook.xml.rels',links(sheets.map((s,i)=>['worksheet','worksheets/sheet'+(i+1)+'.xml'])));
 put('xl/workbook.xml','<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+esc(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>');
 sheets.forEach((s,i)=>put('xl/worksheets/sheet'+(i+1)+'.xml','<worksheet xmlns="'+main+'"><sheetData>'+s.rows.map((r,j)=>'<row r="'+(j+1)+'">'+r.map((v,k)=>{
  if(v==null)return '';const c='<c r="'+col(k)+(j+1)+'"';
  if(typeof v==='number')return c+'><v>'+v+'</v></c>';
  if(typeof v==='boolean')return c+' t="b"><v>'+Number(v)+'</v></c>';
  if(/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v))throw Error('单元格含有不支持的控制字符');
  return c+' t="inlineStr"><is><t xml:space="preserve">'+esc(v).replace(/\r/g,'&#13;')+'</t></is></c>'
 }).join('')+'</row>').join('')+'</sheetData></worksheet>'));
 return zipSync(pkg)
}
let n=0;
export const uid=()=>('x'+Date.now().toString(36)+'_'+(++n));
export const activeSheet=f=>f.sheets[f.si],matrix=f=>activeSheet(f).rows,header=f=>activeSheet(f).head.at(-1)||0;
export const fmt=f=>ext(f.path).toUpperCase();
export function loadDoc(path,b,rd={},id=uid()){
 if(!goodPath(path)||!supported(path)||b.length>limit)throw Error('文件名、类型或大小不支持');
 const f={id,path,bytes:b,si:0,undo:[],redo:[],r:0,c:0,dirty:false};
 if(ext(path)==='xlsx'){
  Object.assign(f,readBook(b));const idx=f.sheets.findIndex(s=>s.name===rd.sheet);
  if(rd.sheet&&idx<0)throw Error('未找到工程指定的工作表 '+rd.sheet);
  if(idx>=0)f.si=idx;
  else if(f.sheets.length>1){f.si=f.sheets.reduce((k,s,i)=>s.rows.flat().filter(x=>x!=null).length>f.sheets[k].rows.flat().filter(x=>x!=null).length?i:k,0);f.pending=true}
  activeSheet(f).head=rd.headerRows||[];f.read={kind:'xlsx'}
 }else{
  if(b.length>4*1024*1024)throw Error('文本超过原型 4 MiB 限制');
  const t=readText(b,path,rd);f.read=t.read;f.sheets=[{name:'正文',rows:t.rows,head:t.read.headerRows,warning:t.warning}];
 }
 if(header(f)>matrix(f).length)throw Error('表头行超出文件范围');
 f.r=Math.min(header(f),Math.max(0,matrix(f).length-1));return f
}
export function options(f){
 const s=activeSheet(f),r=f.read;
 if(r.kind==='xlsx')return {kind:'xlsx',sheet:s.name,headerRows:s.head};
 const o={kind:r.kind,encoding:r.encoding,bom:r.bom,newline:r.newline};return r.kind==='text'?o:{...o,delimiter:r.delimiter,quote:r.quote,headerRows:s.head}
}
export function serialize(f,format=ext(f.path),opt=f.read,force=false){
 if(!force&&!f.dirty&&format===ext(f.path)&&f.bytes)return f.bytes;
 if(format==='xlsx'){
  if(f.readonly)throw Error('复杂工作簿仅允许下载未改动的原件');
  return makeBook(f.sheets.map(s=>({...s,name:f.read.kind==='xlsx'?s.name:'Sheet1'})))
 }
 const d=opt.delimiter??(format==='csv'?',':format==='tsv'?'\t':'');
 if(!d&&cols(matrix(f))>1)throw Error('多列表格另存为文本时请选择分隔符');
 if(opt.newline==='mixed')throw Error('含混合换行，另存前请选择统一的换行方式');
 const o={...opt,delimiter:d};return encode(joinCSV(matrix(f),o),o.encoding||'UTF-8',o.bom)
}
export const demoEntries=()=>Object.entries(sample).map(([path,b])=>({path,b:bytes64(b)}));
export async function entries(files){
 const result=[],bad=[];let size=0;
 for(const file of files){
  const p=file.webkitRelativePath||file.name;
  if(base(p).startsWith('~$')||!/\.(aitseqproj|xlsx|txt|tsv|csv|zip)$/i.test(p)){bad.push(p);continue}
  const res=await adapter.invoke('readLocal',file);if(!res.ok)throw Error(p+' 无法读取或大于 24 MiB');
  if(ext(p)==='zip'){
   const pkg=extract(res.value,k=>{if(/\.(aitseqproj|xlsx|txt|tsv|csv)$/i.test(k)&&!base(k).startsWith('~$'))return true;if(!k.endsWith('/'))bad.push(k);return false});
   for(const [path,b] of Object.entries(pkg)){result.push({path,b});size+=b.length}
  }else{result.push({path:p,b:res.value});size+=res.value.length}
  if(result.filter(e=>supported(e.path)).length>500||size>48*1024*1024)throw Error('每次最多打开 500 个文件、48 MiB 解压数据')
 }
 if(!result.length)throw Error('没有可打开的序列文件或工程。支持 XLSX、CSV、TSV、TXT 和工程 ZIP。');
 result.skipped=bad.length;return result
}
const mode=(v,set)=>{if(!set.includes(v))throw Error('工程文件包含不支持的比较规则');return v};
export function unpack(list,existing=[]){
 const manifests=list.filter(e=>ext(e.path)==='aitseqproj');if(manifests.length!==1)throw Error('请每次只打开一个工程');
 const {path,b}=manifests[0],prefix=path.slice(0,-base(path).length);
 const v=JSON.parse(decode(b,'UTF-8'));
 if(v.format!=='ait.sequence-project'||![1,2,3,4].includes(v.version)||!Array.isArray(v.files)||!Array.isArray(v.comparisons)||v.files.length>500)throw Error('需要 v1 至 v4 格式的 .aitseqproj 工程');
 const ids=new Set(),check=id=>{if(typeof id!=='string'||!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(id)||ids.has(id))throw Error('工程 ID 重复或无效');ids.add(id)};
 const docs=v.files.map(k=>{
  check(k.id);if(!goodPath(k.path)||!supported(k.path)||k.member)throw Error('暂不支持此来源路径或 ZIP 嵌套成员');
  const rd=k.read;
  if(!rd||!['text','delimited','xlsx'].includes(rd.kind)||rd.headerRows&&(!Array.isArray(rd.headerRows)||rd.headerRows.some(n=>!Number.isInteger(n)||n<1))||rd.kind==='delimited'&&(typeof rd.delimiter!=='string'||rd.delimiter.length!==1||typeof rd.quote!=='string'||rd.quote.length!==1)||rd.kind!=='xlsx'&&typeof rd.encoding!=='string')throw Error('工程文件的读取设置无效');
  const hits=list.filter(e=>e.path===prefix+k.path||e.path===k.path);
  const bytes=hits.length===1?hits[0].b:existing.find(f=>f.path===k.path&&!f.dirty)?.bytes;
  if(bytes)try{return {...loadDoc(k.path,bytes,k.read,k.id),expected:k.sha256}}catch(e){return {...k,missing:true,reason:e.message,unread:bytes}}
  return {...k,missing:true}
 });
 const pairs=v.comparisons.map(k=>{check(k.id);if(!docs.some(f=>f.id===k.left)||!docs.some(f=>f.id===k.right)||k.left===k.right)throw Error('工程比较缺少有效文件引用');
  for(const a of ['columnPairs','keyPairs'])if(k[a]&&(!Array.isArray(k[a])||k[a].some(p=>!p||![p.left,p.right].every(i=>Number.isInteger(i)&&i>=1&&i<=256))))throw Error('无效的列对应设置');
  return {id:k.id,left:k.left,right:k.right,rows:mode(k.rows,['position','ordered','key']),columns:mode(k.columns,['position','unique-name','manual']),keyPairs:k.keyPairs,columnPairs:k.columnPairs,saved:true,index:0}});
 const baseIds=v.version>=3?v.baselineFileIds:v.version===2?[v.baselineFileId]:[];
 const batches=v.version>=3?v.batches:[],fileIds=new Set(docs.map(x=>x.id));
 function validIds(x){return Array.isArray(x)&&x.every(i=>fileIds.has(i))&&new Set(x).size===x.length}
 if(!validIds(baseIds)||!Array.isArray(batches))throw Error('工程基线引用无效');
 const seen=new Set();
 for(const group of batches){
  check(group.id);
  if(!validIds(group.left)||!validIds(group.right)||!group.left.length||!group.right.length||group.left.some(x=>group.right.includes(x))||![group.name,group.baseName,group.revName].every(s=>typeof s==='string'&&s.length>0)||!group.paths||![...group.left,...group.right].every(id=>goodPath(group.paths[id]))||!Array.isArray(group.matches)||!validIds(group.singles))throw Error('版本成员或路径无效');
  const L=new Set(),R=new Set();
  for(const x of group.matches){
   const p=pairs.find(t=>t.id===x.pairId);
   if(!p||seen.has(p.id)||!group.left.includes(p.left)||!group.right.includes(p.right)||L.has(p.left)||R.has(p.right)||!['path','manual','accepted'].includes(x.method))throw Error('批量对比必须使用一一对应的有效文件');
   seen.add(p.id);L.add(p.left);R.add(p.right);
   Object.assign(p,{batch:group.id,method:x.method,enabled:x.enabled!==false,done:x.done===true})
  }
  if(group.singles.some(id=>L.has(id)||R.has(id)||![...group.left,...group.right].includes(id)))throw Error('无效的未配对记录');
  delete group.matches
 }
 const assists=v.version>=3?(v.completions??[]):[];
 if(!Array.isArray(assists)||assists.some(x=>!fileIds.has(x.source)||!fileIds.has(x.target)||x.source===x.target||typeof x.sourceSheet!=='string'||typeof x.targetSheet!=='string'||![x.at,x.from,x.note].every((j,k)=>Number.isInteger(j)&&j>=(k===2?-1:0)&&j<256)))throw Error('补全来源或列设置无效');
 const plans=v.version===4?v.rulePlans:[];
 if(!Array.isArray(plans)||plans.length>500||plans.some(p=>validatePlan(p)||!fileIds.has(p.target)||p.catalogs.some(c=>!fileIds.has(c.source)||c.mode==='join'&&!fileIds.has(c.join)))||new Set(plans.map(p=>JSON.stringify([p.target,p.sheet]))).size!==plans.length)throw Error('工程指令表映射无效或文件未引用');
 return {name:stem(path),docs,pairs,batches,baseIds,assists,plans}


}
export async function digest(bytes){if(!globalThis.crypto?.subtle)return;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')}
export async function saveProject(p,pack){
 if(p.docs.length>500)throw Error('工程上限为 500 个文件');
 const baseIds=p.baseIds||[],groups=p.batches||[],allBases=new Set([...baseIds,...groups.flatMap(b=>b.left)]);
 if([...allBases].some(id=>!p.docs.some(f=>f.id===id)))throw Error('工程基线不存在');
 if(!pack&&p.docs.some(f=>allBases.has(f.id)&&f.dirty))throw Error('工程基线含有编辑。请下载完整工程包，以保留这版基线。');
 const z=Object.create(null),files=[],comparisons=[];
 for(const f of p.docs){
  if((f.missing||f.pending||f.changed)&&pack)throw Error('请先核对来源和工作表 · '+f.path);
  if(f.pending||f.changed)throw Error('请先核对来源和工作表 · '+f.path);
  const data=pack?serialize(f):f.bytes;
  if(pack){if(z[f.path])throw Error('重复路径 · '+f.path);z[f.path]=data}
  files.push({id:f.id,path:f.path,read:f.missing?f.read:options(f),sha256:data?await digest(data):f.sha256})
 }
 for(const c of p.pairs.filter(c=>c.saved))comparisons.push({id:c.id,left:c.left,right:c.right,rows:c.rows,columns:c.columns,keyPairs:c.rows==='key'?c.keyPairs:undefined,columnPairs:c.columns==='manual'?c.columnPairs:undefined});
 const version=p.plans?.length?4:p.assists?.length||groups.length||baseIds.length>1?3:baseIds.length?2:1;
 const batches=groups.map(({id,name,baseName,revName,left,right,singles,paths})=>({id,name,baseName,revName,left,right,singles,paths,matches:p.pairs.filter(c=>c.batch===id).map(c=>({pairId:c.id,method:c.method,enabled:c.enabled,done:!!c.done}))}));
 const name=p.name+'.aitseqproj',raw=encode(JSON.stringify({format:'ait.sequence-project',version,...(version>=3?{rulePlans:version===4?p.plans:undefined,batches,baselineFileIds:baseIds,completions:p.assists?.length?p.assists:undefined}:version===2?{baselineFileId:baseIds[0]}:{}),files,comparisons},null,2));
 if(!pack)return {name,data:raw};z[name]=raw;if(Object.values(z).reduce((n,x)=>n+x.length,0)>48*1024*1024)throw Error('工程展开后超过 48 MiB');const data=zipSync(z);if(data.length>limit)throw Error('工程包超过 24 MiB，请拆分后保存');
 return {name:p.name+'.zip',data}
}
