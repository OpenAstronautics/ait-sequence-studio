// AIT Sequence Studio desktop · 0.1.1

import React,{useMemo,useState,useEffect,useRef,useLayoutEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {ThemeScope,TitleBar,Workbench,WorkbenchHeader,CommandBar,Sidebar,StatusBar,PanelResizeHandle,ColumnResizeHandle,DataGrid,DockTabs,ThemePicker,applyDesktopTheme,AboutPanel,useCommandShortcuts} from '@ait/ait-ui';
import {observeSystemColor} from '@ait/ait-sdk';
import {FolderOpen,Folder,FolderInput,FilePlus2,FileSpreadsheet,FileText,FileArchive,Files,FileCode2,Save,Package,Download,Plus,Minus,X,Check,Ellipsis,ChevronRight,ChevronLeft,ChevronDown,ChevronUp,PanelLeft,PanelRight,Search,Undo2,Redo2,ArrowRight,ArrowLeftRight,ArrowRightToLine,ArrowUp,ArrowDown,GitCompareArrows,SquareSplitHorizontal,Table2,Rows3,Columns3,TextCursorInput,ListFilter,ListTree,FilePenLine,ClipboardList,Settings2,SlidersHorizontal,History,BookOpen,Info,AlertCircle,Trash2,Pencil,Copy,SunMoon,Braces,WrapText,CaseSensitive,Text,FolderPlus,Boxes,SaveAll,Globe2,PackageOpen,RefreshCw,Layers,CornerDownLeft,HardDrive,CheckCheck,ChevronsUpDown,Menu} from 'lucide-react';
import {adapter,base,stem,ext,col,cols,fmt,activeSheet as sheet,header,matrix,uid,options,goodPath,supported,loadDoc,serialize,unpack,entries,saveProject,demoEntries,digest,makeBook} from './io';
import {encs,normalize,encode,decode,joinCSV,splitCSV,hasMark,readText} from './codec';
import {val,labels,diff,cellLabel} from './compare';
import family from './family.svg';
import '@ait/ait-ui/styles.css';
import '@ait/ait-ui/desktop.css';
import './style.css';
const $=id=>document.getElementById(id),by=s=>document.querySelector(s),copy=v=>structuredClone(v),letters=n=>Array.from({length:n},(_,i)=>i);

import {Flag, FileStack, FolderTree, LockKeyhole, Archive, BookMarked, FolderClosed, FileInput, CircleCheck, UnfoldVertical, FoldVertical, FileCog, ListChecks, PanelLeftOpen, CheckCircle2, ArrowUpRight} from 'lucide-react';
import fixtures from './fixtures.json';
import {bytes64} from './codec';
const params=new URL(location.href).searchParams;
let railMode=params.get('rail')==='work'?'work':'tree';

import twoZips from './batch-samples.json';
import {GitPullRequest, ScanLine, ListFilterPlus, FileCheck2, ArrowLeft, Link2, Unlink2, FolderSync, PanelRightOpen, Play, FileDiff, FileDown, ArrowDownToLine, Map as MapIcon, Maximize2} from 'lucide-react';
import prepared from './prepared.json';
async function preparedDemo(jumpInto=false){
 const openDemo=async()=>{
  try{
   const list=await entries([new File([bytes64(jumpInto==='review'?reviewSample.zip:prepared.zip)],'联试序列版本核对.zip')]);
   const data=unpack(list);await Promise.all(data.docs.map(checkHash));
   reset({...data,demo:true});if(jumpInto){open(links(batchNow())[0].id);section='compare';side=innerWidth>=1280;workspace='审阅';tree=innerWidth>=880;redraw()}
  }catch(e){fail(e)}
 };
 if(modified())ask('打开结果示例','继续将关闭当前工程。请先打包需要保留的修改。',openDemo,'打开示例');else await openDemo()
}
let chosenBatch='',showMap=true,task=null;
const batches=()=>project.batches||[],batchBy=id=>batches().find(x=>x.id===id),batchNow=()=>batchBy(chosenBatch)||batches()[0];
const links=b=>project.pairs.filter(p=>p.batch===b.id);
const protectedIds=q=>new Set([...(q.baseIds||[]),...(q.batches||[]).flatMap(b=>b.left)]);
const baseCount=()=>protectedIds(project).size;
const isBase=f=>!!f&&protectedIds(project).has(f.id),locked=f=>!!f?.readonly||isBase(f);
function baseline(f=now()){
 const matches=project.pairs.filter(p=>p.batch&&p.right===f?.id);
 const prior=matches.find(p=>p.batch===chosenBatch)||(matches.length===1?matches[0]:null);
 const ids=protectedIds(project);
 return prior?doc(prior.left):ids.size===1?doc([...ids][0]):undefined
}
function baseSettings(f){dialog('baseline',{ids:[...new Set([...(project.baseIds||[]),...(f&&!isBase(f)?[f.id]:[])])]})}
function compareTo(f){
 const match=project.pairs.find(p=>p.batch&&p.right===f?.id&&p.batch===chosenBatch);
 if(match)return open(match.id);
 const a=baseline(f);if(!usable(a))return dialog('pair',{l:project.docs.find(x=>isBase(x)&&usable(x))?.id,r:f?.id});
 if(!f||a===f)return dialog('pair',{l:a.id});if(f.missing)return dialog('missing',{f});pair(a.id,f.id)
}
const clean=s=>s.normalize('NFC').toLowerCase(), rel=(b,id)=>b.paths[id]||doc(id)?.path||'';
function topDir(paths){const name=paths[0]?.split('/')[0];return name&&paths.every(x=>x.startsWith(name+'/'))?name+'/':''}
function stageBatch(files=[],example=false){
 if(project.docs.some(x=>x.draft!=null))return notify('请先应用原文修改');
 if(task)return;
 if(example)files=Object.entries(twoZips).map(([name,b])=>new File([bytes64(b)],name));
 dialog('batchSetup',{files,example})
}
function showBatch(b=batchNow()){
 if(!b)return stageBatch();
 if(project.docs.some(x=>x.draft!=null))return notify('请先应用原文修改');
 section='compare';overview=resumeView=overlay='';chosenBatch=b.id;active='';route='batch';menu=modal=editing=null;find=anchor=toast='';clearTimeout(timer);if(innerWidth<850)tree=false;redraw()
}
function newBatch(sides,name){
 if(!name.trim())throw Error('请填写对比名称');
 const b={name,id:uid(),baseName:sides[0].name,revName:sides[1].name,left:[],right:[],paths:{},singles:[]};
 const additions=[],paths=new Set(project.docs.map(f=>clean(f.path))),used=new Set();
 for(const [k,s] of sides.entries()){
  const members=s.items.filter(x=>x.selected);
  if(!members.length)throw Error('请为基线和修订各选择至少一份文件。');
  const prefix=s.strip?s.root:'';
  let root=s.name.replace(/\.zip$/i,'').replace(/[/\\:*?"<>|]/g,'_').trim()||(k?'修订版':'基线版');
  if(!goodPath(root))root=k?'修订版':'基线版';
  const orig=root;let n=1;
  while([...paths].some(p=>p.startsWith(clean(root)+'/')))root=orig+' ('+(++n)+')';
  for(const x of members){
   if(x.error||!x.file)throw Error('请核对读取方式 · '+x.path);
   const f=x.file,id=f.id,relative=x.path.slice(prefix.length)||base(x.path);
   if(used.has(id))throw Error('同一文件不能同时加入版本两侧 · '+x.path);
   if(!s.existing){
    const path=root+'/'+relative;
    if(!goodPath(path)||paths.has(clean(path)))throw Error('同版本内路径冲突或无效 · '+path);
    additions.push({...f,path});paths.add(clean(path))
   }
   b.paths[id]=relative;used.add(id);b[k?'right':'left'].push(id)
  }
 }
 if(project.docs.length+additions.length>500)throw Error('工程最多容纳 500 份文件。请分批选择。');
 if([...project.docs,...additions].reduce((n,f)=>n+(f.bytes?.length||0),0)>48*1024*1024)throw Error('工程源数据超过 48 MiB，请减少选择。');
 if(project.loose&&!project.docs.length){project.name=modal.example?'联试序列版本核对':'序列版本核对';project.loose=false;project.demo=!!modal.example}
 project.docs.push(...additions);(project.batches??=[]).push(b);autoLink(b);
 search='';collapsed.clear();for(const f of additions){collapsed.add(folder(f));collapsed.add('tree:'+f.path.split('/')[0]+'/')}
 touch();showBatch(b)
}
function autoLink(b){
 const L=new Map(),R=new Map();
 for(const [ids,table] of [[b.left,L],[b.right,R]])for(const id of ids){const key=clean(rel(b,id));table.set(key,[...(table.get(key)||[]),id])}
 for(const [k,ls] of L)if(ls.length===1&&R.get(k)?.length===1)linkFiles(b,ls[0],R.get(k)[0],'path',false)
}
function unlinkPair(p){
 project.pairs=project.pairs.filter(x=>x!==p);tabs=tabs.filter(id=>id!==p.id);if(active===p.id)active=''
}
function linkFiles(b,l,r,why='manual',draw=true){
 if(task)return;
 const prev=links(b).find(x=>x.left===l);
 if(prev?.right===r)return;
 if(r&&links(b).some(p=>p.right===r))return notify('这份修订已配对，请先解除原对应。');
 if(prev)unlinkPair(prev);
 b.singles=b.singles.filter(id=>id!==l&&id!==r);
 if(r)project.pairs.push({id:uid(),batch:b.id,left:l,right:r,method:why,enabled:true,saved:true,rows:'ordered',columns:'position',index:0});
 touch();if(draw)redraw()
}
function removeBatch(b){
 if(task)return;
 ask('移除这组版本对比','文件和已修改的内容保留在工程中。将移除这组文件对应与对比设置，解除仅由此组提供的基线保护。',()=>{
  links(b).forEach(unlinkPair);project.batches=batches().filter(x=>x!==b);chosenBatch='';touch();if(batchNow())showBatch();else{route='work';active='';redraw()}
 },'移除对比组')
}
function hintsFor(b,lefts,rights){
 const suggestions=new Map(),reverse=new Map();
 const match=(l,r)=>{const a=clean(rel(b,l)),c=clean(rel(b,r));
  if(a===c)return '同路径';
  if(a.replace(/\.[^/.]+$/,'')===c.replace(/\.[^/.]+$/,''))return '同目录跨格式';
  if(base(a)===base(c))return '同名移位';
  if(stem(a)===stem(c))return '同名跨格式';
  return ''
 };
 for(const l of lefts){if(b.singles.includes(l))continue;
  const row=[];
  for(const r of rights){if(b.singles.includes(r))continue;const reason=match(l,r);if(reason){row.push({id:r,reason});reverse.set(r,(reverse.get(r)||0)+1)}}
  if(row.length)suggestions.set(l,row)
 }
 return {suggestions,reverse}
}
const results=new WeakMap();
function receipt(p){
 const a=doc(p.left),b=doc(p.right);
 if(a?.missing||b?.missing||!a||!b)return {problem:'来源待定位'};
 const key=JSON.stringify([a.rev,b.rev,a.si,b.si,a.pending,b.pending,a.changed,b.changed,p.rows,p.columns,p.keyPairs,p.columnPairs]);
 const cached=results.get(p);if(cached?.key===key&&cached.a===a&&cached.b===b)return cached.value;
 let value;
 try{
  const d=diff(a,b,p);
  value={counts:d.counts,problem:d.problem,total:d.items.length,changed:d.changes.length,structural:d.structural}
 }catch(e){value={problem:e.message}}
 results.set(p,{a,b,key,value});return value
}
function tableRows(b){
 const ps=links(b),L=b.left.filter(l=>!ps.some(p=>p.left===l)),R=b.right.filter(r=>!ps.some(p=>p.right===r));
 const {suggestions,reverse}=hintsFor(b,L,R);
 const out=b.left.map(l=>{
  const p=ps.find(q=>q.left===l);
  if(p){const v=p.done?receipt(p):null;const kind=!v?'waiting':v.problem?'issue':v.changed||v.structural?'changed':'same';
   return {l,r:p.right,p,v,kind,reason:({path:'相对路径',manual:'手动配对',accepted:'已确认'})[p.method]}
  }
  const options=suggestions.get(l)||[],single=options.length===1&&reverse.get(options[0].id)===1;
  return {l,kind:single?'suggest':options.length?'conflict':'removed',reason:single?options[0].reason:options.length?'重名歧义':b.singles.includes(l)?'已确认移除':'未匹配',options}
 });
 for(const r of R)out.push({r,kind:reverse.has(r)?'candidate':'added',reason:reverse.has(r)?'等待分配':b.singles.includes(r)?'已确认新增':'未匹配'});
 return out
}
const categories={waiting:'待对比',issue:'需检查',changed:'有差异',same:'一致',suggest:'待确认',conflict:'重名',removed:'仅基线',added:'仅修订',candidate:'候选文件'};
const statusTone={issue:'warn',removed:'minus',added:'plus',changed:'change',suggest:'checkme',conflict:'checkme',candidate:'checkme'};
async function runBatch(b,ps){
 if(!ps.length||task)return;
 const job={id:b.id,at:0,n:ps.length,cancel:false};task=job;redraw();
 try{
  for(const p of ps){
   if(job.cancel||!batchBy(job.id))break;
   if(job.at%4===0)await new Promise(r=>setTimeout(r,12));
   if(job.cancel||!batchBy(job.id))break;
   results.delete(p);receipt(p);p.done=true;job.at++;touch();redraw()
  }
 }finally{task=null;notify((job.cancel?'停止于 ':'已对比 ')+job.at+' / '+job.n+' 对文件')}
}
async function exportBatch(b,rows){
 const quote=x=>{let s=String(x??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const data=[['基线版本','基线路径','修订版本','修订路径','配对依据','状态','行修改','行新增','行移除','结构差异','说明'],...rows.map(({l,r,p,v,kind,reason})=>[b.baseName,l&&rel(b,l),b.revName,r&&rel(b,r),reason,categories[kind],...[1,2,3].map(k=>v&&!v.problem?v.counts?.[k]:''),v?.structural,v?.problem||''])];
 try{await download({name:'版本对比清单.csv',data:encode(data.map(row=>row.map(quote).join(',')).join('\r\n'),'UTF-8',true)})}catch(e){fail(e)}
}


function BatchSetup({m}){
 const ref=useRef(),[sides,setSides]=useState([null,null]),[loading,setLoading]=useState(false),[error,setError]=useState(''),[name,setName]=useState(''),[reading,setReading]=useState(null);
 const rerender=()=>setSides([...sides]);
 function existing(k){
  const next=[...sides];next[k]={name:k?'工程修订':'工程基线',existing:true,strip:true,root:'',query:'',items:project.docs.map(f=>({path:f.path,file:f,selected:false,error:f.missing?'待定位':''}))};
  setReading(null);setSides(next);setError('')
 }
 async function putFiles(files,k=0){
  if(!files.length||loading)return;
  setLoading(true);setError('');setReading(null);
  try{
   const next=[...sides];
   const dual=files.length===2&&files.every(x=>ext(x.name)==='zip');
   if(!dual&&files.some(f=>ext(f.name)==='zip')&&files.length>1)throw Error('每侧请选择一个压缩包，或同时选择两个 ZIP。');
   for(const [i,set] of (dual?[[0,[files[0]]],[1,[files[1]]]]:[[k,files]])){
    const arr=await entries(set),data=arr.filter(x=>supported(x.path)),items=data.map(prepareEntry);
    if(!items.length)throw Error('压缩包中没有可读取的序列。');
    const root=topDir(data.map(x=>x.path));
    next[i]={name:set.length===1?set[0].name:set[0].webkitRelativePath?.split('/')[0]||('文件组 '+(i+1)),items,root,strip:true,query:'',skip:arr.skipped+arr.length-data.length}
   }
   setSides(next)
  }catch(e){setError(e.message)}finally{setLoading(false)}
 }
 useEffect(()=>{ref.current.showModal();if(m.files.length)putFiles(m.files);return()=>ref.current?.close()},[]);
 function renderSource(s,k){
  const selected=s?.items.filter(x=>x.selected)||[],title=k?'修订版本':'基线版本',all=s?.items.filter(x=>clean(x.path).includes(clean(s.query))&&!x.error)||[];
  const choose=(mode)=>$(mode+k).click();
  const root=s?.existing?topDir(selected.map(x=>x.path)):s?.root;
  return <section key={k} className={'sourceSet set'+k} onDragOver={e=>{e.preventDefault();e.stopPropagation()}} onDrop={e=>{e.preventDefault();e.stopPropagation();dragging=0;putFiles([...e.dataTransfer.files],k);redraw()}}>
   <input id={'zipSide'+k} aria-label={title+'文件'} hidden type="file" multiple accept=".zip,.csv,.tsv,.txt,.xlsx" onChange={e=>{putFiles([...e.target.files],k);e.target.value=''}}/>
   <input id={'dirSide'+k} aria-label={title+'目录'} hidden type="file" multiple webkitdirectory="" onChange={e=>{putFiles([...e.target.files],k);e.target.value=''}}/>
   <div className="setName">{k?<FilePenLine/>:<Flag/>}<strong>{title}</strong><small>{k?'可编辑':'只读保护'}</small><i/>{s&&<b>{selected.length} / {s.items.length}</b>}</div>
   {s?<><div className="setFile"><PackageOpen/><strong title={s.name}>{s.name}</strong><i/><B label="更换" on={()=>{const next=[...sides];next[k]=null;setSides(next);setReading(null)}}/></div>
   <div className="setSearch"><input type="checkbox" aria-label={'全选'+title} checked={!!all.length&&all.every(x=>x.selected)} onChange={e=>{for(const x of all)x.selected=e.target.checked;rerender()}}/><input type="search" aria-label={'筛选'+title} placeholder="按文件名或路径筛选" value={s.query} onChange={e=>{s.query=e.target.value;rerender()}}/></div>
   <div className="setList">{s.items.filter(x=>clean(x.path).includes(clean(s.query))).map((x,i)=><div className="setEntry" key={i}>
    <input type="checkbox" aria-label={title+' · '+x.path} checked={x.selected} disabled={!!x.error} onChange={e=>{x.selected=e.target.checked;rerender()}}/>
    <B cls="plain" t={x.path} on={()=>{if(s.existing){x.selected=!x.selected&&!x.error;rerender()}else setReading({x,k})}}><Mark path={x.path}/><span>{s.strip&&root&&x.path.startsWith(root)?x.path.slice(root.length):x.path}</span><i/><small className={x.error||x.file?.pending?'warn':''}>{x.error?'读取失败':x.file.pending?'选工作表':abbrev(x.file)}</small></B>
   </div>)}</div>
   {root?<label className="setRoot"><input type="checkbox" checked={s.strip} onChange={e=>{s.strip=e.target.checked;rerender()}}/>忽略外层目录 <span title={root}>{root}</span></label>:<div className="setRoot">使用完整相对路径</div>}
   {s.skip>0&&<small>已跳过 {s.skip} 项非序列内容</small>}</>:<div className="emptySet"><FileArchive/><strong>拖入 {k?'修订':'基线'} ZIP 或序列文件</strong><B i={FolderOpen} cls="accent" label="选择压缩包或文件" t={'选择'+title} on={()=>choose('zipSide')}/><div><B cls="plain" i={FolderInput} label="选择目录" on={()=>choose('dirSide')}/><B cls="plain" i={Files} label="从工程选择" disabled={!project.docs.length} on={()=>existing(k)}/></div></div>}
  </section>
 }
 const count=sides.map(s=>s?.items.filter(x=>x.selected).length||0),entry=reading?.x,canStart=count.every(Boolean)&&!loading;
 function submit(){
  try{for(const s of sides){if(s.existing)s.root=topDir(s.items.filter(x=>x.selected).map(x=>x.path))}
  const title=name.trim()||sides.map(s=>s.name.replace(/\.zip$/i,'')).join(' → ');newBatch(sides,title)
  }catch(e){setError(e.message)}
 }
 return <dialog ref={ref} className="batchSetup" onCancel={e=>{e.preventDefault();close()}}><form className="ait-fit-window" onSubmit={e=>{e.preventDefault();if(canStart)submit()}}>
 <header><GitCompareArrows/><strong>新建版本对比</strong><i/><B i={X} t="关闭对话框" on={close}/></header>
 <section className="setupBody"><div className="versionTitle"><span>对比名称</span><input aria-label="对比名称" maxLength={120} placeholder={sides.every(Boolean)?sides.map(s=>s.name.replace(/\.zip$/i,'')).join(' → '):'默认使用两个版本的名称'} value={name} onChange={e=>setName(e.target.value)}/></div>
 <div className="dualSets">{renderSource(sides[0],0)}<B cls="exchangeSets" i={ArrowLeftRight} t="交换基线与修订" disabled={loading} on={()=>{setSides([...sides].reverse());setReading(null)}}/>{renderSource(sides[1],1)}</div>
 {entry?<div className="batchPreview"><div><strong>{base(entry.path)}</strong><i/>{ext(entry.path)==='xlsx'?entry.file&&<select aria-label="工作表" value={entry.sheetIndex??''} onChange={e=>{entry.sheetIndex=+e.target.value;readEntry(entry);rerender()}}><option value="" disabled>选择工作表</option>{entry.file.sheets.map((s,i)=><option key={i} value={i}>{s.name}</option>)}</select>:<select value={entry.enc} aria-label="字符编码" onChange={e=>{entry.enc=e.target.value;readEntry(entry);entry.selected=!entry.error;rerender()}}><option value="">自动识别</option>{encs.map(k=><option key={k}>{k}</option>)}</select>}
 {entry.file&&entry.file.read.kind!=='text'&&<select aria-label="表头行" value={entry.headerRow} onChange={e=>{entry.headerRow=+e.target.value;readEntry(entry);rerender()}}><option value="0">无表头</option>{letters(Math.min(8,matrix(entry.file).length)).map(n=><option value={n+1} key={n}>第 {n+1} 行表头</option>)}</select>}<B i={X} t="关闭预览" on={()=>setReading(null)}/></div>
 <pre>{entry.error||matrix(entry.file).slice(0,3).map(r=>r.join('　')).join('\n')}</pre></div>:<div className="setTip"><Info/>只有相对路径唯一且相同的文件会自动配对。点包内文件名可预览编码、工作表和表头。</div>}
 {error&&<p className="error">{error}</p>}</section>
 <footer className="ait-actions"><B label="载入双包示例" i={PackageOpen} disabled={loading} on={()=>putFiles(Object.entries(twoZips).map(([name,b])=>new File([bytes64(b)],name)))}/><i/><small>{loading?'正在读取…':count[0]+' 份基线 · '+count[1]+' 份修订'}</small><B label="取消" on={close}/><button type="submit" className="primary" disabled={!canStart}>查看文件对应</button></footer>
 </form></dialog>
}

function MapFile({m}){
 const {b,t}=m,ref=useRef(),options=t.options||[];
 const available=b.right.filter(id=>id===t.r||!links(b).some(p=>p.right===id)).sort((x,y)=>Number(options.some(o=>o.id===y))-Number(options.some(o=>o.id===x)));
 const [picked,setPicked]=useState(t.r||(options.length===1?options[0].id:'')),[q,setQ]=useState(''),[preview,setPreview]=useState(t.r||options[0]?.id||available[0]);
 const list=available.filter(id=>clean(rel(b,id)).includes(clean(q)));
 useEffect(()=>{ref.current.showModal();return()=>ref.current?.close()},[]);
 function sideBy(id,name){
  const f=doc(id);
  return <section className="pickPreview"><small>{name}</small><strong title={f?.path}>{f?rel(b,id):'没有可用的修订文件'}</strong>{f&&!f.missing?<><small>{abbrev(f)}　·　{dimensions(f)}　·　{header(f)?'表头 '+header(f):'无表头'}</small>
   <div className="preview"><table><tbody>{matrix(f).slice(0,6).map((row,i)=><tr key={i}><th>{i+1}</th>{row.slice(0,16).map((v,j)=><td key={j}>{val(v)}</td>)}</tr>)}</tbody></table></div></>:<p>{f?'来源待定位':'可先解除已有配对'}</p>}</section>
 }
 const left=t.l;
 return <dialog ref={ref} className="mapChooser" onCancel={e=>{e.preventDefault();close()}}><form className="ait-fit-window" onSubmit={e=>{e.preventDefault();if(picked&&list.includes(picked)){linkFiles(b,left,picked,'manual');close()}}}>
 <header><Link2/><strong>核对文件对应</strong><i/><B i={X} t="关闭对话框" on={close}/></header>
 <section className="setupBody"><div className="choices">{sideBy(left,'基线 · 只读')}{sideBy(preview,'修订 · 内容预览')}</div>
 <div className="versionTitle"><strong>选择修订文件</strong><small>{list.length} 份可选</small><input type="search" placeholder="搜索未占用的文件或目录" value={q} onChange={e=>setQ(e.target.value)}/></div>
 <div className="pickerResults">{list.map(id=><label key={id} className={picked===id?'on':''} onClick={()=>{setPreview(id);setPicked(id)}}><input type="radio" name="file" aria-label={rel(b,id)} checked={id===picked} onChange={()=>{setPreview(id);setPicked(id)}}/><Mark f={doc(id)}/><span>{rel(b,id)}</span><i/><small>{id===t.r?'原对应':options.find(x=>x.id===id)?.reason||'手动指定'}</small></label>)}{!list.length&&<p>没有符合条件的可用文件。</p>}</div>
 <div className="setTip"><Info/>{t.kind==='conflict'?'有多个同名候选。请核对内容，再选择其中一份。':'可按内容核对改名或移动过的文件。每份修订文件在本组内只可使用一次。'}</div></section>
 <footer className="ait-actions">{t.p&&<B label="解除配对" i={Unlink2} on={()=>{linkFiles(b,left,'');close()}}/>}<i/><B label="取消" on={close}/><button type="submit" className="primary" disabled={!picked||!list.includes(picked)}>确认对应</button></footer>
 </form></dialog>
}

function BatchView({b}){
 const rows=tableRows(b),[q,setQ]=useState(b.query||''),[filter,setFilter]=useState(b.filter||'all'),[position,setPosition]=useState('own');
 const scrollRef=useRef();
 useLayoutEffect(()=>{scrollRef.current.scrollTop=b.lastScroll||0},[]);
 b.filter=filter;b.query=q;
 const ps=links(b),free=b.right.filter(id=>!ps.some(p=>p.right===id)),pending=rows.filter(t=>t.kind==='suggest'||t.kind==='conflict'),suggested=pending.filter(t=>t.kind==='suggest'),done=ps.filter(p=>p.done),selected=ps.filter(p=>p.enabled);
 const total=k=>rows.filter(r=>r.kind===k).length,ready=selected.length>0&&!task;
 const list=rows.filter(t=>(filter==='all'||filter==='review'&&['conflict','suggest','issue'].includes(t.kind)||filter==='paired'&&t.p||filter===t.kind)&&(!q||[t.l,t.r].some(x=>x&&clean(rel(b,x)).includes(clean(q)))));
 const filtered=list.filter(x=>x.p).map(t=>t.p),parts=[['all','全部',rows.length],['paired','已配对',ps.length],['changed','有差异',total('changed')],['same','一致',total('same')],['review','需核对',pending.length+total('issue')],['removed','仅基线',total('removed')],['added','仅修订',total('added')]];
 function runSelected(){
  if(position!=='own')for(const p of selected){p.rows=position;p.index=0;p.page=0;p.sel=null}
  runBatch(b,selected)
 }
 function file(id){return <B cls="tableFile plain" t={doc(id).path} on={()=>open(id)}><Mark f={doc(id)}/><span>{rel(b,id)}</span></B>}
 function row(t){
  const {l,r,kind,v,p,reason,options=[]}=t,choose=()=>dialog('mapFile',{b,t}),proposal=kind==='suggest'?options[0].id:null;
  return <tr key={l||r} className={(p?.enabled?'included ':'')+kind}>
   <td>{p&&<input type="checkbox" aria-label={'对比 '+rel(b,l)} disabled={!!task} checked={p.enabled} onChange={e=>{p.enabled=e.target.checked;touch();redraw()}}/>}</td>
   <td>{l?file(l):<small>—</small>}</td>
   <td>{l?<B cls={'plain pairReason '+(proposal||kind==='conflict'?'checkme':'')} t={'编辑对应 '+rel(b,l)} on={choose} disabled={!!task}>{reason}</B>:<small>{reason}</small>}</td>
   <td>{l?<div className="mapTarget">{r?file(r):<B cls={'plain pickFile '+(proposal?'offer':'emptyChoice')} t={'核对候选 '+rel(b,l)} on={choose} disabled={!!task}><span>{proposal?rel(b,proposal):options.length?options.length+' 个候选，选择文件':'选择对应文件'}</span></B>}
    <label className="chooseTarget" title="手动指定修订文件"><ChevronDown/><select aria-label={'对应 '+rel(b,l)} disabled={!!task} value={r||''} onChange={e=>linkFiles(b,l,e.target.value)}>
     <option value="">{r?'解除配对':'选择对应文件'}</option>
     {r&&<option value={r}>{rel(b,r)}</option>}
     {options.length>0&&<optgroup label="同名候选">{options.map(o=><option key={o.id} value={o.id}>{rel(b,o.id)}</option>)}</optgroup>}
     <optgroup label="未占用的修订文件">{free.filter(x=>!options.some(o=>o.id===x)).map(x=><option key={x} value={x}>{rel(b,x)}</option>)}</optgroup>
     </select></label></div>:file(r)}</td>
   <td><span className={'verdict '+(statusTone[kind]||'')} title={v?.problem||categories[kind]}>{categories[kind]}</span></td>
   <td>{v&&!v.problem?<div className="counts" title={'修改 '+v.counts[1]+' · 新增 '+v.counts[2]+' · 移除 '+v.counts[3]+' · 列结构 '+v.structural}>{[1,2,3].map(i=><b key={i} className={v.counts[i]?['','change','plus','minus'][i]:'noCount'}>{v.counts[i]?['','±','+','−'][i]+v.counts[i]:'0'}</b>)}{v.structural>0&&<small>列 {v.structural}</small>}</div>:<small className="resultHint" title={v?.problem}>{v?.problem||(!p&&kind==='conflict'?'需手动指定':proposal?'跨路径或格式':'—')}</small>}</td>
   <td>{p?<B cls="plain inspectPair" label={v?.problem?'检查':p.done?'查看':'对比'} disabled={!!task} t={'打开对比 '+rel(b,l)} on={()=>{if(!p.done){p.done=true;touch()}open(p.id)}}/>:proposal?<B cls="plain inspectPair" label="确认" disabled={!!task} t={'确认 '+rel(b,l)} on={()=>linkFiles(b,l,proposal,'accepted')}/>:kind==='candidate'?<small>未占用</small>:options.length>0||b.singles.includes(l||r)?<B cls="plain" disabled={!!task} label={options.length?'仅基线':'还原'} on={()=>{const id=l||r;b.singles=b.singles.includes(id)?b.singles.filter(x=>x!==id):[...b.singles,id];touch();redraw()}}/>:<B cls="plain" i={FileText} t={'查看文件 '+rel(b,l||r)} on={()=>open(l||r)}/>}</td>
  </tr>
 }
 return <div className="batchPane">
 <div className="batchToolbar"><GitCompareArrows/><select aria-label="版本对比组" value={b.id} onChange={e=>showBatch(batchBy(e.target.value))}>{batches().map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select>
 <B label="新建对比" i={Plus} on={()=>stageBatch()} disabled={!!task}/><i/>
 <B i={FileDown} label="导出清单" t="导出全部对应和对比结果 CSV" on={()=>exportBatch(b,rows)}/><B i={Ellipsis} t="版本管理" disabled={!!task} on={e=>showList([['基线管理…','baseline',Flag],['保存工程…','project',Save],['移除这组版本对比',()=>removeBatch(b),Trash2]],e)}/></div>
 <div className="versionBand">{[b.left,b.right].map((list,i)=><React.Fragment key={i}>{i===1&&<ArrowRight/>}<div>{i?<FilePenLine/>:<Flag/>}<div><small>{i?'修订版本':'基线版本 · 只读'}</small><strong title={i?b.revName:b.baseName}>{i?b.revName:b.baseName}</strong></div><i/><span>{list.length} 份</span></div></React.Fragment>)}</div>
 <div className="batchStats"><strong>文件对应</strong><span>已配对 <b>{ps.length}</b> 组</span><span>已对比 <b>{done.length}</b> 组</span><i/>
 {suggested.length>0&&<B cls="plain" i={CheckCheck} disabled={!!task} label={'确认 '+suggested.length+' 组建议'} on={()=>{suggested.forEach(t=>linkFiles(b,t.l,t.options[0].id,'accepted',false));redraw()}}/>}
 <select value={position} disabled={!!task} aria-label="批量行对齐" onChange={e=>setPosition(e.target.value)}><option value="own">各自的对齐设置</option><option value="ordered">统一按内容顺序</option><option value="position">统一按行位置</option></select>
 {task?<B label={'停止 '+task.at+'/'+task.n} on={()=>{task.cancel=true}}/>:<B cls="primary" i={Play} label={'批量对比（'+selected.length+'）'} disabled={!ready} on={runSelected}/>}</div>
 <div className="batchPaper">
 <div className="batchFilters">{parts.map(([k,title,n])=><B key={k} sel={filter===k} aria-pressed={filter===k} on={()=>setFilter(k)}>{title}<b>{n}</b></B>)}<i/><input type="search" placeholder="筛选路径" aria-label="筛选对应路径" value={q} onChange={e=>setQ(e.target.value)}/></div>
 <div className="batchScroll" ref={scrollRef} onScroll={e=>{b.lastScroll=e.currentTarget.scrollTop}}><table className="correspond"><colgroup>{[36,'24%',100,'25%',88,148,68].map((v,i)=><col key={i} style={{width:v}}/>)}</colgroup><thead><tr><th><input type="checkbox" aria-label="全选筛选范围内的配对" disabled={!!task||!filtered.length} ref={x=>{if(x)x.indeterminate=filtered.some(p=>p.enabled)&&!filtered.every(p=>p.enabled)}} checked={!!filtered.length&&filtered.every(p=>p.enabled)} onChange={e=>{filtered.forEach(p=>p.enabled=e.target.checked);touch();redraw()}}/></th><th>基线文件</th><th>配对依据</th><th>修订文件</th><th>状态</th><th>修改 / 新增 / 移除</th><th>操作</th></tr></thead>
 <tbody>{list.map(row)}</tbody></table>{!list.length&&<div className="zero">当前筛选下没有文件<B label="查看全部" on={()=>{setFilter('all');setQ('')}}/></div>}</div>
 <div className="batchNote"><Info/><span>{pending.length?'有 '+pending.length+' 份基线需要确认。点击修订文件栏查看候选内容，或用下拉箭头直接指定。':'修订文件只可分配一次。可在修订文件列重新指定或解除配对。'}</span><i/><small>运行全部已勾选项，含筛选外的文件</small></div></div></div>
}
function BatchNav({p}){
 const b=batchBy(p.batch);if(!b)return null;
 const ps=b.left.map(l=>links(b).find(x=>x.left===l)).filter(Boolean),n=ps.indexOf(p);
 return <div className="batchNav"><B i={ArrowLeft} label="文件对应" on={()=>showBatch(b)}/><span title={b.name}>{b.name}</span><i/><B i={ChevronLeft} t="上一对文件" disabled={n<=0} on={()=>open(ps[n-1].id)}/><small>{n+1} / {ps.length}</small><B i={ChevronRight} t="下一对文件" disabled={n>=ps.length-1} on={()=>open(ps[n+1].id)}/></div>
}


function DiffMap({p,d,it}){
 const ref=useRef(),lane=useRef(),hover=useRef(),marker=useRef(),paint=useRef(),holding=useRef(false);
 const n=d.items.length;
 useLayoutEffect(()=>{
  const node=ref.current,box=lane.current,grid=by('#compare .ait-ui-grid-region');
  if(!node||!n)return;
  function paintMap(){
   const w=node.clientWidth,h=node.clientHeight;
   if(w<2||h<2)return;
   const z=Math.max(devicePixelRatio,1.5);node.width=Math.ceil(w*z);node.height=Math.ceil(h*z);
   const ctx=node.getContext('2d'),style=getComputedStyle(node);
   ctx.scale(z,z);
   const ink=style.getPropertyValue('--minor'),red=style.getPropertyValue('--red'),green=style.getPropertyValue('--green'),mid=w/2;
   const step=h/n,unit=Math.max(.8,Math.min(3.1,step*.68)),colWidth=mid-10;
   ctx.fillStyle=ink;ctx.globalAlpha=.18;ctx.fillRect(mid-.5,0,1,h);
   for(const pass of [0,1]){
    for(const t of d.items){
     if(+!!t.type!==pass)continue;
     const y=(t.idx+.5)*step;
     for(const side of [0,1]){
      const row=side?t.right:t.left;if(!row)continue;
      const left=mid*side+5,color=side?green:red;
      if(pass){
       ctx.fillStyle=color;ctx.globalAlpha=.24;const hh=Math.max(2.2,Math.min(step,13));
       ctx.fillRect(left-4,y-hh/2,mid-2,hh);
       ctx.globalAlpha=1;ctx.fillRect(side?w-4:0,y-Math.max(1.5,hh/2),4,Math.max(3,hh))
      }
      ctx.globalAlpha=pass?.98:.49;ctx.fillStyle=pass?color:ink;
      let offset=0;
      const parts=row.slice(0,6),maxW=colWidth/Math.max(1,parts.length);
      for(let j=0;j<parts.length;j++){
       const chars=val(parts[j]).length,width=chars?Math.max(1,Math.min(maxW-1,chars*1.18+1)):0;
       if(width>0)ctx.fillRect(left+offset,Math.max(0,y-unit/2),width,unit);
       offset+=maxW
      }
     }
    }
   }
  }
  function viewport(){
   const el=marker.current;if(!el)return;
   const current=it?.idx??0;let first=current,last=first;
   if(grid&&variant!=='C'){
    const box=grid.getBoundingClientRect(),lines=Array.from(grid.querySelectorAll('tr[data-maprow]')).filter(el=>{const r=el.getBoundingClientRect();return r.bottom>box.top+30&&r.top<box.bottom});
    if(lines.length){first=+lines[0].dataset.maprow;last=+lines.at(-1).dataset.maprow}
   }
   el.style.top=(first/n*100)+'%';el.style.height=((last-first+1)/n*100)+'%';
  }
  const ro=new ResizeObserver(()=>{paintMap();viewport()});ro.observe(node);if(grid)ro.observe(grid);
  let raf;const tick=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(viewport)};
  paintMap();tick();grid?.addEventListener('scroll',tick,{passive:true});
  return()=>{cancelAnimationFrame(raf);ro.disconnect();grid?.removeEventListener('scroll',tick)}
 },[d,it,p.page,variant,theme,system,p.only,optionsFor(p).filter,optionsFor(p).expanded.size,find,density,wrap]);
 function point(e,go=false){
  const r=lane.current.getBoundingClientRect(),i=Math.min(n-1,Math.max(0,Math.floor((e.clientY-r.top)*n/r.height))),t=d.items[i];
  if(!t)return;
  const info=hover.current;info.hidden=false;info.style.top=Math.max(0,Math.min(r.height-48,e.clientY-r.top-18))+'px';
  info.textContent=names[t.type]+'　左 '+(t.x<0?'—':t.x+1)+'　右 '+(t.y<0?'—':t.y+1)+'\n'+(t.right||t.left||[]).slice(0,5).join(' · ').slice(0,60);
  if(go){cancelAnimationFrame(paint.current);paint.current=requestAnimationFrame(()=>{if(current()===p)jumpTo(p,d,t)})}
 }
 return <aside className="minimap" aria-label="全文件差异缩略图"><div className="mapHead"><b className="minus">− 左</b><b className="plus">右 +</b></div>
 <div className="mapLane" ref={lane} tabIndex={0} role="slider" aria-label="定位对齐行" aria-orientation="vertical" aria-valuemin={1} aria-valuemax={n} aria-valuenow={(it?.idx??0)+1}
 onKeyDown={e=>{const j=it?.idx??0,k={ArrowUp:j-1,ArrowDown:j+1,Home:0,End:n-1,PageDown:j+20,PageUp:j-20}[e.key];if(k!=null){e.stopPropagation();e.preventDefault();jumpTo(p,d,d.items[Math.max(0,Math.min(n-1,k))])}}}
 onPointerDown={e=>{e.preventDefault();holding.current=true;e.currentTarget.setPointerCapture(e.pointerId);point(e,true)}} onPointerMove={e=>point(e,holding.current)} onPointerUp={e=>{point(e,true);holding.current=false;e.currentTarget.releasePointerCapture(e.pointerId);hover.current.hidden=true}} onPointerCancel={()=>{holding.current=false;hover.current.hidden=true}} onPointerLeave={()=>{if(!holding.current)hover.current.hidden=true}}>
 <canvas ref={ref}/><div className="mapWindow" ref={marker}/>{it&&<div className="mapCursor" style={{top:(it.idx+.5)*100/n+'%'}}/>}<div className="mapHint" hidden ref={hover}/></div>
 <small className="mapFoot" title="选中对齐行 / 全部对齐行">{it?it.idx+1:'–'} / {n}</small></aside>
}

import {createPortal} from 'react-dom';
import {buildCatalog,query as suggestTerms,inspect as checkTerm} from './completion.cjs';

import {columns as ruleColumns,validatePlan,compile,lookup,extract,formatRule,testValue,describe,scan as auditTable,audit,blank as isBlank,at as valAt} from './rulebook.cjs';
import ruleDemo from './rule-demo.json';
import {BookOpenCheck, ShieldCheck, ClipboardCheck, BookOpenText, ListPlus, SquarePen, AlertTriangle, CornerRightDown, FileSearch, TableProperties, SquareCheck, CircleAlert, CircleHelp, Settings, FileWarning} from 'lucide-react';
import './rules.css';
let commandCache=new WeakMap();
function ruleSample(view='grid'){
 const go=()=>{try{
  const docs=ruleDemo.files.map(([id,path,encoding,rows])=>{
   if(ext(path)==='xlsx')return loadDoc(path,makeBook([{name:encoding,rows}]),{sheet:encoding,headerRows:[1]},id);
   const read={kind:'delimited',delimiter:ext(path)==='tsv'?'\t':',',quote:'"',encoding,headerRows:[1],newline:'CRLF',bom:encoding.startsWith('UTF')};
   return loadDoc(path,encode(joinCSV(rows,read),encoding,read.bom),read,id)
  });
  const primary=copy(ruleDemo.plan);
  reset({name:'多分系统协同编写',demo:true,docs,pairs:[],baseIds:['image','archive','report','attrs'],plans:[primary,{...copy(primary),target:'packed',scope:0,command:2,slots:[1],layout:'packed',note:3,range:4}]});
  const f=doc('seq');f.r=2;f.c=3;railTab='command';side=innerWidth>=1090;
  if(view==='config')configureRule(f);
  if(view==='audit')openChecks(f);
  if(view==='fill')openCommand(f,16,'IMG.SAMPLE');
  redraw()
 }catch(e){fail(e)}};
 if(modified())ask('打开分系统示例','继续会关闭当前工程。请先打包需要保留的修改。',go,'打开示例');else go()
}
function planFor(f){return f&&!f.missing?(project.plans||[]).find(p=>p.target===f.id&&p.sheet===sheet(f).name):undefined}
const sheetBy=(f,s)=>f?.sheets?.find(t=>t.name===s);
function resolveFile(id,s){
 const f=doc(id),ws=sheetBy(f,s);
 if(!f||!ws||f.missing)return {block:(f?.path||'来源')+' · 文件或工作表未连接'};
 if(!usable(f)||f.draft!=null||ws.warning)return {block:f.path+' · 请先核对文件来源、工作表或原文'};
 return {rows:ws.rows,name:f.path,id:f.id,sheet:s,width:cols(ws.rows)}
}
const referenced=p=>[p.target,...p.catalogs.flatMap(c=>[c.source,...(c.mode==='join'?[c.join]:[])])];
function resultsFor(plan){
 if(!plan)return null;
 const docs=referenced(plan).map(doc);
 const sig=JSON.stringify([plan,...docs.map(f=>[f?.rev,f?.path,f?.si,f?.pending,f?.changed,f?.missing,f?.draft!=null])]);
 const cache=commandCache.get(plan);if(cache?.sig===sig&&docs.every((d,i)=>cache.docs[i]===d))return cache.value;
 const db=compile(plan,resolveFile),target=resolveFile(plan.target,plan.sheet);
 if(target.block)db.errors.push(target.block);
 const value={db,...auditTable(db,target.rows||[])};
 commandCache.set(plan,{docs,sig,value});return value
}
const resultOf=f=>resultsFor(planFor(f));
function canWork(f){if(!f||f.missing)return false;if(f.draft!=null){notify('请先应用或还原原文修改');return false}return true}
function configureRule(f){if(canWork(f))dialog('rule',{f})}
function openCommand(f,i=f.r,code='',preset){
 if(!canWork(f))return;
 if(locked(f))return notify('当前文件只读，可核对或创建工作副本');
 const plan=planFor(f);if(!plan)return configureRule(f);
 if(i<plan.start-1)i=plan.start-1;
 if(resultOf(f).db.errors.length)return configureRule(f);
 dialog('insertCommand',{f,i,code,preset})
}
function openChecks(f,all=false){
 if(!canWork(f))return;
 if(all&&project.plans?.length||planFor(f))dialog('checks',{f,all});else configureRule(f)
}
function jumpRule(f,s,i,j,command=false){
 const ws=sheetBy(f,s);if(!ws||f.missing)return fail(Error('请重新定位来源工作表'));
 if(f.si!==f.sheets.indexOf(ws)){f.si=f.sheets.indexOf(ws);f.rev=(f.rev||0)+1}
 close();open(f.id);f.raw=false;choose(f,i,j,true);
 if(!command&&side)railTab='row';if(command){railTab='command';side=innerWidth>=1090;redraw()}
}
function origin(a){jumpRule(doc(a.file),a.sheet,a.row,a.col)}
function findDefs(db,term,scope){
 const str=clean(term||'').trim();
 return db.entries.filter(x=>(!scope||scope===x.scope)&&(!str||clean([x.scope,x.code,x.title,x.desc,...x.params.map(t=>t.name)].join(' ')).includes(str))).sort((a,b)=>Number(clean(b.code).startsWith(str))-Number(clean(a.code).startsWith(str)))
}
const addrName=a=>col(a.col)+(a.row+1);
const planKey=p=>JSON.stringify([p.target,p.sheet]);
const blankGroup=()=>({...Object.fromEntries(ruleColumns.map(k=>[k,-1])),literal:'',must:false,integer:false});
const emptySource=()=>({source:'',sheet:'',scope:'',first:1,mode:'long',code:-1,title:-1,desc:-1,join:'',joinSheet:'',joinKey:-1,joinFirst:1,separator:'|',yes:'',no:'',groups:[blankGroup()]});
const newPlan=f=>({target:f.id,sheet:sheet(f).name,start:header(f)+1,command:-1,scope:-1,slots:[],layout:'slots',note:-1,range:-1,sep:';',eq:'=',catalogs:[emptySource()]});
function changeRuleShape(f,row=-1){
 for(const p of project.plans||[])if(referenced(p).includes(f.id)){
  if(row>=0&&!(p.target===f.id&&row<p.start-1)&&!p.catalogs.some(c=>c.source===f.id&&row<c.first-1||c.mode==='join'&&c.join===f.id&&row<c.joinFirst-1))continue;
  p.paused=true;touch()
 }
}
const ruleLabel={error:'需修正',review:'待核对',pass:'通过'};
function getRowState(result,i){
 const record=result?.records.find(r=>r.i===i);
 return record||{issues:[],level:null,i}
}
function CommandAside({f,res}){
 const {db}=res,p=db.plan,row=matrix(f)[f.r]||[],a=getRowState(res,f.r),e=a.cmd,before=f.r<p.start-1,at=before?p.start-1:f.r;
 return <div className="commandSide">
 <div className="sideHeading"><strong>第 {f.r+1} 行</strong>{a.level&&<span className={'ruleTag '+a.level}>{ruleLabel[a.level]}</span>}<i/><B cls="plain" i={Settings2} t="编辑指令映射" on={()=>configureRule(f)}/></div>
 <div className="sideCmdBody">{db.errors.length?<div className="ruleMsg review"><AlertTriangle/>{db.errors[0]}<B label="核对映射" on={()=>configureRule(f)}/></div>:e?<><div className="cmdIdentity"><small>{e.scope}　·　{e.title||'指令'}</small><strong>{e.code}</strong><p>{e.desc||'来源未提供说明'}</p>
 <B cls="refLink" i={BookOpen} t={'打开来源 '+e.source} on={()=>origin(e.addr)}>{base(e.source)} · {addrName(e.addr)}</B></div>
 <div className="sideHeading"><strong>参数</strong><small>{e.params.length} 项</small></div>
 {e.params.map((x,k)=>{
 const v=a.values[k],issue=testValue(x,v),j=p.layout==='packed'?p.slots[0]:p.slots[k];
 return <div className={'paramFact '+(issue?.level||'')} key={k}><div><strong>{x.name}</strong>{x.required&&<small>必填</small>}<i/><B cls="plain" on={()=>choose(f,f.r,j??p.command,true)} t={'定位 '+x.name}>{j==null?'未映射':col(j)+(f.r+1)}</B></div>
 <div className="factValue"><b>{isBlank(v)?'未填写':v}</b>{x.unit&&<span>{x.unit}</span>}<i/>{issue&&<span className={'ruleTag '+issue.level}>{issue.why}</span>}</div>
 <div className="factLimit"><span>范围</span>{formatRule(x)}</div>
 <small>{x.help||'无参数说明'}{!isBlank(x.def)?' · 默认 '+x.def:''}</small>
 <B cls="refLink" on={()=>origin(x.addr)}>{base(doc(x.addr.file).path)} · {addrName(x.addr)}</B></div>})}
 {a.issues.filter(x=>!x.name||!e.params.some(z=>z.name===x.name)).map((x,i)=><div key={i} className={'ruleMsg '+x.level}>{x.why}　{x.want}</div>)}
 </>:<div className="ruleEmpty"><BookOpenText/><strong>{before?'表头区域':a.issues[0]?.why||'选择要填写的指令'}</strong><p>{a.issues[0]?.want||'按分系统和指令表查找，选中后预览参数与说明。'}</p></div>}
 </div>
 <div className="sideCmdFoot"><B cls="primary" i={SquarePen} label={e?'编辑指令与参数':'选择指令'} disabled={locked(f)||!!db.errors.length} on={()=>openCommand(f,at,'',e?.id)}/><B i={ClipboardCheck} label="检查序列" on={()=>openChecks(f)}/></div></div>
}
function RuleBar({f,res}){
 const {states:s,db}=res;
 function go(level){const hits=res.records.filter(r=>r.level===level),r=hits.find(r=>r.i>f.r)||hits[0];if(r)jumpRule(f,sheet(f).name,r.i,r.issues[0]?.j??db.plan.command,true)}
 return <div className="ruleBar"><B cls="plain bookBtn" i={BookOpenCheck} on={()=>configureRule(f)} t="指令表映射">指令表 {db.plan.catalogs.length}</B>
 {db.errors.length?<B cls="plain review" label="映射待核对" on={()=>configureRule(f)}/>:<>{['pass','error','review'].map(k=><B key={k} cls={'plain ruleMetric '+k} on={()=>go(k)} disabled={!s[k]} t={'下一行 · '+ruleLabel[k]}><em/>{ruleLabel[k]} <b>{s[k]}</b></B>)}</>}
 <i/><B label="选择指令" i={BookOpenText} disabled={locked(f)||!!db.errors.length} on={()=>openCommand(f)}/><B cls="primary" i={ClipboardCheck} label="检查序列" on={()=>openChecks(f)}/></div>
}


function RuleWindow({title,icon:I,children,onSubmit,ok,disabled,footer,cls=''}){
 const ref=useRef();useEffect(()=>{ref.current.showModal();return()=>ref.current?.close()},[]);
 return <dialog ref={ref} className={'ruleWindow '+cls} onCancel={e=>{e.preventDefault();close()}}><form className="ait-fit-window" onSubmit={e=>{e.preventDefault();if(!disabled)try{onSubmit()}catch(ex){fail(ex)}}}>
 <header><I/><strong>{title}</strong><i/><B i={X} t="关闭对话框" on={close}/></header>{children}
 {err&&<p className="error">{err}</p>}<footer className="ait-actions">{footer}<i/>{ok!=='完成'&&<B label="取消" on={close}/>}<button className="primary" type="submit" disabled={disabled}>{ok}</button></footer></form></dialog>
}
const groupKeys={name:'参数名',def:'默认值',unit:'单位',help:'参数说明',min:'下限',max:'上限',choices:'枚举列表',expr:'范围原文',required:'必填标记'};
function ColumnChoice({label,table,first=1,v,set,n=0,optional='不绑定'}){
 const rows=table?.rows||[],before=rows[first-2]||[],example=rows[first-1]||[];
 const size=Math.max(n,cols(rows));
 return <Field label={label}><select aria-label={label} value={v} onChange={e=>set(+e.target.value)}><option value={-1}>{optional}</option>{letters(size).map(j=><option key={j} value={j}>{col(j)}{before[j]?' · '+val(before[j]).slice(0,25):example[j]?' · 例 '+val(example[j]).slice(0,25):''}</option>)}</select></Field>
}
function SourceInput({label,source,ws,first,set}){
 const f=doc(source);
 return <div className="mapInputs primaryInputs"><Field label={label}><select aria-label={label} value={source} onChange={e=>{const x=doc(e.target.value);set(e.target.value,x?sheet(x).name:'',x?header(x)+1:1,true)}}><option value="">选择已加入工程的文件</option>{project.docs.filter(x=>!x.missing).map(x=><option value={x.id} key={x.id}>{x.path}</option>)}</select></Field>
 <Field label="工作表"><select aria-label={label+'工作表'} value={ws} onChange={e=>set(source,e.target.value,1,true)}>{f?.sheets?.map(x=><option key={x.name}>{x.name}</option>)}</select></Field>
 <Field label="数据起始行"><input type="number" min="1" max="10000" aria-label={label+'起始行'} value={first||''} onChange={e=>set(source,ws,+e.target.value,false)}/></Field></div>
}
function MappingPreview({table,first}){
 if(!table)return null;
 const a=table.rows,n=cols(a),start=Math.max(0,first-2);
 return <div className="preview mappingPreview"><table><thead><tr><th>#</th>{letters(n).map(j=><th key={j}>{col(j)}</th>)}</tr></thead><tbody>
 {a.slice(start,start+4).map((r,i)=><tr key={i} className={start+i<first-1?'heading':''}><th>{start+i+1}</th>{letters(n).map(j=><td key={j} title={val(r[j])}>{val(r[j])}</td>)}</tr>)}</tbody></table></div>
}
function RuleSetup({f}){
 const prev=planFor(f);
 const [p,set]=useState(()=>({...copy(prev||newPlan(f)),paused:false})),[tab,select]=useState(prev?0:-1),[group,chooseGroup]=useState(0);
 const c=p.catalogs[tab],g=c?.groups[group],ref=useRef(),push=o=>{err='';set({...p,...o})},edit=o=>push({catalogs:p.catalogs.map((x,i)=>i===tab?{...x,...o}:x)}),eg=o=>edit({groups:c.groups.map((x,i)=>group===i?{...x,...o}:x)});
 function navigate(i){select(i);chooseGroup(0);if(ref.current)ref.current.scrollTop=0}
 const target=sheet(f),src=sheetBy(doc(c?.source),c?.sheet),separate=c?.mode==='join',params=separate?sheetBy(doc(c.join),c.joinSheet):src;
 const first=separate?c.joinFirst:c?.first;
 const dest=(label,k)=><ColumnChoice label={label} table={target} n={Math.min(256,Math.max(8,cols(target.rows)+2))} first={p.start} v={p[k]} set={x=>push({[k]:x})}/>;
 const source=(label,k)=><ColumnChoice label={label} table={src} first={c.first} v={c[k]} set={x=>edit({[k]:x})}/>;
 const db=useMemo(()=>compile(p,resolveFile),[p]),bad=f.read.kind==='text'&&[p.note,p.range,p.command,p.scope,...p.slots].some(x=>x>0)?'纯文本只有一列，请先改用分隔文本。':db.errors[0];
 const others=(project.plans||[]).filter(x=>x!==prev);
 function apply(){
  if(bad)throw Error(bad);
  project.plans=[...others,p];touch();close();railTab='command';if(innerWidth>=1090)side=true;notify('已应用映射 · '+db.entries.length+' 条来源定义，原文件未改动')
 }
 return <RuleWindow cls="mapRules" title="指令表映射" icon={TableProperties} onSubmit={apply} ok="应用映射" disabled={!!bad} footer={<>{prev&&<B label="移除映射" i={Trash2} on={()=>ask('移除本表映射','仅移除规则，所有文件和已写入的值保留。',()=>{project.plans=others;railTab='row';touch();close()},'移除')}/>}<small className={bad?'checkme':''}>{bad||('已解析 '+db.entries.length+' 条指令 · '+db.entries.reduce((s,x)=>s+x.params.length,0)+' 项参数')}</small></>}>
 <div className="ruleSplit">
 <aside className="ruleNav">
 <h4>写入位置</h4><B sel={tab===-1} i={FilePenLine} on={()=>navigate(-1)}><span>序列列映射<small>{label(f)} · {p.sheet}</small></span></B>
 <h4>指令来源 · {p.catalogs.length}</h4>{p.catalogs.map((x,i)=><B key={i} i={BookMarked} sel={tab===i} on={()=>navigate(i)}><span>{x.scope||'未命名分系统'}<small>{doc(x.source)?.path||'未选来源'}</small></span></B>)}
 <B cls="plain addSource" i={Plus} label="添加指令表" on={()=>{push({catalogs:[...p.catalogs,emptySource()]});navigate(p.catalogs.length)}}/>
 {others.length>0&&<><h4>复用其他序列的来源</h4>{others.map(o=><B key={planKey(o)} i={Copy} cls="plain" on={()=>{push({catalogs:copy(o.catalogs)});navigate(0)}}><span>{doc(o.target)?.path}<small>复制 {o.catalogs.length} 张表的设置</small></span></B>)}</>}
 </aside>
 <div className="ruleMain" ref={ref}>
 {prev?.paused&&<div className="ruleMsg review">列结构变更后已暂停补全，请核对映射后再应用。</div>}
 {tab===-1?<><div className="sectionHd"><strong>当前序列 · {f.path}</strong><i/><small>列字母来自文件实际位置</small></div>
 <MappingPreview table={target} first={p.start}/>
 <div className="mapInputs"><Field label="数据起始行"><input type="number" min="1" max="10000" value={p.start||''} onChange={e=>push({start:+e.target.value})}/></Field>{dest('指令标识列','command')}{dest('分系统列','scope')}{dest('说明写入列','note')}{dest('范围写入列','range')}</div>
 <div className="sectionHd"><strong>参数如何写入</strong><i/><select aria-label="参数存放方式" value={p.layout} onChange={e=>push({layout:e.target.value,slots:e.target.value==='packed'?[p.slots[0]??-1]:p.slots})}><option value="slots">按顺序写入多列</option><option value="packed">名称和值写入同一列</option></select></div>
 <div className="mapInputs">{p.slots.map((j,k)=><div className="slotField" key={k}><ColumnChoice label={p.layout==='packed'?'参数列':'参数 '+(k+1)+' 写入列'} n={Math.min(256,Math.max(8,cols(target.rows)+2))} table={target} first={p.start} v={j} set={x=>push({slots:p.slots.map((s,i)=>i===k?x:s)})}/>{p.layout==='slots'&&<B t={'删除位置 '+(k+1)} i={X} on={()=>push({slots:p.slots.filter((_,i)=>i!==k)})}/>}</div>)}
 {p.layout==='slots'?<B i={Plus} label="添加参数列" on={()=>push({slots:[...p.slots,-1]})}/>:<><Field label="键值分隔符"><input value={p.eq} onChange={e=>push({eq:e.target.value})}/></Field><Field label="参数间分隔符"><input value={p.sep} onChange={e=>push({sep:e.target.value})}/></Field></>}</div>
 <p className="ruleHint">按来源表中的顺序绑定参数。说明和范围可只在界面展示。没有分系统列时，相同指令标识的多个来源会标为待核对。</p></>:<>
 <div className="sectionHd"><strong>来源与结构</strong><i/><B i={Trash2} label="移除此表" on={()=>{push({catalogs:p.catalogs.filter((_,i)=>i!==tab)});navigate(-1)}}/></div>
 <div className="mapInputs primaryInputs"><Field label="分系统标识"><input aria-label="分系统标识" value={c.scope} placeholder="与序列中的值一致" onChange={e=>edit({scope:e.target.value})}/></Field>
 <Field label="表格结构"><select aria-label="表格结构" value={c.mode} onChange={e=>{edit({mode:e.target.value,zero:[],groups:[blankGroup()]});chooseGroup(0)}}><option value="long">多行 · 一行一个参数</option><option value="wide">宽表 · 一行一条指令</option><option value="join">指令与参数分表</option></select></Field>
 <Field label="枚举分隔符"><input aria-label="枚举分隔符" value={c.separator} maxLength={8} onChange={e=>edit({separator:e.target.value})}/></Field></div>
 <SourceInput label="指令来源文件" source={c.source} ws={c.sheet} first={c.first} set={(source,sheet,first,reset)=>{edit({source,sheet,first,...(reset?{zero:[],code:-1,title:-1,desc:-1,...(!separate?{groups:[blankGroup()]}:{})}:{})});if(reset)chooseGroup(0)}}/>
 {!src?<p className="ruleHint">先通过工作台把各分系统的指令表加入工程。可以使用 CSV、TSV、XLSX 或分隔文本。此处不按标题自动指定字段。</p>:<>
 <MappingPreview table={src} first={c.first}/>
 <div className="mapInputs">{source('指令标识','code')}{source('指令名称','title')}{source('指令说明','desc')}</div>
 {separate&&<><div className="sectionHd"><strong>关联参数明细</strong><small>按标识精确匹配，保留参数表行序</small></div>
 <SourceInput label="参数来源文件" source={c.join} ws={c.joinSheet} first={c.joinFirst} set={(join,joinSheet,joinFirst,reset)=>edit({join,joinSheet,joinFirst,...(reset?{joinKey:-1,groups:[blankGroup()]}:{})})}/>
 <MappingPreview table={params} first={first}/><ColumnChoice label="参数表中的指令标识" v={c.joinKey} set={joinKey=>edit({joinKey})} table={params} first={first}/></>}
 <div className="sectionHd"><strong>参数定义</strong><small>{c.mode==='wide'?'每组列定义一个参数':'同一标识按来源行序汇总'}</small><i/>{c.mode==='wide'&&<B i={Plus} label="添加参数组" on={()=>{edit({groups:[...c.groups,blankGroup()]});chooseGroup(c.groups.length)}}/>}</div>
 {c.mode==='wide'&&<div className="groupTabs">{c.groups.map((x,k)=><B key={k} label={x.literal||'参数组 '+(k+1)} sel={k===group} on={()=>chooseGroup(k)}/>)}<i/>{g&&<B label="移除本组" i={X} on={()=>{edit({groups:c.groups.filter((_,i)=>i!==group)});chooseGroup(0)}}/>}</div>}
 {g&&<><div className="mapInputs">{Object.entries(groupKeys).map(([k,l])=><ColumnChoice key={k} label={l} v={g[k]} table={params} first={first} set={x=>eg({[k]:x})}/>)}
 {g.name<0&&<Field label="自定义参数名"><input value={g.literal} onChange={e=>eg({literal:e.target.value})}/></Field>}
 {g.required>=0?<><Field label="必填标记值"><input maxLength={80} value={c.yes} onChange={e=>edit({yes:e.target.value})}/></Field><Field label="可选标记值"><input maxLength={80} value={c.no} onChange={e=>edit({no:e.target.value})}/></Field></>:<label><input type="checkbox" checked={g.must} onChange={e=>eg({must:e.target.checked})}/>本组全部必填</label>}
 <label><input type="checkbox" checked={g.integer} onChange={e=>eg({integer:e.target.checked})}/>只接受整数</label></div>
 <p className="ruleHint">独立上下限按闭区间解释。范围原文支持 [0,10)、1~5、≥3 和枚举。不认识的表达式保留原文，标为待核对。</p></>}
 {db.entries.some(x=>x.catalog===tab&&!x.params.length)||c.zero?.length?<div className="noParams"><strong>确认无参数指令</strong><p className="ruleHint">未找到参数明细的指令会提示核对。仅勾选已确认无需参数的指令。</p><div>{[...new Set([...(c.zero||[]),...db.entries.filter(x=>x.catalog===tab&&!x.params.length).map(x=>x.code)])].map(code=><label key={code}><input type="checkbox" checked={!!c.zero?.includes(code)} onChange={e=>edit({zero:e.target.checked?[...(c.zero||[]),code]:c.zero.filter(k=>k!==code)})}/>{code}</label>)}</div></div>:null}
 </>}</>}
 {db.entries.length>0&&<div className="ruleExample"><strong>解析预览</strong>{db.entries.filter(x=>!c||x.catalog===tab).slice(0,3).map(e=><div key={e.id}><b>{e.code}</b><span>{e.problems[0]||describe(e)||'无参数'}</span></div>)}</div>}
 </div></div></RuleWindow>
}

function InsertCommand({m}){
 const {f,i}=m,res=resultOf(f),db=res.db,p=db.plan,row=matrix(f)[i]||[],same=lookup(db,row);
 const initial=m.preset!=null?db.entries[m.preset]:m.code?(db.byCode.get(m.code)?.length===1?db.byCode.get(m.code)[0]:null):same.length===1?same[0]:null;
 function initialValues(e){if(!e)return [];const saved=same.includes(e)?extract(p,e,row).values:[];return e.params.map((x,k)=>!isBlank(saved[k])?saved[k]:x.def||'')}
 const [e,pick]=useState(initial),[values,fill]=useState(()=>initialValues(initial)),[term,search]=useState(''),[scope,filter]=useState(''),[ack,allow]=useState(false),body=useRef();
 function selectEntry(x){pick(x);fill(initialValues(x));allow(false);if(body.current)body.current.scrollTop=0}
 const list=findDefs(db,term,scope),changes=[],out=[...row],diffs=[];
 function assign(j,value){if(j==null||j<0)return;const prev=valAt(row,j);out[j]=value;if(prev!==value){changes.push({j,prev,value});if(prev!=='')diffs.push(col(j)+(i+1))}}
 if(e){
  assign(p.scope,e.scope);assign(p.command,e.code);
  if(p.layout==='slots')p.slots.forEach((j,k)=>assign(j,values[k]??''));
  else assign(p.slots[0],e.params.map((x,k)=>isBlank(values[k])?'':x.name+p.eq+values[k]).filter(Boolean).join(p.sep));
  if(e.desc)assign(p.note,e.desc);assign(p.range,describe(e))
 }
 const issues=e?audit(db,out,i).issues:[],blocked=!e?'':lookup(db,out).length!==1?'这条指令无法唯一匹配。请核对来源或绑定分系统列。':e.problems[0]||(p.layout==='slots'&&e.params.length>p.slots.length?'参数列不足，请增加目标列。':p.layout==='packed'&&values.some(v=>v.includes(p.sep))?'参数值中不能含有参数间分隔符。':'');
 const invalid=issues.filter(x=>x.level==='error'),review=issues.filter(x=>x.level==='review');
 function apply(){
  if(locked(f)||i>=10000)throw Error('当前行无法写入');
  change(f,rows=>changes.forEach(x=>write(rows,i,x.j,x.value)));close();choose(f,i,p.command,true);railTab='command';if(innerWidth>=1090)side=true;notify('已写入 '+changes.length+' 个单元格 · 可一次撤销')
 }
 return <RuleWindow title="选择指令与参数" icon={BookOpenText} cls="insertRules" onSubmit={apply} ok={'写入第 '+(i+1)+' 行'} disabled={!e||!!blocked||!!invalid.length||!changes.length||!!diffs.length&&!ack} footer={<small className={blocked||invalid.length?'badText':review.length?'checkme':''}>{blocked||(invalid.length?invalid.length+' 项需要修正':review.length?review.length+' 项待核对，写入后保留标记':!e?'请在左侧选择一条定义':!changes.length?'与当前内容一致':diffs.length&&!ack?'请确认覆盖已有的值':'仅写入本行 · 可一次撤销')}</small>}>
 <div className="ruleSplit"><aside className="ruleNav cmdPicker">
 <div className="cmdFind"><div><Search/><input aria-label="检索指令" placeholder="搜索指令、参数或用途" value={term} onChange={a=>{search(a.target.value);if(e&&!findDefs(db,a.target.value,scope).includes(e))selectEntry(null)}} onKeyDown={a=>{if(a.key==='Enter'){a.preventDefault();if(list.length===1)selectEntry(list[0])}}}/></div>
 <select aria-label="筛选分系统" value={scope} onChange={a=>{filter(a.target.value);if(e&&a.target.value&&a.target.value!==e.scope)selectEntry(null)}}><option value="">全部分系统 · {db.entries.length} 条定义</option>{[...new Set(db.entries.map(x=>x.scope))].map(s=><option key={s}>{s}</option>)}</select></div>
 <div className="cmdResults">{list.slice(0,200).map(x=><B key={x.id} sel={x===e} on={()=>selectEntry(x)} title={x.source+' · '+addrName(x.addr)}><span><b>{x.code}</b><small>{x.scope} · {x.title||base(x.source)} · {x.params.length} 参数</small></span>{(db.index.get(JSON.stringify([x.scope,x.code]))?.length>1)?<AlertTriangle/>:x===e?<Check/>:null}</B>)}{!list.length&&<p>没有匹配项</p>}{list.length>200&&<small>显示前 200 条，请缩小搜索范围</small>}</div></aside>
 <div className="ruleMain" ref={body}><div className="sectionHd"><strong>{label(f)}　/　第 {i+1} 行</strong><i/><small>{p.layout==='slots'?'参数分列':'参数合并到 '+col(p.slots[0])+' 列'}</small></div>
 {!e?<div className="ruleEmpty"><BookOpenCheck/><strong>选择一条指令</strong><p>查看来源、参数和取值要求，确认后再写入序列。</p></div>:<>
 <div className="cmdIdentity"><div className="inline"><strong>{e.code}</strong><b>{e.title}</b><i/><span className="ruleTag">{e.scope}</span></div>
 <p>{e.desc||'来源未提供指令说明'}</p>
 <B cls="refLink" i={BookOpen} on={()=>origin(e.addr)} t="离开编辑并定位来源">{base(e.source)} · {e.addr.sheet} · {addrName(e.addr)}</B></div>
 {blocked&&<div className="ruleMsg review">{blocked}</div>}
 <div className="sectionHd"><strong>参数 · {e.params.length}</strong><i/><B i={RefreshCw} cls="plain" label="使用来源默认值" disabled={!e.params.some(x=>!isBlank(x.def))} on={()=>{fill(values.map((v,k)=>!isBlank(e.params[k].def)?e.params[k].def:v));allow(false)}}/></div>
 {!e.params.length&&<p className="ruleHint">来源没有为此指令定义参数。</p>}
 {e.params.map((x,k)=>{
 const j=p.layout==='packed'?p.slots[0]:p.slots[k],v=values[k],issue=testValue(x,v),props={'aria-label':x.name,value:v,onChange:a=>{fill(values.map((w,n)=>n===k?a.target.value:w));allow(false)}};
 return <div key={k} className={'paramEdit '+(issue?.level||'')}><div><div className="inline"><strong>{x.name}</strong><small>{x.required?'必填':'可选'}</small><i/><B cls="refLink" t={'查看参数来源 '+x.name} on={()=>origin(x.addr)}>{base(doc(x.addr.file).path)} · {addrName(x.addr)}</B></div><div className="factLimit"><span>范围</span>{formatRule(x)}</div><small>{x.help||'来源未提供参数说明'}</small></div>
 <div><div className="valueEdit">{x.spec.kind==='list'?<select {...props}><option value="">请选择</option>{v&&!x.spec.values.includes(v)&&<option value={v}>{v} · 原值</option>}{x.spec.values.map(s=><option key={s}>{s}</option>)}</select>:<input {...props} autoComplete="off" placeholder={x.required?'待填写':'可留空'}/>}{x.unit&&<span>{x.unit}</span>}</div>
 <small>{j==null?'未映射':col(j)+(i+1)}　{issue?<b className={issue.level}>{issue.why}</b>:!isBlank(x.def)?'默认 '+x.def:'无默认值'}</small></div></div>
 })}
 <div className="sectionHd"><strong>写入预览</strong><small>{changes.length} 处变化</small></div>
 <div className="writePreview">{changes.map(x=><div key={x.j}><b>{col(x.j)+(i+1)}</b>{x.prev!==''&&<><del>{x.prev}</del><ArrowRight/></>}<span>{x.value||'清空'}</span></div>)}{!changes.length&&<small>没有变化</small>}</div>
 {!!diffs.length&&<label className="overwrite"><input type="checkbox" checked={ack} onChange={e=>allow(e.target.checked)}/>确认覆盖 {diffs.join('、')} 的原值</label>}</>}
 </div></div></RuleWindow>
}
function SequenceCheck({m}){
 const current=planFor(m.f),[all,setAll]=useState(m.all||!current),[level,filter]=useState('issues'),[q,search]=useState(''),[page,go]=useState(0);
 const plans=all?project.plans:[current],stats={error:0,review:0,pass:0,blank:0},hits=[],stops=[];
 const sheets=project.docs.reduce((a,f)=>a+(f.sheets?.length||0),0);
 for(const p of plans){
  const f=doc(p.target),res=resultsFor(p),ws=sheetBy(f,p.sheet);
  if(res.db.errors.length)stops.push(f.path+' · '+res.db.errors[0]);
  for(const k in stats)stats[k]+=res.states[k];
  for(const rec of res.records){
   const cmd=valAt(ws.rows[rec.i],p.command),scope=valAt(ws.rows[rec.i],p.scope)||rec.cmd?.scope;
   for(const x of rec.issues.length?rec.issues:[{j:p.command,i:rec.i,level:'pass',why:'通过已映射规则',value:rec.values?.join(' / '),want:describe(rec.cmd),addr:rec.cmd.addr}]){
    const cell=col(x.j)+(x.i+1),source=x.addr?doc(x.addr.file).path+' / '+x.addr.sheet+' / '+addrName(x.addr):'';
    hits.push({f,p,x,cmd,scope,cell,source})
   }
  }
 }
 const count=stats.pass+stats.error+stats.review,iss=hits.length-stats.pass;
 const list=hits.filter(({f,p,x,cmd,scope,cell,source})=>(level==='all'||level==='issues'&&x.level!=='pass'||level===x.level)&&clean([f.path,p.sheet,cmd,scope,x.name,x.why,x.value,x.want,cell,source].join(' ')).includes(clean(q).trim()));
 const end=Math.max(0,Math.ceil(list.length/70)-1);
 function exportChecks(){
  const toCsv=v=>{const s=String(v??'');return '"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'};
  const rows=[['文件','工作表','单元格','分系统','指令','状态','检查项','参数','当前值','取值要求','来源'],...list.map(({f,p,x,cmd,scope,cell,source})=>[f.path,p.sheet,cell,scope,cmd,ruleLabel[x.level],x.why,x.name,x.value,x.want,source])];
  download({name:'序列检查明细.csv',data:encode(rows.map(r=>r.map(toCsv).join(',')).join('\r\n'),'UTF-8',true)}).catch(fail)
 }
 return <RuleWindow cls="checkRules" title="检查序列" icon={ClipboardCheck} ok="完成" onSubmit={close} footer={<><B i={Download} label="导出筛选结果" on={exportChecks} disabled={!list.length}/><small>共 {list.length} 条明细</small>{end>0&&<><B i={ChevronLeft} disabled={!page} on={()=>go(page-1)}/><small>{page+1} / {end+1}</small><B i={ChevronRight} disabled={page===end} on={()=>go(page+1)}/></>}</>}>
 <div className="checkScope"><select aria-label="检查范围" value={all?'all':'one'} onChange={e=>{setAll(e.target.value==='all');go(0)}}>{current&&<option value="one">当前表 · {label(m.f)}</option>}<option value="all">工程内已映射的 {project.plans.length} 张表</option></select>
 <i/><span>检查 <b>{count}</b> 行</span>{['error','review','pass'].map(k=><B key={k} cls={'plain ruleMetric '+k} sel={level===k} on={()=>{filter(k);go(0)}}><em/>{ruleLabel[k]} <b>{stats[k]}</b> 行</B>)}</div>
 {stops.length>0&&<div className="ruleMsg review">{stops.join('　')}</div>}
 <div className="auditTools"><B sel={level==='issues'} label={'全部问题 '+iss} on={()=>{filter('issues');go(0)}}/><B sel={level==='all'} label="全部明细" on={()=>{filter('all');go(0)}}/><i/><Search/><input aria-label="搜索检查结果" value={q} placeholder="搜索文件、指令、单元格或问题" onChange={a=>{search(a.target.value);go(0)}}/></div>
 <div className="auditResults" key={[level,all,page,q].join('-')}><table><thead><tr>{['文件 / 单元格','指令 / 参数','检查结果','当前值 → 要求','定义来源',''].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>
 {list.slice(page*70,page*70+70).map(({f,p,x,cmd,scope,cell,source},n)=><tr key={n}><td><B cls="refLink" t={'定位 '+f.path+' '+cell} on={()=>jumpRule(f,p.sheet,x.i,x.j,true)}>{cell}<ArrowUpRight/></B><small title={f.path}>{label(f)} · {p.sheet}</small></td>
 <td><b>{cmd||'（空）'}</b><small>{[scope,x.name].filter(Boolean).join(' · ')}</small></td>
 <td><span className={'ruleTag '+x.level}>{ruleLabel[x.level]}</span><small>{x.why}</small></td>
 <td><strong>{x.value||'（空）'}</strong><small>{x.want||'—'}</small></td>
 <td>{x.addr?<B cls="refLink" t={source} on={()=>origin(x.addr)}><span>{label(doc(x.addr.file))}<small>{addrName(x.addr)} ↗</small></span></B>:<small>—</small>}</td>
 <td><B label={x.level==='pass'?'查看':'核对'} on={()=>jumpRule(f,p.sheet,x.i,x.j,true)}/></td></tr>)}</tbody></table>
 {!list.length&&<div className="ruleEmpty"><ClipboardCheck/><strong>{!count?'尚无可检查的数据行':!iss&&!stops.length?'已检查行全部通过映射规则':'当前筛选没有记录'}</strong></div>}</div>
 <div className="checkNote">同一行有多处问题时逐项列出，行统计优先计入需修正。跳过 {stats.blank} 个空行。{all?'工程中另有 '+Math.max(0,sheets-plans.length)+' 张表未绑定序列规则（含来源表）。':''}检查不会修改文件。</div></RuleWindow>
}
function commandExample(){
 const go=()=>{
  const source=loadDoc('资料/记录动作_R03.csv',encode('缩写,填写内容,用途说明\r\nJC,记录.检查,标记当前记录已检查\r\nJC,记录.复核,请求再次复核这一条记录\r\nBC,记录.补充,填写本次补充说明\r\nGZ,记录.跟踪,添加后续复查备注\r\nBZ,记录.标注,加上班次标签\r\nHQ,记录.回签,交接班回签\r\nHQ,记录.回签,归档前补签（同名示例）\r\nGD,记录.归档,登记归档批次\r\n','UTF-8',true),{headerRows:[1]});
  const dest=loadDoc('在编/交接检查.tsv',encode('编号\t对象\t动作\t备注\r\n001\t检查记录\t记录.检查\t日班\r\n002\t补充材料\t记录.补充\t手写说明\r\n003\t交接单\t\t试试输入「记录」或「复核」\r\n004\t现场记录\t记录.临时签注\t自定义项，保留原文\r\n005\t历史数据\t记录.回签\t查看同名来源\r\n006\t交付清单\t记录.归档\t示例\r\n','UTF-8',true),{headerRows:[1]});
  reset({name:'分系统编写示例',demo:true,docs:[dest,source],pairs:[],baseIds:[source.id],assists:[{target:dest.id,source:source.id,at:2,from:1,note:2,targetSheet:sheet(dest).name,sourceSheet:sheet(source).name}]});
  choose(dest,3,2,true);setTimeout(()=>{if(now()===dest)begin(dest,3,2,'')},80)
 };
 if(modified())ask('打开补全示例','当前会话的未导出修改会丢失。请先打包需要保留的工程。',go,'打开示例');else go()
}
const bindings=f=>(project.assists||[]).filter(x=>x.target===f?.id&&x.targetSheet===sheet(f)?.name);
const getBinding=(f,j)=>bindings(f).find(x=>x.at===j);
function catalogFor(cfg){
 const src=doc(cfg?.source);
 if(!cfg||!usable(src)||cfg.sourceSheet!==sheet(src).name||cfg.paused||cfg.from>=cols(matrix(src)))return null;
 return buildCatalog(matrix(src).flatMap((r,i)=>i<header(src)?[]:[{label:val(r[cfg.from]),detail:cfg.note>=0?val(r[cfg.note]):'',row:i+1,source:src.path,uri:'aitseq://catalog/'+src.id}]))
}
function configure(f,scan=false){
 if(f.draft!=null)return notify('请先应用原文修改');
 const found=getBinding(f,f.c)||bindings(f)[0];
 dialog('terms',{f,rule:scan?found:getBinding(f,f.c),scan:!!scan&&!!found})
}
function termClick(f,i,j){close();open(f.id);choose(f,i,j,true)}
import {localComplete,plainCompletions} from './language-client.mjs';
const assistance={words:true,auto:true,ai:false,port:11434,model:'',language:'ait-sequence',stdio:true,server:'',delay:360,problem:''};
function ProviderSettings(){
 const a=assistance,[pending,setPending]=useState(false),[message,setMessage]=useState(a.problem);
 const configure=(k,v)=>{a[k]=v;redraw()};
 const check=(k,label,disabled=false)=><label className="ait-settings-check"><input type="checkbox" checked={a[k]} disabled={disabled} onChange={e=>configure(k,e.target.checked)}/>{label}</label>;
 async function connect(){
  setPending(true);setMessage('');
  try{
    if(a.server){await service('lsp_disconnect');a.server='';setMessage('已断开语言服务')}
    else{const name=await service('lsp_choose',{stdio:a.stdio});if(name){a.server=name;setMessage('已连接 '+name)}}
    a.problem='';redraw()
  }catch(e){setMessage(e.message)}finally{setPending(false)}
 }
 async function test(){
  setPending(true);setMessage('正在测试本机服务…');
  try{const result=await service('complete_local',{prefix:'示例文本',model:a.model,port:+a.port});setMessage(result?'测试建议 · '+result:'服务已响应，未返回可用的续写');a.problem=''}
  catch(e){setMessage(e.message)}finally{setPending(false)}
 }
 return <div className="providerSettings">
 <h3>输入建议</h3>
 {check('auto','键入时显示建议')}{check('words','在未映射的列中使用同列已有文本')}
 <p>映射指令列后，优先显示当前分系统的指令。Ctrl+空格 或 Ctrl+J 手动触发，↑ ↓ 选择，Tab 采纳，Esc 隐藏，Enter 保留原输入。</p>
 <h3>外部语言服务器 <small>{a.server||'未连接'}</small></h3>
 <div className="providerRow"><Field label="语言标识"><input aria-label="语言标识" value={a.language} maxLength={48} onChange={e=>configure('language',e.target.value)}/></Field>{check('stdio','附加 --stdio',!!a.server)}
 <B i={Plug} label={a.server?'断开服务':'选择并连接…'} disabled={!native||pending} on={connect}/></div>
 <p>选择受信任的本机 EXE 或 Node.js 脚本。连接后通过标准输入输出传递当前单元格，以 UTF-16 计算光标位置。只采纳单行文本补全。</p>
 <h3>本机 AI 补全 <small>{a.ai?'已启用':'已关闭'}</small></h3>
 <div className="providerRow"><Field label="本机端口"><input aria-label="本机端口" type="number" min={1024} max={65535} disabled={a.ai} value={a.port} onChange={e=>configure('port',e.target.value)}/></Field>
 <Field label="模型名称"><input aria-label="模型名称" maxLength={160} disabled={a.ai} placeholder="填写本机模型标识" value={a.model} onChange={e=>configure('model',e.target.value.trim())}/></Field>
 <B label="测试连接" disabled={!native||pending||!a.model||!(+a.port>=1024&&+a.port<=65535)} on={test}/></div>
 {check('ai','启用 AI 续写建议',!native||!a.model||!(+a.port>=1024&&+a.port<=65535))}
 <p>仅请求 http://127.0.0.1:{a.port}/v1/chat/completions。测试使用“示例文本”。开启后只发送当前单元格光标前的内容，建议不会自动写入。请确认本机服务的数据处理方式。</p>
 {message&&<p role="status" className="serviceNotice">{message}</p>}
 <p>设置立即生效，仅本次启动有效。工程文件不能开启外部服务。</p></div>
}
function CompletionInput({f,i,j,children}){
 const cfg=getBinding(f,j),[panel,setPanel]=useState(null),ref=useRef(),original=children.props;
 const queue=useRef({id:0,timer:0}),plan=planFor(f),rich=plan?.command===j&&i>=plan.start-1;
 const eligible=!locked(f)&&!f.raw;
 const cancel=()=>{clearTimeout(queue.current.timer);queue.current.id++};
 const dismiss=()=>{cancel();setPanel(null)};
 useEffect(()=>{const hide=()=>dismiss();window.addEventListener('resize',hide);return()=>{cancel();window.removeEventListener('resize',hide)}},[]);
 function show(el,explicit){
  cancel();
  if(!eligible||!explicit&&!assistance.auto||/[\r\n]/.test(el.value)||el.value.length>2048)return setPanel(null);
  const cursor=el.selectionStart??el.value.length,text=el.value,term=text.slice(0,cursor),a=assistance;
  if(!explicit&&!term)return setPanel(null);
  let items=[];
  if(rich){
    const db=resultOf(f).db;
    if(!db.errors.length)items=findDefs(db,term,valAt(matrix(f)[i],plan.scope)).slice(0,6).map(x=>({id:x.id,label:x.code,detail:x.scope+' · '+x.title+' · '+x.params.length+' 参数',source:'指令'}))
  }else if(cfg&&i>=header(f)){
    const db=catalogFor(cfg);if(db)items=plainCompletions(localComplete(db.items,text,cursor),text,cursor,'词表')
  }else if(a.words&&!cfg&&i>=header(f)){
    const seen=new Set(),entries=[];
    for(const [k,row] of matrix(f).entries()){
      const s=val(row[j]);if(k===i||k<header(f)||s===text||!s.trim()||seen.has(s)||s.length>180||!clean(s).includes(clean(term)))continue;
      seen.add(s);entries.push({label:s,source:col(j),row:k+1});if(entries.length>=60)break
    }
    items=plainCompletions(localComplete(entries,text,cursor),text,cursor,'同列').slice(0,5)
  }
  const token=queue.current.id,server=a.server,ai=a.ai&&term.length>=2&&cursor===text.length;
  const valid=()=>token===queue.current.id&&ref.current===el&&document.activeElement===el&&el.value===text&&el.selectionStart===cursor;
  const display=(options,busy=false,error='')=>{
   if(!valid())return;
   const box=el.getBoundingClientRect(),w=Math.min(innerWidth-18,468),below=innerHeight-box.bottom,above=below<310&&box.top>below;
   if(!options.length&&!busy&&!explicit&&!error)return setPanel(null);
   setPanel(old=>({options,at:Math.max(0,options.indexOf(old?.options?.[old.at])),busy,error,box:{width:w,left:Math.max(6,Math.min(innerWidth-w-7,box.left)),maxHeight:Math.max(88,Math.min(405,(above?box.top:below)-12)),...(above?{bottom:innerHeight-box.top+3}:{top:box.bottom+3})}}))
  };
  items=items.slice(0,6);display(items,!!server||ai);
  if(!server&&!ai)return;
  queue.current.timer=setTimeout(()=>{
   if(!valid())return;
   let pending=Number(!!server)+Number(ai),error='';
   function append(extra){
    if(!valid())return;
    for(const v of extra)if(!items.some(x=>(x.value??x.label)===v.value))items=[...items,v];
    display(items,--pending>0,error)
   }
   const issue=(what,e)=>{if(!valid())return;error=what+' · '+e.message;a.problem=error;append([])};
   if(server)service('lsp_call',{text,character:cursor,language:a.language}).then(list=>append(plainCompletions(list,text,cursor).slice(0,4))).catch(e=>{if(server===a.server)a.server='';issue('LSP',e)});
   if(ai)service('complete_local',{prefix:term,model:a.model,port:+a.port}).then(value=>append(value?[{label:value,value,source:'AI',detail:a.model+' · 本机建议'}]:[])).catch(e=>issue('AI',e))
  },explicit?0:a.delay)
 }
 function accept(term){
  const el=ref.current;if(!el)return;
  dismiss();
  if(term.id!=null){el.value=valAt(matrix(f)[i],j);editing=null;openCommand(f,i,'',term.id);return}
  const v=term.value??term.label;
  el.value=v;
  if(editing?.f===f&&editing.r===i&&editing.c===j)commit(editing,v);else setCell(f,i,j,v);
  choose(f,i,j,true)
 }
 const input=React.cloneElement(children,{ref,onFocus:e=>{original.onFocus?.(e);if(eligible&&e.target.tagName==='TEXTAREA'&&!editing?.select)show(e.target,false)},
  onInput:e=>{if(!e.nativeEvent.isComposing)show(e.target,false);else dismiss()},onCompositionEnd:e=>show(e.currentTarget,false),
  onBlur:e=>{dismiss();original.onBlur?.(e)},onKeyDown:e=>{
   if(e.nativeEvent.isComposing)return;
   const stop=()=>{e.preventDefault();e.stopPropagation()};
   if(e.ctrlKey&&[' ','j','J'].includes(e.key)){stop();show(e.target,true);return}
   if(panel&&e.key==='Escape'){stop();dismiss();return}
   if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key))dismiss();
   if(panel?.options.length){
    if(['ArrowDown','ArrowUp'].includes(e.key)){stop();const n=panel.options.length,at=(panel.at+(e.key==='ArrowDown'?1:n-1))%n;setPanel({...panel,at});requestAnimationFrame(()=>by('.wordPopup button.active')?.scrollIntoView({block:'nearest'}));return}
    if(e.key==='Tab'&&!e.shiftKey){stop();accept(panel.options[panel.at]);return}
   }
   original.onKeyDown?.(e)
  }});
 return <>{input}{panel&&eligible&&createPortal(<div className="wordPopup" style={panel.box} onMouseDown={e=>e.preventDefault()}>
  <div className="wordCap"><Sparkles/><strong>{rich?'指令与参数':'输入建议'}</strong><i/><small>{col(j)}{i+1} · {panel.busy?'获取建议中…':panel.options.length+' 条候选'}</small></div>
  {panel.options.map((t,k)=><button type="button" key={k} className={panel.at===k?'active':''} title={t.label+'　'+t.detail} onMouseEnter={()=>setPanel({...panel,at:k})} onClick={()=>accept(t)}><strong>{t.label}</strong><span>{t.detail}</span><small>{t.source}</small></button>)}
  {panel.error&&<p className="warn">{panel.error}</p>}{!panel.busy&&!panel.options.length&&!panel.error&&<p>暂无匹配建议，可继续输入或设置指令映射。</p>}<div className="wordFoot">↑ ↓ 选择　 Tab 采纳　 Enter 保留输入　 Esc 关闭</div>
 </div>,by('.studio'))}</>
}

function TermSetup({m}){
 const f=m.f,ref=useRef(),[scan,setScan]=useState(m.scan),[v,set]=useState(m.rule||{target:f.id,targetSheet:sheet(f).name,at:f.c,source:'',from:0,note:-1});
 const src=doc(v.source),db=catalogFor(v),prev=getBinding(f,v.at),targetCols=Math.max(f.c+1,cols(matrix(f)),f.read.kind==='text'?1:7);
 const options=(file,n)=>{const l=labels(file);return letters(n).map(j=><option value={j} key={j}>{cellLabel(l,j)}</option>)};
 useEffect(()=>{ref.current.showModal();return()=>ref.current?.close()},[]);
 const issues=[],hits=[];if(db)matrix(f).forEach((r,i)=>{if(i<header(f))return;const s=val(r[v.at]);if(!s.trim())return;const note=checkTerm(db,s);(note?issues:hits).push({s,i,note,defs:db.byLabel.get(s)||[]})});
 function update(o){set({...v,...o})}
 function save(clear){
  project.assists=(project.assists||[]).filter(x=>x!==prev);if(!clear)project.assists.push(v);touch();close();notify(clear?'已移除当前列的补全设置':'已启用补全 · '+col(v.at)+' 列 · Ctrl+J 查看候选')
 }
 return <dialog ref={ref} className="large termDialog" onCancel={e=>{e.preventDefault();close()}}><form className="ait-fit-window" onSubmit={e=>{e.preventDefault();if(scan)close();else if(db?.items.length)save(false)}}>
 <header><BookMarked/><strong>{scan?'核对指令来源':'指令补全设置'}</strong><i/><B i={X} t="关闭对话框" on={close}/></header>
 <section className="termBody"><div className="termRow"><strong>{f.path}</strong><i/><span>目标列</span><select aria-label="目标列" value={v.at} onChange={e=>{const at=+e.target.value,next=getBinding(f,at);set(next||{target:f.id,targetSheet:sheet(f).name,at,source:'',from:0,note:-1});setScan(!!next&&scan)}}>{options(f,targetCols)}</select></div>
 {scan&&db?<><div className="termRow"><Flag/>{src.path} · {col(v.from)} 列<i/><B label="更改来源" on={()=>setScan(false)}/></div>
 <div className="impact">已匹配 {hits.length} 行　 未收录 {issues.filter(x=>!x.defs.length).length} 行　 同名 {issues.filter(x=>x.defs.length).length} 行。仅提示，保留全部原文。</div>
 <div className="termReport">{[...issues,...hits].map(x=><div key={x.i}><B cls="plain" label={col(v.at)+(x.i+1)+'　'+x.s} on={()=>termClick(f,x.i,v.at)}/><small className={x.note?'checkme':''}>{x.note||'已匹配'}</small><i/>{x.defs.slice(0,5).map(d=><B key={d.row} t={d.detail||d.label} label={col(v.from)+d.row} on={()=>termClick(src,d.row-1,v.from)}/>)}</div>)}</div></>:<>
 <Field label="来源文件 · 仅使用当前工程内明确选择的文件" wide><select aria-label="补全来源" value={v.source} onChange={e=>{const source=e.target.value;update({source,sourceSheet:source?sheet(doc(source)).name:'',from:0,note:-1,paused:false})}}><option value="">选择工程文件</option>{project.docs.filter(x=>x!==f&&usable(x)).map(x=><option key={x.id} value={x.id}>{x.path} · {abbrev(x)}</option>)}</select></Field>
 {usable(src)&&<><div className="choices"><Field label="填入内容来自"><select aria-label="词条列" value={v.from} onChange={e=>update({from:+e.target.value,paused:false})}>{options(src,cols(matrix(src)))}</select></Field><Field label="用于说明和检索"><select aria-label="说明列" value={v.note} onChange={e=>update({note:+e.target.value})}><option value="-1">不使用</option>{options(src,cols(matrix(src)))}</select></Field></div>
 {(!db||v.paused)&&<B label="按当前表与列重新绑定" on={()=>update({sourceSheet:sheet(src).name,from:0,note:-1,paused:false})}/>}
 {db&&<div className="preview"><table><tbody>{db.items.slice(0,5).map(t=><tr key={t.row}><th>{col(v.from)}{t.row}</th><td>{t.label}</td><td>{t.detail}</td></tr>)}</tbody></table></div>}</>}
 <div className="impact">输入名称或说明片段即可检索。Tab 填入当前格，Enter 保留手写文本。补全只作用于所选工作表和目标列，不生成参数，不执行指令。</div></>}</section>
 <footer className="ait-actions">{prev&&<B label="移除绑定" i={Trash2} on={()=>save(true)}/>}<i/><B label="取消" on={close}/><button className="primary" type="submit" disabled={!scan&&!db?.items.length}>{scan?'完成':'应用补全'}</button></footer></form></dialog>
}

const statusBase=f=>f.missing?'待定位':f.changed?'来源已变更':f.pending?'工作表待确认':f.dirty?'含会话修改':'';
const usable=f=>f&&!f.missing&&!f.pending&&!f.changed;
function fresh(){reset({name:'临时工作区',loose:true,docs:[],pairs:[]})}
function flipRail(mode){railMode=mode;section='files';tree=true;hideActivity=false;if(innerWidth<850)side=false;redraw()}

function cloneDoc(f){
 if(!f||f.missing)return;let path,n=1;
 do{path=f.path.replace(/(\.[^.]+)$/, ' - 工作副本'+(n===1?'':' '+n)+'$1');n++}while(project.docs.some(x=>x.path.toLowerCase()===path.toLowerCase()));
 pathCheck(path);
 const x={...f,path,id:uid(),sheets:copy(f.sheets),read:copy(f.read),undo:[],redo:[],draft:null,raw:false,expected:null};
 project.docs.push(x);touch();open(x.id);notify('已加入工作副本 · '+path)
}
function demoImport(kind){
 if(modal||busy)return;
 const names=kind==='zip'?['巡检序列.zip']:kind==='project'?['已设基线的工程.zip']:['自定义表头.csv','采样日志.txt'];
 link=null;load(names.map(n=>new File([bytes64(fixtures[n])],n)))
}
function prepareEntry(entry,i){
 const opt={...entry,index:i,selected:true,enc:'',sheetIndex:null,headerRow:0};
 readEntry(opt);if(opt.error)opt.selected=false;
 return opt
}
function readEntry(it){
 try{
 const f=loadDoc(it.path,it.b,it.enc?{encoding:it.enc}:{});
 if(it.sheetIndex!=null){f.si=it.sheetIndex;f.pending=false}
 if(it.headerRow>matrix(f).length||f.read.kind==='text')it.headerRow=0;
 sheet(f).head=it.headerRow?[it.headerRow]:[];f.r=Math.min(header(f),Math.max(0,matrix(f).length-1));
 it.file=f;it.error=''
 }catch(e){it.error=e.message;it.file=null}
}
function planImport(items,dir){
 const paths=new Set(project.docs.map(f=>f.path.toLowerCase())),used=new Set();
 const prefix=dir.trim().replace(/\/+$/,'');
 return items.map(x=>{
  const path=prefix?prefix+'/'+x.path:x.path,missing=project.docs.filter(f=>f.missing&&!used.has(f.id)&&(f.path===path||path.endsWith('/'+f.path)||base(f.path)===path));
  const old=missing.length===1?missing[0]:undefined;let target=old?.path||path,n=2;
  if(x.selected&&old)used.add(old.id);
  else if(x.selected){while(paths.has(target.toLowerCase()))target=path.replace(/(\.[^.]+)$/,' ('+(n++)+')$1');paths.add(target.toLowerCase())}
  return {x,target,old,renamed:!old&&target!==path}
 })
}
function stageImport(arr,source){
 const data=arr.filter(a=>supported(a.path));if(!data.length)throw Error('没有可加入的序列文件。若要打开工程清单，请选择“打开工程”。');
 const items=data.map(prepareEntry);
 dialog('import',{source,items,skipped:arr.skipped||0})
}
async function finishImport(plan,dir){
 if(dir.trim()&&!goodPath(dir.trim().replace(/\/+$/,'')))throw Error('请输入有效的相对目录，如 试验/第二轮');
 const selected=plan.filter(p=>p.x.selected);
 if(!selected.length)throw Error('请至少勾选一份可以读取的文件');
 if(project.docs.length+selected.filter(s=>!s.old).length>500)throw Error('工程最多容纳 500 份文件');
 const added=[];
 for(const {x,target,old} of selected){
  if(!x.file||x.error)throw Error('请修正读取方式或取消勾选 '+x.path);
  if(!goodPath(target))throw Error('请检查目标目录和文件名');
  let f={...x.file,path:target};
  if(old){f=loadDoc(target,x.b,old.read,old.id);f.expected=old.sha256;await checkHash(f)}
  added.push({f,old})
 }
 for(const {f,old} of added){if(old)project.docs[project.docs.indexOf(old)]=f;else project.docs.push(f)}
 touch();close();tree=true;collapsed.clear();search=anchor='';
 const first=added[0].f;open(first.id);notify('已加入 '+added.length+' 份文件 · '+(baseCount()?'可与工程基线对比':'尚未指定工程基线'))
}
function FileHierarchy({files,file,toggle}){
 const root={children:new Map(),docs:[]};
 for(const f of files){let node=root;for(const s of f.path.split('/').slice(0,-1)){if(!node.children.has(s))node.children.set(s,{children:new Map(),docs:[]});node=node.children.get(s)}node.docs.push(f)}
 const nodes=(branch,path='')=><>{Array.from(branch.children).sort(([a],[b])=>a.localeCompare(b,'zh-CN')).map(([dir,child])=>{
 const id='tree:'+path+dir+'/',hidden=collapsed.has(id)&&!search;
 return <div className="nest" key={id}><B t={path+dir} cls="branch" aria-expanded={!hidden} on={()=>toggle(id)}>{hidden?<ChevronRight/>:<ChevronDown/>}{hidden?<Folder/>:<FolderOpen/>}<span>{dir}</span></B>{!hidden&&<div className="inside">{nodes(child,path+dir+'/')}</div>}</div>})}{branch.docs.slice().sort((a,b)=>a.path.localeCompare(b.path,'zh-CN')).map(file)}</>;
 const hidden=collapsed.has('root')&&!search;
 return <div className="filesystem"><B cls="branch root" aria-expanded={!hidden} on={()=>toggle('root')}>{hidden?<ChevronRight/>:<ChevronDown/>}<FolderOpen/><strong>{project.name}</strong></B>{!hidden&&<div className="inside">{!project.loose&&!search&&<B cls="branch manifestEntry" on={()=>run('project')}><Mark path="a.aitseqproj"/><span>{project.name}.aitseqproj</span></B>}{nodes(root)}</div>}</div>
}

const modes={ordered:'按内容顺序',position:'按行位置',key:'按指定键列'},formats=['xlsx','csv','tsv','txt'];
const layouts={A:'左右并排',B:'统一差异',C:'逐字段',D:'上下并排'};
let variant=new URL(location.href).searchParams.get('variant')||(innerWidth<770?'B':'A');if(!Object.hasOwn(layouts,variant))variant='A';
let tree=innerWidth>=850,side=innerWidth>=1210,system=false,theme='system',project,tabs=[],active='',search='',menu=null,modal=null,serial=0,redraw=()=>{},focus=false,editing=null,jump=false,toast='',timer,busy=false,dragging=0,collapsed=new Set(),anchor='',link=null,find='',findOpen=false,err='',editText='',menuKey='';
let paneWidth=269,inspectWidth=390,density='comfortable',wrap=false,railTab='',trail=[],cursor=-1,headFilter='',gridWidths={},rightMode='diff',switching=false,route='work',showHidden=false;
const doc=id=>project.docs.find(f=>f.id===id),cmp=id=>project.pairs.find(p=>p.id===id),now=()=>doc(active),current=()=>cmp(active),editable=()=>now()||doc(current()?.right),modified=()=>[...workDocks.values()].some(w=>w.unexported)||project.dirty||project.docs.some(f=>unsavedFile(f)||f.draft!=null);
const view=f=>f.read.kind==='xlsx'?'XLSX':f.read.encoding+(f.read.bom?' BOM':''),abbrev=f=>f.read.kind==='xlsx'?sheet(f).name:view(f);
const tabLabel=p=>base(doc(p.left).path)+' ↔ '+base(doc(p.right).path);
const count=f=>Math.max(0,matrix(f).length-header(f)),dimensions=f=>count(f)+' 行 × '+cols(matrix(f))+' 列';
const pathCheck=(path,except)=>{if(!goodPath(path)||!supported(path)||base(path).length>165)throw Error('请输入有效的相对路径和文件名');if(project.docs.some(f=>f!==except&&f.path.toLowerCase()===path.toLowerCase()))throw Error('该路径已存在，请换一个文件名')};
const label=f=>base(f.path),folder=f=>f.path.includes('/')?f.path.slice(0,f.path.lastIndexOf('/')):'工程根目录';
const props=f=>[f.read.kind==='xlsx'?'Excel 工作簿':f.read.kind==='text'?'纯文本':'分隔文本',f.missing?'未连接':dimensions(f)].join(' · ');
function notify(s){toast=s;clearTimeout(timer);timer=setTimeout(()=>{toast='';redraw()},3400);redraw()}
function fail(e){const m=e.message||String(e);if(modal){err=m;redraw()}else dialog('message',{title:'需要检查',message:m})}
function dialog(type,params={}){overlay='';menu=null;
 if(['read','export','project','align','pair','baseline'].includes(type)){const f=project.docs.find(f=>f.draft!=null);if(f){open(f.id);return notify('「'+label(f)+'」有待应用的原文，请先应用或还原。')}}
 err='';modal={type,key:++serial,...params};redraw()}
function close(){menu=modal=null;err='';redraw()}
function ask(title,message,fn,ok='继续'){dialog('confirm',{title,message,fn,ok})}
function reset(p){releaseDocks();clearWorkspace();project=p;chosenBatch=p.batches?.[0]?.id||"";if(task)task.cancel=true;cache={};toast='';clearTimeout(timer);tabs=[];active='';search=find=anchor='';collapsed.clear();menu=modal=editing=null;findOpen=false;side=innerWidth>=1210;tree=innerWidth>=850;trail=[];cursor=-1;route='work';railTab='';
 if(chosenBatch){showBatch();return}const c=p.pairs.find(x=>!doc(x.left).missing&&!doc(x.right).missing);
 if(c){open(c.left);open(c.right);open(c.id)}else if(p.docs.find(f=>!f.missing))open(p.docs.find(f=>!f.missing).id);
 redraw()
}
function demo(){reset({...unpack(demoEntries()),demo:true})}
function open(id){
 const draft=project.docs.find(x=>x.draft!=null);
 if(draft&&id!==draft.id){notify('请先应用或还原原文修改');return}
 const f=doc(id),p=cmp(id);if(!p&&!f)return;
 if(f?.missing)return dialog('missing',{f});
 if(p){const missing=[doc(p.left),doc(p.right)].find(f=>f.missing);if(missing)return dialog('missing',{f:missing})}
 if(p?.batch){chosenBatch=p.batch;if(!p.done){p.done=true;touch()}}
 if(!switching&&trail[cursor]!==id){trail=trail.slice(0,cursor+1);trail.push(id);cursor=trail.length-1}
 if(id!==active){remember();jump=!!(p?.sel!=null||f?.r)&&!positions.has(id+'|'+(p?variant:f?.si)+'|')}overview=resumeView=overlay='';if(!tabs.includes(id))tabs.push(id);active=id;route='work';railTab='';if(innerWidth<850){tree=false;side=false};menu=null;editing=null;findOpen=false;find='';redraw()
}
function closeTab(id){if(doc(id)?.draft!=null)return notify('请先应用或还原原文修改');tabs=tabs.filter(x=>x!==id);if(active===id){overview=resumeView=overlay='';active=tabs.at(-1)||'';if(active)open(active)}editing=null;redraw()}
function showList(items,event,key=''){let box=event.currentTarget.getBoundingClientRect();menuKey=key;
 menu={items,x:Math.max(6,Math.min(innerWidth-240,event.type==='contextmenu'?event.clientX:box.left)),y:Math.max(5,Math.min(innerHeight-items.length*34-22,event.type==='contextmenu'?event.clientY:box.bottom+3))};redraw()}
function fileMenu(e,f){
 e.preventDefault();showList([
 ...(now()===f?[['插入行','addRow',Rows3,locked(f)],['插入列','addCol',Columns3,locked(f)||f.read.kind==='text'],['单列补全设置…',()=>configure(f),BookMarked],['核对指令来源…',()=>configure(f,true),ListChecks,!bindings(f).length]]:[]),[isBase(f)?'管理工程基线…':'加入工程基线…',()=>baseSettings(f),Flag,f.missing],
 ...(baseCount()&&!isBase(f)?[['与工程基线对比',()=>compareTo(f),GitCompareArrows,f.missing]]:[]),
 ['创建工作副本',()=>cloneDoc(f),Copy,f.missing],
  ['打开文件',()=>open(f.id),FilePenLine],['选择此文件进行比较',()=>{anchor=f.id;notify('已选择 '+label(f)+'，再点另一份文件进行比较')},GitCompareArrows,f.missing],
 ['与当前文件比较',()=>pair(active,f.id),ArrowLeftRight,!now()||now()===f||f.missing],
 ['重命名或移动',()=>dialog('rename',{f}),Pencil],['另存副本…',()=>dialog('export',{f}),Download,f.missing],
 ['从工程移除',()=>removeFile(f),Trash2]],e)
}
function removeFile(f){if((project.plans||[]).some(p=>referenced(p).includes(f.id)))return dialog('message',{title:'文件已绑定指令映射',message:'请先在对应序列的指令表映射中移除关联。'});if(batches().some(b=>[...b.left,...b.right].includes(f.id)))return dialog("message",{title:"文件已加入版本对比",message:"请先在版本对比页移除使用该文件的对比组，文件仍会留在工程内。"});if(isBase(f))return dialog('message',{title:'基线受保护',message:'请在工程基线设置中更换或取消基线，然后再移除文件。'});ask('从工程移除文件','移除 '+f.path+' 及其关联对比。原始磁盘文件保持不变，未导出的会话修改将丢失。',()=>{
 const ids=project.pairs.filter(p=>[p.left,p.right].includes(f.id)).map(p=>p.id);project.pairs=project.pairs.filter(p=>!ids.includes(p.id));
 project.assists=(project.assists||[]).filter(x=>x.target!==f.id&&x.source!==f.id);project.docs=project.docs.filter(d=>d!==f);[...ids,f.id].forEach(closeTab);touch();anchor='';redraw()},'移除')}
function pair(l,r,force=false){
 if(!l||!r||l===r)return dialog('pair',{l,r});
 let p=!force&&project.pairs.find(p=>p.left===l&&p.right===r);
 if(!p){p={id:uid(),left:l,right:r,columns:'position',rows:'ordered',index:0};project.pairs.push(p)}
 anchor='';open(p.id)
}
function touch(){project.dirty=true}
function orig(f){return {sheets:copy(f.sheets),si:f.si,r:f.r,c:f.c,dirty:f.dirty}}
function change(f,fn){
 if(isBase(f))return notify('工程基线只读，请先创建工作副本');if(f?.draft!=null)return notify('请先应用或还原原文修改');
 if(!f||f.readonly)return notify('复杂工作簿仅预览，可另存为分隔文本');
 const snap=orig(f);f.undo.push(snap);if(f.undo.length>35||matrix(f).length>800&&f.undo.length>5)f.undo.shift();f.redo=[];
 try{fn(matrix(f));f.dirty=true;f.raw=false;f.rev=(f.rev||0)+1}catch(e){Object.assign(f,snap);f.undo.pop();return fail(e)}
 redraw()
}
function undo(f,redo=false){if(!f||isBase(f))return;if(f.draft!=null)return notify('请先应用或还原原文修改');const a=redo?f.redo:f.undo;if(!a.length)return;(redo?f.undo:f.redo).push(orig(f));Object.assign(f,a.pop());f.rev=(f.rev||0)+1;f.raw=false;jump=true;redraw()}
function write(r,i,j,v){if(i>=10000||j>=256||i<0||j<0)throw Error('超出表格范围 · 10,000 行 / 256 列');while(r.length<=i)r.push([]);while(r[i].length<j)r[i].push('');r[i][j]=v}
function setCell(f,i,j,v){if(val(matrix(f)[i]?.[j])===v)return;change(f,r=>write(r,i,j,v))}
function choose(f,r,c,scroll=false){
 f.r=Math.max(0,Math.min(r,9999));f.c=f.read.kind==='text'?0:Math.max(0,Math.min(c,255));optionsFor(f).hidden.delete(f.c);editing=null;focus=true;jump=scroll;redraw()
}
function begin(f,r,c,key){if(isBase(f))return notify('工程基线只读，请先创建工作副本');if(f.readonly)return notify('当前工作簿仅预览');f.r=r;f.c=c;editText=key??val(matrix(f)[r]?.[c]);editing={f,r,c,select:key==null};redraw()}
function commit(d,v){if(!d||d!==editing)return;editing=null;setCell(d.f,d.r,d.c,v);redraw()}
function insertion(f,op){
 if(!f)return;const row=op.includes('Row'),remove=op.startsWith('del'),end=op.startsWith('append');
 if(!row&&f.read.kind==='text')return notify('纯文本只有一列，请先切换成分隔文本');
 change(f,a=>{
 const w=Math.max(1,cols(a)),k=end?(row?a.length:w):row?f.r:f.c;
 if(row){changeRuleShape(f,k);
  if(remove){a.splice(k,1);sheet(f).head=sheet(f).head.filter(i=>i!==k+1).map(i=>i>k+1?i-1:i)}
  else{if(a.length>=10000)throw Error('最多 10,000 行');while(a.length<k)a.push([]);a.splice(k,0,Array(w).fill(''));sheet(f).head=sheet(f).head.map(i=>i>k?i+1:i)}
  f.r=Math.min(k,Math.max(0,a.length-1))
 }else{
  if(!a.length)a.push([]);if(!remove&&w>=256)throw Error('最多 256 列');
  changeRuleShape(f);
  for(const x of project.assists||[])if(x.target===f.id&&x.at>=k||x.source===f.id&&Math.max(x.from,x.note)>=k)x.paused=true;
  for(const r of a){while(r.length<k)r.push('');r.splice(k,remove?1:0,...(remove?[]:['']))}
  f.c=Math.min(k,Math.max(0,cols(a)-1))
 }jump=focus=true
 })
}
function pasted(e,f){if(isBase(f)||editing||e.target.matches('textarea,input'))return;const s=e.clipboardData.getData('text/plain');if(!s)return;e.preventDefault();
 try{const rows=splitCSV(s,f.read.kind==='text'?'':s.includes('\t')?'\t':s.includes(',')?',':'');change(f,r=>rows.forEach((row,i)=>row.forEach((x,j)=>write(r,f.r+i,f.c+j,x))));notify('已粘贴 '+rows.length+' 行 · '+cols(rows)+' 列')}catch(ex){fail(ex)}
}
function headSet(f,num){if(isBase(f))return notify("工程基线读法已锁定");sheet(f).head=num?[num]:[];f.pending=false;touch();f.r=Math.min(num,Math.max(0,matrix(f).length-1));f.rev=(f.rev||0)+1;redraw()}
function selectSheet(f,i){if(isBase(f)&&!f.pending&&!f.changed)return notify("工程基线读法已锁定");f.si=+i;railTab=planFor(f)?"command":"row";f.pending=false;f.r=f.c=0;f.rev=(f.rev||0)+1;touch();redraw()}
async function download(result){
 const v=await adapter.invoke('downloadCopy',result);
 if(!v.ok)throw Error('保存失败，请核对文件名和目标位置');
 if(!v.value)throw Error('已取消保存');if(v.value.startsWith('!error!'))throw Error(v.value.slice(7));
 notify((native?'已保存 · ':'已请求下载 · ')+v.value+'　原件未改动')
}
function pick(mode,f){link=f||null;const inp=$(mode==='folder'?'folder':'open');inp.value='';inp.multiple=!['link','archive'].includes(mode);inp.accept=mode==='link'?'.'+ext(f.path):mode==='files'?'.csv,.tsv,.xlsx,.txt':mode==='archive'?'.zip':'.aitseqproj,.zip,.csv,.tsv,.xlsx,.txt';inp.click()}
async function checkHash(f){if(f.expected&&f.bytes){const actual=await digest(f.bytes);if(actual&&actual!==f.expected)f.changed=true}}
async function load(files){if(busy||task)return;if(files.length===2&&files.every(f=>ext(f.name)==="zip")&&!link)return stageBatch(files);
 if(project.docs.some(f=>f.draft!=null))return notify('请先应用或还原原文修改');
 if(!files.length)return;busy=true;redraw();const reconnect=link;link=null;const source=files.length===1?files[0].name:files[0].webkitRelativePath?.split('/')[0]||files.length+' 份本地文件';
 try{
 const arr=await entries(files);
 if(reconnect){
  const f=loadDoc(reconnect.path,arr[0].b,reconnect.read,reconnect.id);f.expected=reconnect.sha256;await checkHash(f);
  project.docs[project.docs.indexOf(reconnect)]=f;close();open(f.id);return
 }
 if(arr.some(e=>ext(e.path)==='aitseqproj')){
  let p;try{p=unpack(arr,project.demo?[]:project.docs)}catch(error){if(arr.some(x=>supported(x.path)))return ask('无法直接打开工程',error.message+'。可忽略清单，仅导入序列文件。',()=>stageImport(arr,source),'只导入文件');throw error}await Promise.all(p.docs.map(checkHash));
  const ready=()=>{reset(p);const n=p.docs.filter(f=>f.missing).length;if(n)dialog('project',{missing:n});else notify('已打开 '+p.name+' · '+p.docs.length+' 个文件')};
  dialog('inspectProject',{project:p,arr,ready,source});return
 }
 stageImport(arr,source)

 }catch(e){fail(e)}finally{busy=false;redraw()}
}
function changeLayout(n){
 remember();overlay='';overview='';jump=!!current();const keys=Object.keys(layouts);variant=typeof n==='number'?keys[(keys.indexOf(variant)+n+keys.length)%keys.length]:n;
 const url=new URL(location.href);url.searchParams.set('variant',variant);try{history.replaceState({},'',url)}catch{}
 redraw()
}
function run(k){
 const f=now(),p=current(),d=editable();overlay='';menu=null;
 switch(k){
 case 'new':dialog('new');break;
 case 'fresh':if(modified())ask('返回开始页','当前会话有更改，继续将丢失未打包的内容。',fresh,'离开工程');else fresh();break;
 case 'files':case 'archive':case 'projectOpen':pick(k);break;
 case 'batch':showBatch();break;case 'newBatch':stageBatch();break;case 'mini':showMap=!showMap;break;
 case 'baseline':baseSettings();break;
 case 'open':pick('open');break;case 'folder':pick('folder');break;
 case 'project':dialog('project');break;case 'newProject':dialog('newProject');break;
 case 'save':if(d)dialog('export',{f:d});else dialog('project');break;
 case 'pack':dialog('project',{pack:true});break;
 case 'demo':if(modified())ask('重新载入示例工程','当前会话更改会丢失，请先打包需要保留的文件。',demo,'重新载入');else demo();break;
 case 'undo':undo(d);break;case 'redo':undo(d,true);break;
 case 'pair':{const b=p?.batch?p.left:usable(baseline())&&baseline().id,l=anchor||b||f?.id||p?.left;const r=f&&f.id!==l?f.id:p?.right!==l?p?.right:undefined;dialog('pair',{l,r});break;}
 case 'addRow':case 'delRow':case 'addCol':case 'delCol':case 'appendRow':case 'appendCol':insertion(f,k);break;
 case 'left':tree=!tree;hideActivity=!tree;if(innerWidth<850&&tree)side=false;break;case 'right':side=!side;wideDock=false;if(innerWidth<1050&&side)tree=false;break;
 case 'assistSettings':dialog('assistSettings');break;
 case 'prefs':dialog('prefs');break;
 case 'back':case 'forward':{const dir=k==='back'?-1:1;let i=cursor+dir;while(i>=0&&i<trail.length&&!doc(trail[i])&&!cmp(trail[i]))i+=dir;if(i>=0&&i<trail.length){cursor=i;switching=true;open(trail[i]);switching=false}break}
 case 'swap':if(p?.batch){pair(p.right,p.left,true);return}if(p){[p.left,p.right]=[p.right,p.left];for(const a of ['keyPairs','columnPairs'])if(p[a])p[a]=p[a].map(x=>({left:x.right,right:x.left}));p.index=0;p.sel=null;if(p.saved)touch()}break;
 case 'retain':if(p?.batch){showBatch(batchBy(p.batch));return}if(p){p.saved=!p.saved;touch();notify(p.saved?'已将对比加入工程，请保存工程清单或打包':'已从工程移除此对比关系')}break;
 case 'wrap':wrap=!wrap;break;
 case 'read':if(d)dialog('read',{f:d});break;
 case 'find':if(overview)showOverview('');findOpen=true;setTimeout(()=>{const x=$('search');x?.focus();x?.select()},0);break;
 case 'settings':if(p)dialog('align',{p});else if(f)dialog('read',{f});break;
 case 'help':case 'about':dialog(k);break;
 case 'close':closeTab(active);break;
 }
 redraw()
}
function B({i:I,t,label:t2,on,k,sel,cls='',disabled,id,children,...rest}){
 return <button type="button" className={cls+(sel?' sel':'')} id={id} aria-label={t||t2||undefined} title={t||t2||undefined} disabled={disabled} onClick={on||(()=>run(k))} {...rest}>{I&&<I/>}{t2}{children}</button>
}
function Mark({f,path=f?.path}){const x=ext(path);const I=x==='xlsx'?FileSpreadsheet:x==='txt'?FileText:x==='aitseqproj'?Boxes:FileCode2;return <I className={'mark '+x}/>}
import {WindowControls} from '@ait/ait-ui';
import {bindWindowCaption} from '@ait/ait-sdk';
import {native,windowCommand,service} from './platform';
import './desktop.css';
let quitting=false;
function requestExit(){
 if(quitting)return;
 if(modal){if(modal.type!=='confirm')notify('请先完成或取消当前对话框');return}
 const leave=()=>{quitting=true;windowCommand('close').catch(e=>{quitting=false;fail(e)})};
 if(modified()||editing)ask('关闭 AIT Sequence Studio？','还有未保存的修改或未导出的审阅记录。取消后可先保存完整工程包，并从右栏导出审阅记录。',leave,'放弃并关闭');
 else leave()
}
function DesktopControls(){
 const [max,setMax]=useState(false);
 const act=async cmd=>{if(cmd==='close'){requestExit();return 'false'}try{const x=await windowCommand(cmd);if(cmd==='max')setMax(x==='true');return x}catch(e){notify(e.message);return 'false'}};
 useEffect(()=>{if(!native)return;const header=by('.meridianTitle');
  const dispose=bindWindowCaption(header,act,setMax);window.addEventListener('studio-close',requestExit);
  return ()=>{dispose();window.removeEventListener('studio-close',requestExit)}
 },[]);
 return native?<div className="ait-window-buttons" data-no-drag=""><WindowControls invoke={act} maximized={max}/></div>:null
}
const unsavedFile=f=>!!f?.dirty&&(f.exportedRev===undefined||f.exportedRev!==f.rev);
// Commit the current editor before dispatching a workspace shortcut. IME and dialogs own their keystrokes.
window.addEventListener('keydown',e=>{
 if(e.isComposing||e.defaultPrevented)return;
 const ctrl=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
 if(native&&(k==='f5'||ctrl&&['r','l'].includes(k))){e.preventDefault();return}
 if(modal||!ctrl||e.altKey)return;
 if(e.target.closest?.('.toolDock')&&['t','w'].includes(k))return;
 const scoped=e.target.closest?.('#grid,.formula');
 const command=k==='w'?'close':k==='tab'?'cycle':k==='s'&&scoped?(e.shiftKey?'project':'save'):null;
 if(!command)return;
 e.preventDefault();e.stopPropagation();
 if(scoped&&e.target.matches('input,textarea'))e.target.blur();
 if(command==='cycle'){
    if(!tabs.length)return;
    const i=tabs.indexOf(active);open(tabs[(i+(e.shiftKey?-1:1)+tabs.length)%tabs.length])
 }else if(command!=='close'||active)run(command)
},true);
import {StudioMenus} from './StudioMenus';
function filterInTree(){
 pickSection('files',true);requestAnimationFrame(()=>{$('fileFilter')?.focus();$('fileFilter')?.select()})
}
function addDockPage(){
 if(!active||overview)return;
 side=true;if(innerWidth<1030)tree=false;
 launchTool(dockFor(current(),now()),'blank')
}
function Top(){
 const f=now(),d=editable(),p=current();
 const lockedGrid=!f||locked(f)||!!f.raw,noDock=!active||!!overview;
 const saved=project.pairs.filter(q=>q.saved&&!q.batch).map(q=>[tabLabel(q),()=>open(q.id),GitCompareArrows]);
 const menus={
 '文件':[
  ['新建文件…','new',FilePlus2],['打开文件或工程…','open',FolderOpen],
  ['导入到工程',[['导入文件…','files',Files],['导入压缩包…','archive',FileArchive],['打开文件夹…','folder',FolderInput]],FolderInput],
  null,['另存文件副本…','save',Download,!d],['保存工程…','project',SaveAll],
  null,['关闭标签','close',X,!active,'Ctrl+W'],['返回开始页','fresh',BookOpen],...(native?[[ '退出',requestExit,X,false,'Alt+F4']]:[])],
 '编辑':[
  ['撤销','undo',Undo2,locked(d)||!d?.undo.length],['重做','redo',Redo2,locked(d)||!d?.redo.length],
  null,['行和列',[['在上方插入行','addRow',Rows3],['在末尾添加行','appendRow',Plus],['删除当前行','delRow',Minus],null,['在左侧插入列','addCol',Columns3,f?.read?.kind==='text'],['在末尾添加列','appendCol',Plus,f?.read?.kind==='text'],['删除当前列','delCol',Minus,f?.read?.kind==='text']],Table2,lockedGrid],
  null,['查找','find',Search,!active],['在工程中搜索',()=>pickSection('search',true),FileSearch2,false,'Ctrl+Shift+F'],
  ['筛选文件名或路径',filterInTree,ListFilter,false,'Ctrl+Shift+E']],
 '序列':[
  ['选择指令与参数…',()=>openCommand(f),BookOpenText,lockedGrid],['检查序列…',()=>openChecks(f,!planFor(f)),ClipboardCheck,!f],
  null,['指令表映射…',()=>configureRule(f),TableProperties,!f],
  ['补全词条',[['指令补全设置…',()=>configure(f),BookMarked],['核对指令来源…',()=>configure(f,true),ListChecks]],BookMarked,!f],
  ['补全与语言服务…','assistSettings',Sparkles]],
 '工程':[
  ['新建工程…','newProject',FolderPlus],['设置工程基线…','baseline',Flag],
  ['打包工程…','pack',Package],null,['重新载入示例','demo',RefreshCw]],
 '对比':[
  ['选择两个文件…','pair',GitCompareArrows],['与工程基线对比',()=>compareTo(f),Flag,!f||!baseCount()||isBase(f)],
  ['选择当前文件为左侧',()=>{anchor=f.id;pickSection('files',true);notify('点击文件树中的另一份文件开始对比')},ArrowRight,!f],
  null,['新建版本对比…','newBatch',FolderSync],['批量对比与文件对应…','batch',ListTree,!batchNow()],
  null,['行列对齐方式…','settings',SlidersHorizontal,!p],['交换左右','swap',ArrowLeftRight,!p],
  ...(!p?.batch?[[p?.saved?'取消保留对比':'保留对比','retain',SaveAll,!p]]:[]),
  ...(saved.length?[[ '已保存的对比',saved,History]]:[])],
 '视图':[
  ['命令面板…',()=>togglePop('commands'),Command,false,'Ctrl+Shift+P'],
  ['工作区布局…',()=>togglePop('space'),LayoutPanelLeft],
  ['侧栏',[['工程侧栏','left',tree?Check:PanelLeft],['右侧工具栏','right',side&&!noDock?Check:PanelRight,noDock],['新建右栏标签页',addDockPage,Plus,noDock],null,['工作台侧栏',()=>flipRail('work'),railMode==='work'?Check:PanelLeft],['纯文件树',()=>flipRail('tree'),railMode==='tree'?Check:FolderTree]],PanelLeft],
  null,['对比布局',[...Object.entries(layouts).map(([k,l],i)=>[l,()=>changeLayout(k),variant===k?Check:Columns3,false,'Alt+'+(i+1)]),
  null,['瀑布浏览',()=>showOverview('water'),GalleryVerticalEnd,!batchNow()],['版本矩阵',()=>showOverview('matrix'),Grid2X2,!batchNow()]],Columns3],
  ['显示选项…',()=>togglePop('display'),Eye,!active],['差异缩略图','mini',showMap?Check:MapIcon,!p],['自动换行','wrap',wrap?Check:WrapText],
  null,['软件设置…','prefs',Settings2]],
 '转到':[
  ['快速打开…',()=>togglePop('open'),Search,false,'Ctrl+P'],['转到行…',()=>togglePop('line'),Target,noDock,'Ctrl+G'],
  null,['后退','back',ChevronLeft,cursor<=0],['前进','forward',ChevronRight,cursor>=trail.length-1],
  null,['下一处差异',()=>goDiff(p,getDiff(p),1),ArrowDown,!p||!!overview,'F7'],['上一处差异',()=>goDiff(p,getDiff(p),-1),ArrowUp,!p||!!overview,'Shift+F7']],
 '帮助':[['快速上手','help',BookOpen],['关于 AIT Sequence Studio','about',Info]]
 };
 const actions={},commands=[],shortcuts={new:'Ctrl+N',open:'Ctrl+O',save:'Ctrl+S',project:'Ctrl+Shift+S',undo:'Ctrl+Z',redo:'Ctrl+Y',find:'Ctrl+F',left:'Ctrl+B',right:'Ctrl+I',prefs:'Ctrl+,'};
 function build(list,prefix){
   return list.flatMap((item,i)=>{
     if(!item)return [];
     const [label,fn,I,disabled,hint]=item,id=typeof fn==='string'?fn:prefix+'_'+i;
     const c={id,label,disabled:!!disabled,icon:I?<I/>:null,shortcut:shortcuts[id],hint:hint||shortcuts[id],className:i&&list[i-1]===null?'section11':undefined};
     if(Array.isArray(fn))c.items=build(fn,id);
     else{actions[id]=fn;commands.push(c)}
     return [c]
   })
 }
 const model=Object.entries(menus).map(([label,list],g)=>({id:'g'+g,label,commands:build(list,'m'+g)}));
 const dispatch=id=>typeof actions[id]==='function'?actions[id]():run(id);

 useCommandShortcuts({commands,onCommand:dispatch,enabled:!modal,shortcuts:Object.entries(shortcuts).map(([id,key])=>({id,ctrl:true,shift:key.includes('Shift'),key:key.at(-1).toLowerCase()})),shouldHandle:(_,e)=>!e.isComposing&&!e.target.closest('textarea,input,select,[contenteditable]')});
 return <><TitleBar className="meridianTitle" leading={<>
  <B i={PanelLeft} t="切换工程侧栏" k="left" aria-expanded={tree} /><B i={ChevronLeft} t="后退" k="back" disabled={cursor<=0}/><B i={ChevronRight} t="前进" k="forward" disabled={cursor>=trail.length-1}/>
  <StudioMenus menus={model} onCommand={dispatch}/></>}
  title={<B cls="projectChoice" t="快速打开 · Ctrl+P" on={()=>togglePop('open')}><Search/><span>{project.name}{!project.loose&&".aitseqproj"}{project.dirty?' *':''}</span>{project.demo&&<small>示例</small>}</B>}
  actions={<><B i={Save} t="保存工程" k="project"/><B i={LayoutPanelLeft} t="工作区布局" on={()=>togglePop('space')} sel={!!savedLayout}/><B i={PanelRight} id="right" sel={!!active&&side} disabled={!active||!!overview} t="切换右栏" k="right" aria-expanded={!!active&&side}/><B i={Settings2} t="软件设置" k="prefs"/><DesktopControls/></>}/></>

}
function groupName(p){const l=stem(doc(p.left).path),r=stem(doc(p.right).path);return l===r?l:l+' ↔ '+r}
function pairName(p){return fmt(doc(p.left))+' ↔ '+fmt(doc(p.right))}

function OpenTabs(){
 const p=current(),f=now();
 return <div className="opened">{overview?<><B i={ArrowLeft} t="返回当前文件" on={()=>showOverview('')}/><strong>{overview==='water'?'瀑布浏览':'版本矩阵'}</strong><i/></>:<>{resumeView&&<B i={ArrowLeft} cls="resume8" t="返回多文件视图" on={()=>showOverview(resumeView)}>{resumeView==='water'?'瀑布':'矩阵'}</B>}{route==='batch'&&<B cls="batchTab" i={GitCompareArrows} sel on={()=>showBatch()}>文件对应</B>}<DockTabs items={tabs.map(k=>{const x=doc(k),c=cmp(k);return {id:k,title:x?label(x)+(unsavedFile(x)?' •':''):'⇄ '+(label(doc(c.left))===label(doc(c.right))?label(doc(c.left)):groupName(c))+(c.batch&&batches().length>1?' · '+version(doc(c.right),c):'')}})} active={active} onSelect={open} onClose={closeTab} onAdd={()=>run('new')} addLabel="新建文件" closeLabel="关闭"/></>}
 <StudioActions p={p} f={f}/></div>
}

function replaceWidth(k,n){gridWidths[k]=n;redraw()}
function Heading({id,n,children,min=52}){
 return <><span className="colLabel">{children}</span><ColumnResizeHandle label={'调整 '+id+' 列宽'} title="拖动调整，双击恢复" width={n} limits={{min,max:640}} onChange={w=>replaceWidth(id,w)} onReset={()=>replaceWidth(id,undefined)}/></>
}
function useWidth(){
 const ref=useRef(),[width,set]=useState(0);
 useLayoutEffect(()=>{const node=ref.current;if(!node)return;const measure=()=>set(node.clientWidth);measure();const ro=new ResizeObserver(measure);ro.observe(node);return()=>ro.disconnect()},[]);
 return [ref,width]
}
function SearchBox({f,p}){
 const matches=[];if(find&&f)matrix(f).forEach((r,i)=>r.forEach((x,j)=>{if(val(x).toLowerCase().includes(find.toLowerCase()))matches.push([i,j])}));
 const next=()=>{if(matches.length){const m=matches.find(([i,j])=>i>f.r||i===f.r&&j>f.c)||matches[0];choose(f,...m,true)}};
 return <input id="search" type="search" value={find} className="search" placeholder={f?'查找单元格':'查找内容'} onChange={e=>{find=e.target.value;if(p){p.page=0;jump=true}redraw()}} title={f?'输入后回车查找下一格':'筛选左右文件内容'} onKeyDown={e=>{if(e.key==='Enter'){if(p){const d=getDiff(p),l=visible(p,d),t=l.find(x=>x.idx>(p.sel??-1))||l[0];if(t)jumpTo(p,d,t)}else next();}if(e.key==='Escape'){find='';findOpen=false;jump=true;redraw()}}}/>
}
function Flags({f}){
 if(!f.pending&&!f.changed&&!sheet(f).warning&&!f.readonly&&!f.dirty&&count(f)>0)return null;
 const s=f.changed?'文件摘要发生变化，请确认是否继续。':f.pending?'检测到多张表，当前为预览。请确认工作表。':sheet(f).warning|| (f.readonly?'含公式、合并区域或特殊值，仅供预览。':!count(f)?'当前范围没有数据行，可检查工作表或表头。':f.read.kind==='xlsx'?'已编辑 · 另存 XLSX 会重建数据副本，不保留原样式。':'');
 return s?<div className="alert"><AlertCircle/>{s}<i/>{(f.changed||f.pending)?<B label="确认当前内容" on={()=>{f.changed=f.pending=false;touch();redraw()}}/>:<B label="读取设置" k="settings"/>}</div>:null
}
function Page({total,index,set}){const n=Math.ceil(total/100);return n>1?<div className="pager"><B i={ChevronLeft} t="上一页" disabled={!index} on={()=>set(index-1)}/>{index+1} / {n}<B i={ChevronRight} t="下一页" disabled={index+1>=n} on={()=>set(index+1)}/></div>:null}
function gridKey(e,f){
 if(editing||e.defaultPrevented||e.target.matches('input,textarea')||e.nativeEvent.isComposing)return;
 let x=f.r,y=f.c;
 if((e.ctrlKey||e.metaKey)&&[' ','j','J'].includes(e.key)){e.preventDefault();{begin(f,x,y);setTimeout(()=>by('textarea[aria-label="编辑单元格"]')?.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,ctrlKey:true,key:'j'})),40)}return}if(e.ctrlKey||e.metaKey){if(['Home','End'].includes(e.key)){e.preventDefault();const last=e.key==='End';choose(f,last?Math.max(0,matrix(f).length-1):0,last?Math.max(0,cols(matrix(f))-1):0,true);return}if(e.key.toLowerCase()==='c'){e.preventDefault();navigator.clipboard?.writeText(val(matrix(f)[x]?.[y])).catch(()=>notify('双击单元格后可手动复制'))}return}
 switch(e.key){
  case 'ArrowLeft':do{y--}while(y>=0&&optionsFor(f).hidden.has(y));if(y<0)y=f.c;break;case 'ArrowRight':do{y++}while(y<256&&optionsFor(f).hidden.has(y));break;case 'ArrowDown':x++;break;case 'ArrowUp':x--;break;
  case 'Home':y=0;break;case 'End':y=Math.max(0,(matrix(f)[x]||[]).length-1);break;case 'PageUp':x-=Math.max(1,Math.floor((by('.editgrid')?.clientHeight||500)/37)-1);break;case 'PageDown':x+=Math.max(1,Math.floor((by('.editgrid')?.clientHeight||500)/37)-1);break;case 'Tab':y+=e.shiftKey?-1:1;break;case 'F2':case 'Enter':e.preventDefault();return begin(f,x,y);
  case 'Delete':case 'Backspace':e.preventDefault();return setCell(f,x,y,'');
  default:if(e.key.length===1&&!e.altKey){e.preventDefault();begin(f,x,y,e.key)}return
 }e.preventDefault();choose(f,x,y,true)
}

function Editor({f}){
 const res=resultOf(f);
 const a=matrix(f),r=f.r,c=f.c,pg=Math.floor(r/100),text=f.read.kind==='text',h=header(f);
 const n=Math.min(10000,Math.max(24,a.length+6,r+1)),w=Math.min(256,text?1:Math.max(7,cols(a)+1,c+1)),cur=val(a[r]?.[c]),[region,width]=useWidth();
 const maxCell=Math.max(110,Math.floor((width-60)/w));
 function context(e,i,j){e.preventDefault();choose(f,i,j);showList([['第 '+(i+1)+' 行设为表头',()=>headSet(f,i+1),TextCursorInput,text||!a[i]],['取消表头',()=>headSet(f,0),X,!h],['在上方插入行','addRow',Rows3],['在左侧插入列','addCol',Columns3,text],['删除这一行','delRow',Trash2],['删除这一列','delCol',Trash2,text]],e)}
 const columns=[{id:'index',width:44,minWidth:32,header:'#',rowHeader:true,renderCell:i=>i+1},...letters(w).filter(j=>!optionsFor(f).hidden.has(j)||j===c).map(j=>{
 const id=f.id+'.'+col(j),size=gridWidths[id]??(text?Math.max(width-64,380):Math.max(maxCell,Math.min(240,...a.slice(0,50).map(row=>30+Array.from(val(row[j])).reduce((s,t)=>s+(t.charCodeAt(0)>255?14:8),0)))));
 return {id,j,width:size,wrap,header:<Heading n={size} id={id}><button onClick={()=>choose(f,r,j)} onContextMenu={e=>context(e,r,j)}>{col(j)}</button></Heading>,renderCell:i=>{
  const v=val(a[i]?.[j]),d=i===r&&j===c&&editing;
  return d?<CompletionInput f={f} i={i} j={j}><textarea autoFocus rows={1} aria-label="编辑单元格" defaultValue={editText} onFocus={e=>d.select?e.target.select():e.target.setSelectionRange(editText.length,editText.length)} onBlur={e=>commit(d,e.target.value)} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Escape'){e.preventDefault();choose(f,i,j);return}if(e.key==='Tab'||e.key==='Enter'&&!e.altKey&&!e.shiftKey){e.preventDefault();commit(d,e.target.value);choose(f,i+(e.key==='Enter'?1:0),j+(e.key==='Tab'?e.shiftKey?-1:1:0),true)}}}/></CompletionInput>:v
 }}
 })];
 const cell=(i,o)=>{
 const j=o.j??0,here=i===r&&j===c&&o.j!=null,v=val(a[i]?.[j]);
 const issue=res?.marks.get(i+'/'+j);return {title:issue?issue.why+' · '+issue.want:v,className:issue&&o.j!=null?'ruleCell '+issue.level:o.j==null?'number':find&&v.toLowerCase().includes(find.toLowerCase())?'match':'',
 'data-cell':o.j==null?undefined:col(j)+(i+1),'data-focus':here||undefined,
 onClick:()=>{if(!(here&&editing))choose(f,i,j)},onDoubleClick:()=>begin(f,i,j),onContextMenu:e=>context(e,i,j)}
 };
 const ctx=[{id:'addRow',label:'插入行',icon:<Plus/>,disabled:locked(f),className:'primary'},{id:'addCol',label:'插入列',disabled:text||locked(f)},{id:'wrap',label:'换行',pressed:wrap}];
 return <>

 <div className="paper">
 {res&&<RuleBar f={f} res={res}/>}

 <Flags f={f}/>
 {f.raw?<Raw key={f.rev} f={f}/>:<div className="sheetarea" id="grid" ref={region} tabIndex={0} onKeyDown={e=>gridKey(e,f)} onPaste={e=>pasted(e,f)}>
 <div className="formula"><strong>{col(c)}{r+1}</strong><TextCursorInput/><CompletionInput f={f} i={r} j={c} key={[r,c,f.rev,f.si].join("/")}><input key={[r,c,f.rev,f.si].join('/')} aria-label="单元格内容" placeholder="输入内容，或从 Excel 粘贴多行多列" readOnly={locked(f)} defaultValue={cur} onPaste={e=>{const s=e.clipboardData.getData('text/plain');if(/[\t\r\n]/.test(s)){e.preventDefault();pasted({clipboardData:e.clipboardData,target:$('grid'),preventDefault(){}},f)}}} onBlur={e=>setCell(f,r,c,e.target.value)} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Enter'){e.target.blur();choose(f,r+1,c,true)}if(e.key==='Escape'){e.target.value=cur;e.target.blur()}}}/></CompletionInput><B i={Check} t="确认输入" on={()=>choose(f,r,c)}/></div>
 <WindowGrid target={r} rows={letters(n)} columns={columns} getRowKey={i=>i} getCellProps={cell} getRowProps={i=>({className:sheet(f).head.includes(i+1)?'headerRow':i+1<h?'pre':i===r?'picked':''})} ariaLabel="自由序列网格" className="editgrid"/>
 {f.sheets.length>1&&<div className="sheets">{f.sheets.map((s,i)=><B key={i} i={Table2} sel={f.si===i} label={s.name} t={s.name+' · '+s.rows.length+' 行'} on={()=>selectSheet(f,i)}/>)}</div>}</div>}
 </div></>
}
function Raw({f}){
 const origText=!f.dirty&&f.bytes?decode(f.bytes,f.read.encoding):joinCSV(matrix(f),f.read);
 const [v,set]=useState(f.draft??origText);
 return <><textarea readOnly={locked(f)} className="raw" spellCheck={false} value={v} onChange={e=>{f.draft=e.target.value===origText?null:e.target.value;set(e.target.value)}}/>{locked(f)?<div className="sheets">只读预览</div>:<div className="sheets"><span>原文编辑 · 应用后同步到网格</span><i/><B label="还原" on={()=>{f.draft=null;set(origText)}}/><B cls="primary" label="应用到表格" on={()=>{try{const a=splitCSV(v,f.read.delimiter,f.read.quote);if(a.length>10000)throw Error('超过 10,000 行');f.draft=null;change(f,()=>{if(cols(a)!==cols(matrix(f))||JSON.stringify(a[0])!==JSON.stringify(matrix(f)[0]))changeRuleShape(f);sheet(f).rows=a;f.r=f.c=0});f.read.end=/[\r\n]$/.test(v);f.raw=false;redraw()}catch(e){fail(e)}}}/></div>}</>
}
function keep(p,d,it,cell=false){
 if(!it||d.problem||locked(d.b)||d.partial)return;
 const m=d.map[p.cell],b=d.b;
 if(cell&&(!m||it.x<0||it.y<0||m.includes(-1)))return;
 const go=()=>{const prior=b.rev,saveEvent=captureAdoption(p,d,it,cell);change(b,rows=>{
  if(it.x<0)rows.splice(it.y,1);
  else if(it.y<0){const r=[];for(const [i,j] of d.map)r[j]=it.left[i]??'';const next=d.items.slice(it.idx+1).find(t=>t.y>=0);rows.splice(next?.y??rows.length,0,r)}
  else for(const [i,j] of cell?[m]:d.map)write(rows,it.y,j,it.left[i]??'')
 });if(b.rev===prior)return;saveEvent();p.index=0;p.sel=null;p.page=0;notify('已修改右侧会话副本 · 可撤销')};
 if(it.x<0)ask('移除右侧新增行','仅在右侧编辑缓冲区中删除第 '+(it.y+1)+' 行，可撤销。',go,'删除此行');else go()
}
function pickDiff(p,d,it,cell){p.sel=it?.idx;p.cell=cell??it?.changed[0]??0;if(it?.type)p.index=d.changes.indexOf(it);redraw()}
function visible(p,d){
 const x=optionsFor(p),k=x.filter,keep=new Set();
 if(k==='context')for(const t of d.changes)for(let i=t.idx-3;i<=t.idx+3;i++)keep.add(i);
 return (k==='all'?d.items:k==='changes'?d.changes:k==='context'?d.items.filter(t=>keep.has(t.idx)||x.expanded.has(t.idx)):d.items.filter(t=>t.type===+k)).filter(it=>!find||[...(it.left||[]),...(it.right||[])].some(v=>val(v).toLowerCase().includes(find.toLowerCase())))
}
function selected(p,d){const list=visible(p,d);return list.find(t=>t.idx===p.sel)||list.filter(x=>x.type)[p.index]||list.find(x=>x.type)||list[0]}
function goDiff(p,d,n){const changes=visible(p,d).filter(t=>t.type);if(!changes.length)return;const cur=selected(p,d)?.idx??-1,target=n>0?changes.find(t=>t.idx>cur)||changes[0]:[...changes].reverse().find(t=>t.idx<cur)||changes.at(-1);jumpTo(p,d,target)}
const names=['一致','修改','新增','移除'],signs=['','±','+','−'];

function selection(p,d){
 const list=visible(p,d),it=selected(p,d);
 const j=it?.changed.includes(p.cell)?p.cell:it?.changed[0]??p.cell??0;
 const [l,r]=d.map[j]||[-1,-1],entire=it?.x<0||it?.y<0;
 return {it,j,l,r,entire,list,possible:!!it?.type&&!d.problem&&!d.partial&&!locked(d.b)&&(entire||!!it.changed.length)}
}
function jumpTo(p,d,t,k){
 if(!visible(p,d).includes(t)){find='';p.only=false;optionsFor(p).filter="all"}
 pickDiff(p,d,t,k);p.page=Math.floor(visible(p,d).indexOf(t)/100);jump=true;redraw()
}
function adopt(p,d){const {it,j,entire,possible}=selection(p,d);if(!possible)return;p.cell=j;keep(p,d,it,!entire)}
function applyName(it){return it?.x<0?'移除右行':it?.y<0?'补入右行':'采用左值'}

function SideBySide({p,d,rows,it,j,measure,merge,stack}){
 const {a,b,map,la,lb}=d,units=merge||stack?1:2,space=Math.max(0,measure-(stack?36:merge?60:100)-2);
 const weights=map.map(([l,r])=>Math.max(4,Math.min(12,...[la[l],lb[r],...d.items.slice(0,24).flatMap(q=>[q.left?.[l],q.right?.[r]])].map(v=>Array.from(val(v)).reduce((n,c)=>n+(c.charCodeAt(0)>255?1:.56),0))))+2.4);
 const sum=weights.reduce((a,b,k)=>a+(optionsFor(p).hidden.has(k)?0:b),0),min=Math.max(54,Math.min(74,Math.floor(space/Math.max(1,map.length)/units*.88)));
 const columns=[];
 const numbered=right=>({id:right?'right':'left',rowHeader:true,width:merge?60:36,minWidth:32,header:merge?'源行':'行',renderCell:v=>{
  const t=v.t,rev=merge?v.right:right,index=rev?t.y:t.x;
  return index===-1?'':<span>{merge?(t.type?(rev?'右 ':'左 '):'双 '):''}{index+1}</span>
 }});
 function sideCols(right){
  const h=right?lb:la;
  columns.push(numbered(right));
  for(const [k,pair] of map.entries()){if(optionsFor(p).hidden.has(k))continue;
   const i=pair[+right],s=h[i],n=i<0?'未配对':s?(h.filter(x=>x===s).length>1?s+' '+col(i):s):col(i),id=p.id+'.'+variant+'.'+k;
   const size=gridWidths[id]??Math.max(min,Math.floor(space*weights[k]/sum/units));
   columns.push({id:id+String(right),k,right,width:size,minWidth:52,wrap,header:<Heading n={size} id={id}><span title={n}>{n}</span></Heading>,
    renderCell:v=>{
     const t=v.t,rev=merge?v.right:right,index=pair[+rev],arr=rev?t.right:t.left,x=arr?.[index];
     if(!arr||index<0)return null;
     const changed=t.changed.includes(k);
     return <span className={changed?'value '+(rev?'new':'old'):''}>{val(x)|| (changed?'空':'')}{changed&&val(t.left?.[pair[0]])===val(t.right?.[pair[1]])&&pair[0]>=0&&pair[1]>=0&&<small>{typeof x==='string'?' 文':' 数'}</small>}</span>
    }})
  }
 }
 sideCols(stack==="bottom8");if(!merge&&!stack){
  columns.push({id:'gutter',width:28,minWidth:24,header:'',renderCell:({t})=>t.type?<button title={t.x<0?'从右侧移除该行':'将左侧整行采用到右侧'} type="button" onClick={e=>{e.stopPropagation();keep(p,d,t)}} disabled={!!d.problem||locked(d.b)||d.partial}>{t.x<0?<Minus/>:<ArrowRight/>}</button>:null});sideCols(true)
 }
 const items=compareRows(p,d,rows,merge);
 function props(v,c){
  const {t}=v,rev=merge?v.right:c.right;
  if(c.k==null)return {className:c.id==='gutter'?'gutter':'number tone'+t.type};
  const k=c.k,idx=map[k][+rev],index=rev?t.y:t.x,arr=rev?t.right:t.left,f=rev?b:a;
  return {title:idx<0?'未配对':val(arr?.[idx]),className:!arr?'absent':idx<0?'unpaired':it===t&&j===k?'chosen':'',
  onClick:e=>{e.stopPropagation();pickDiff(p,d,t,k)},onDoubleClick:()=>{if(index>=0&&idx>=0){open(f.id);choose(f,index,idx,true)}},
  onContextMenu:e=>{e.preventDefault();pickDiff(p,d,t,k);showList([['定位到源文件',()=>{open(f.id);choose(f,index,idx,true)},FileSpreadsheet,idx<0||index<0],['采用左侧字段',()=>adopt(p,d),ArrowRight,!t.changed.includes(k)||!!d.problem||d.partial||locked(d.b)],['行列对齐…','settings',SlidersHorizontal]],e)}}
 }
 return <WindowGrid target={items.findIndex(v=>v.t===it)} rows={items} columns={columns} className={'diffgrid '+(stack||'')+(merge?' merged8':'')} ariaLabel={merge?'合并行对比':'左右文件对比'} getRowKey={v=>v.t.idx+':'+v.right} getCellProps={props}
 getRowProps={({t})=>({'data-maprow':t.idx,'data-focus':it===t||undefined,'data-diff':t.type,className:it===t?'picked':'',onClick:()=>pickDiff(p,d,t)})}/>
}
function FieldCompare({p,d,it}){
 if(!it)return null;
 const fields=d.map.map(([l,r],k)=>({l,r,k})).filter(t=>!optionsFor(p).hidden.has(t.k)),columns=[
 {id:'field',header:'字段',width:165,renderCell:t=>cellLabel(d.la,t.l)},
 {id:'l',header:'左侧 · 参考',width:210,wrap:true,renderCell:t=><span className={it.changed.includes(t.k)?'value old':''}>{val(it.left?.[t.l])||'—'}</span>},
 {id:'r',header:'右侧 · 目标',width:210,wrap:true,renderCell:t=><span className={it.changed.includes(t.k)?'value new':''}>{val(it.right?.[t.r])||'—'}</span>},
 {id:'act',header:'字段操作',width:104,renderCell:t=>it.changed.includes(t.k)&&it.left&&it.right?<B label="采用左值" disabled={d.partial||!!d.problem||locked(d.b)} on={()=>{p.cell=t.k;keep(p,d,it,true)}}/>:'—'}
 ];
 return <><div className="fieldjump"><B i={ChevronLeft} t="前一行" disabled={!it.idx} on={()=>jumpTo(p,d,d.items[it.idx-1])}/><span>左 {it.x<0?'—':it.x+1} 行　·　右 {it.y<0?'—':it.y+1} 行</span><B i={ChevronRight} t="后一行" disabled={it.idx>=d.items.length-1} on={()=>jumpTo(p,d,d.items[it.idx+1])}/></div><DataGrid className="fieldgrid" ariaLabel="逐字段对比" columns={columns} rows={fields} getRowKey={t=>t.k} getRowProps={t=>({onClick:()=>pickDiff(p,d,it,t.k),className:p.cell===t.k?'picked':''})}/></>
}
function Compare({p,d}){
 const {it,j,list,possible}=selection(p,d),{a,b,items,changes,counts}=d,[region,measure]=useWidth();
 const rows=list;return <><div className="paper"><div className="sources">{source8(a,p)}{source8(b,p)}</div>

 {isBase(b)&&<div className="alert"><LockKeyhole/>右侧是工程基线，无法写入。<i/><B label="将基线换到左侧" k="swap"/></div>}

 {(d.problem||d.structural||sheet(a).warning||sheet(b).warning)?<div className="alert"><AlertCircle/>{d.problem||[sheet(a).warning,sheet(b).warning,d.structural?d.structural+' 列结构不同'+(d.partial?' · 存在未配对列':''):''].filter(Boolean).join(' · ')}<i/><B label="调整对齐" k="settings"/></div>:null}
 <div className="mapLayout"> <div className="compareRegion" id="compare" ref={region}>
 {variant==='C'?<FieldCompare p={p} d={d} it={it}/>:variant==='D'?['top8','bottom8'].map((s,i)=><React.Fragment key={s}><div className="stackCap8">{source8(i?b:a,p)}</div><SideBySide p={p} d={d} rows={rows} it={it} j={j} measure={measure} stack={s}/></React.Fragment>):<SideBySide p={p} d={d} rows={rows} it={it} j={j} measure={measure} merge={variant==='B'}/>}
 {!list.length&&<div className="zero"><Info/>{find?'没有匹配的行':d.problem|| (d.structural?'仍有列结构不同':'没有未处理的数据行差异')}<B label="查看全部" on={()=>{find='';filterRows(p,'all')}}/></div>}
 </div>{showMap&&items.length>0&&<DiffMap p={p} d={d} it={it}/>}</div>

 </div></>
}
const sepLabels={',':'逗号  ,','\t':'制表符  Tab',';':'分号  ;','|':'竖线  |','':'纯文本 · 不分列'};
const sepName=s=>sepLabels[s]||s;
function Field({label,children,wide}){return <label className={'field '+(wide?'ait-settings-wide':'')}><span>{label}</span>{children}</label>}
import versions from './libraries.json';
import appMeta from '../package.json';
function ProductAbout(){
 const [more,show]=useState(false),[msg,message]=useState(''),[runtime,setRuntime]=useState(native?'Windows · WebView2':'网页预览');
 const collection='https://github.com/OpenAstronautics/AITSoftwareCollection';
 useEffect(()=>{if(native)service('desktop_info').then(v=>{if(v)setRuntime(v)}).catch(()=>{})},[]);
 async function visit(e){
   if(!native)return;
   e.preventDefault();
   try{await service('open_collection')}
   catch{message('无法启动浏览器，请复制项目地址。')}
 }
 const lib=k=>{const x=versions.packages[k];return x.name+' '+x.version+' · '+x.commit.slice(0,7)};
 const facts=[['运行环境',runtime],['界面设计','AIT Meridian · 子午线'],['桌面组件',lib('ait-ui')],['平台适配',lib('ait-sdk')],['工程格式','.aitseqproj · v1–v4 草案'],['第三方许可','软件目录 THIRD-PARTY.txt']];
 if(more)return <section className="meridian-meta"><B cls="about-back" i={ChevronLeft} on={()=>show(false)}>返回关于</B>
  <AboutPanel name="AIT Sequence Studio" version={appMeta.version} edition="桌面预览版 · Windows x64" facts={facts} copy={s=>navigator.clipboard.writeText(s)} close={close}/>
 </section>;
 return <section className="meridian-about">
  <div className="product-id"><img width="84" height="84" src={family} alt=""/><h1>AIT Sequence Studio</h1><div className="version-number">v{appMeta.version}</div></div>
  <div className="product-links"><span>GitHub · AIT Software Collection</span><a href={collection} target="_blank" rel="noopener noreferrer" onClick={visit}>{collection} ↗</a>
    <span>发行版本</span><strong>Windows x64 · 桌面预览版</strong>{msg&&<small role="status">{msg}</small>}
  </div>
  <div className="about-actions"><B on={()=>show(true)}>详细信息<ChevronRight/></B></div>
 </section>
}
function Opt({v,set,list,aria}){return <select value={v} aria-label={aria} onChange={e=>set(e.target.value)}>{(Array.isArray(list)?list.map(s=>[s,s]):Object.entries(list)).map(([k,n])=><option value={k} key={k}>{n}</option>)}</select>}
function Dialog({m}){
 const {type,f,p}=m,files=project.docs.filter(x=>!x.missing),initialL=m.l||(usable(baseline())&&baseline().id)||files[0]?.id,initialR=m.r||files.find(x=>x.id!==initialL)?.id;
 const ref=useRef(),a=p&&doc(p.left),b=p&&doc(p.right);
 const [v,set]=useState(()=>{
 const t=f?ext(f.path):'xlsx',read=f?.read||{},head=f&&!f.missing?header(f):0;
 return {choice:m.choice||'',dir:'',merge:false,preview:0,newRail:railMode,keepFiles:!!(project.loose&&project.docs.length),name:type==='newProject'?'新工程':type==='new'?'未命名':type==='rename'?f.path:type==='export'?stem(f.path):project.loose?'新工程':project.name,
  format:t,encoding:m.encoding||read.encoding||'UTF-8',delimiter:read.delimiter??(t==='tsv'?'\t':t==='txt'?'':','),bom:m.encoding?m.encoding.startsWith('UTF-16'):!!read.bom,newline:read.newline==='mixed'?'CRLF':read.newline||'CRLF',head,si:f?.si||0,
  rows:p?.rows,columns:p?.columns,keys:p?.keyPairs||[{left:1,right:1}],map:p?.columnPairs||a&&labels(a).map((x,i)=>({left:i+1,right:i<cols(matrix(b))?i+1:0})),
  l:initialL,r:initialR,pack:m.pack??(baseCount()>0||batches().length>0||project.docs.some(x=>x.dirty)),original:!m.encoding&&!f?.dirty,started:false}
 });
 const update=o=>{err='';set(prev=>({...prev,...o}))};
 useEffect(()=>{ref.current.showModal();const el=ref.current.querySelector('[data-start]');el?.focus();el?.select?.();return()=>ref.current?.close()},[]);
 let title='',body,submit,btn='确定',extra,large=false;
 const nameField=(l='文件名')=><Field label={l} wide><input data-start="" value={v.name} onChange={e=>update({name:e.target.value})}/></Field>;
 const eField=<Field label="字符编码"><Opt aria="字符编码" v={v.encoding} list={encs} set={encoding=>update({encoding,bom:encoding.startsWith('UTF-16'),original:false})}/></Field>;
 const sField=<Field label="分隔方式"><Opt aria="分隔方式" v={v.delimiter} list={sepLabels} set={delimiter=>update({delimiter,original:false,head:delimiter?v.head:0})}/></Field>;
 const fileSelect=(x,l)=><Field label={l} wide><select value={v[x]||''} onChange={e=>update({[x]:e.target.value})}>{files.map(d=><option key={d.id} value={d.id}>{d.path}{isBase(d)?'　⚑ 基线':''}　·　{abbrev(d)}</option>)}</select></Field>;
 const checkedName=()=>{const n=v.name.trim();if(!goodPath(n)||n.includes('/')||n.length>130)throw Error('文件名无效，请使用简短的名称');return n};
 if(type==='new'||type==='export'){
 const exp=type==='export',xlsx=v.format==='xlsx';
 title=exp?'另存文件副本':'新建文件';btn=exp?'保存副本':'创建并编辑';
 const original=exp&&!f.dirty&&v.original&&ext(f.path)===v.format;
 body=<>{nameField(exp?'副本名称（不含扩展名）':'文件名（可含相对目录）')}<div className="formatrow ait-settings-actions">{formats.map(t=><B key={t} sel={t===v.format} on={()=>update({format:t,delimiter:t==='tsv'?'\t':t==='txt'?(exp&&cols(matrix(f))>1?'\t':''):',',original:false})}><Mark path={'a.'+t}/>{t.toUpperCase()}</B>)}</div>
 {!xlsx&&<div className="ait-settings-grid">{eField}{sField}<Field label="换行符"><Opt v={v.newline} set={newline=>update({newline,original:false})} list={['CRLF','LF','CR','none']}/></Field><label className="ait-settings-check"><input type="checkbox" checked={v.bom} disabled={!hasMark(v.encoding)} onChange={e=>update({bom:e.target.checked,original:false})}/>写入 BOM</label></div>}
 <p className="desc">{exp?original?'未修改，将下载原始文件字节。':xlsx?'生成数据副本，包含各表的单元格值，不保留样式、对象和格式。':'导出当前工作表。编码不兼容时停止写出，保留会话中的修改。':'从空白网格开始。第一行默认是正文，随时可设为表头。'}</p></>;
 submit=async()=>{
  const path=v.name.trim().replace(/\.(csv|tsv|txt|xlsx)$/i,'')+'.'+v.format;
  if(!exp){
   pathCheck(path);const source=xlsx?makeBook([{name:'Sheet1',rows:[]}]):encode('',v.encoding,v.bom);
   const d=loadDoc(path,source,xlsx?{}:{kind:v.delimiter?'delimited':'text',delimiter:v.delimiter,encoding:v.encoding});if(!xlsx)d.read.newline=v.newline;d.dirty=true;project.docs.push(d);touch();close();open(d.id);choose(d,0,0,true)
  }else{
   checkedName();const data=original?f.bytes:serialize(f,v.format,{...f.read,...v},true);
   await download({data,name:path});if(v.format===ext(f.path)&&!original&&f.read.kind!=='xlsx')f.exportedRev=f.rev;close()
  }
 }
 }else if(type==='rename'){
 title='重命名或移动文件';body=<>{nameField('工程内路径')}<p className="desc">用 / 分隔文件夹。只更新工程引用，不移动磁盘上的原件。</p></>;
 submit=()=>{const path=v.name.trim();pathCheck(path,f);if(ext(path)!==ext(f.path))throw Error('更改文件类型请使用另存副本');f.path=path;touch();close()}
 }else if(type==='inspectProject'){
 const q=m.project,refFile=protectedIds(q).size,missing=q.docs.filter(f=>f.missing).length;
 title='打开工程包或清单';large=true;
 body=<><div className="packageTitle"><PackageOpen/><div><strong>{q.name}.aitseqproj</strong><small>{q.docs.length} 份文件　·　{q.batches?.length||0} 组版本　 ·　 {q.pairs.filter(p=>p.saved).length} 组对比　 ·　 {q.plans?.length?q.plans.length+' 张序列映射　·　':''}{missing?missing+' 份待定位':'文件齐全'}</small></div></div>
 <div className="choices"><B sel={!v.merge} on={()=>update({merge:false})}><Boxes/><span>打开整个工程<small>恢复读法、映射、基线和对比</small></span></B><B disabled={!m.arr.some(a=>supported(a.path))} sel={v.merge} on={()=>update({merge:true})}><FileInput/><span>只加入文件<small>保留当前工程设置</small></span></B></div>
 <div className="manifest ait-settings-scroll">{q.docs.map(x=><div key={x.id}><Mark f={x}/><span>{x.path}</span>{protectedIds(q).has(x.id)&&<small className="flag"><Flag/>工程基线</small>}<small>{statusBase(x)||abbrev(x)}</small></div>)}</div>
 <p className="desc">{v.merge?'接下来可选择要加入的文件，原工程包内的设置不会带入。':(modified()?'打开前会确认是否离开当前工程。':'')+(missing?'清单只含相对路径。打开后可逐个定位，或选择完整工程目录。':refFile?'打开后将保护工程基线内容。':'此工程未指定基线，可在工程菜单中设置。')}</p></>;
 btn=v.merge?'预览待加入文件':'打开工程';submit=()=>{if(v.merge)return stageImport(m.arr,m.source);if(modified())ask('切换工程','当前工程有未导出的更改。继续将关闭当前会话，请先打包需要保留的内容。',m.ready,'继续打开');else m.ready()}
 }else if(type==='import'){
 const items=m.items,plan=planImport(items,v.dir),cur=items[v.preview],x=cur.file,selected=items.filter(i=>i.selected);
 const toggle=(item,val)=>{item.selected=val;update({preview:item.index})};
 const ch=(key,val)=>{const failed=!!cur.error;cur[key]=val;readEntry(cur);cur.selected=!cur.error&&(failed||cur.selected);update({})};
 title='导入预览';btn='加入'+(project.loose?'工作区':'工程')+'（'+selected.length+'）';large=true;
 body=<><div className="packageTitle">{m.source.includes('.zip')?<FileArchive/>:<Files/>}<div><strong>{m.source}</strong><small>选中 {selected.length} / {items.length} 份　·　保留原目录{m.skipped?'　·　忽略 '+m.skipped+' 个非序列文件':''}</small></div></div>
 <div className="targetLine"><span>加入到</span><div><Folder/><b>{project.name} /</b><input value={v.dir} aria-label="目标子目录" placeholder="根目录，可填相对路径" onChange={e=>update({dir:e.target.value})}/></div></div>
 <div className="importList"><div className="importLine legend"><input type="checkbox" aria-label="全选文件" checked={!!selected.length&&items.every(it=>it.selected||it.error)} onChange={e=>{items.forEach(i=>i.selected=e.target.checked&&!i.error);update({})}}/><span>工程内路径</span><span>读取方式</span><span>行 × 列</span></div>
 {plan.map(({x:it,target,old,renamed})=><div key={it.index} className={'importLine '+(cur===it?'on':'')}><input type="checkbox" aria-label={'加入 '+it.path} disabled={!!it.error} checked={it.selected} onChange={e=>toggle(it,e.target.checked)}/><B t={'预览 '+it.path} cls="plain" on={()=>update({preview:it.index})}><Mark path={it.path}/><span title={target}>{target}</span>{old?<small>重新定位</small>:renamed?<small>已改名</small>:null}</B><small>{it.error?'需检查':it.file.pending?'待选工作表':abbrev(it.file)}</small><small>{it.file?count(it.file)+' × '+cols(matrix(it.file)):'—'}</small></div>)}
 </div>
 <div className="peekTools"><strong title={cur.path}>{base(cur.path)}</strong><i/>
 {ext(cur.path)==='xlsx'?x&&<select aria-label="导入工作表" value={cur.sheetIndex??''} onChange={e=>ch('sheetIndex',+e.target.value)}><option disabled value="">{x.pending?'确认工作表 · ':''}{sheet(x).name}</option>{x.sheets.map((s,i)=><option key={i} value={i}>{s.name}</option>)}</select>:<select aria-label="导入编码" value={cur.enc} onChange={e=>ch('enc',e.target.value)}><option value="">自动识别{x?' · '+abbrev(x):''}</option>{encs.map(en=><option key={en}>{en}</option>)}</select>}
 {x&&x.read.kind!=='text'&&<select aria-label="导入表头" value={cur.headerRow} onChange={e=>ch('headerRow',+e.target.value)}><option value="0">无表头</option>{letters(Math.min(8,matrix(x).length)).map(n=><option key={n} value={n+1}>第 {n+1} 行表头</option>)}</select>}</div>
 {cur.error?<p className="error">{cur.error}</p>:<div className="preview ingest"><table><tbody>{matrix(x).slice(0,8).map((r,i)=><tr key={i} className={i+1===header(x)?'heading':''}><th>{i+1}</th>{Array.from({length:Math.min(12,cols(matrix(x).slice(0,8)))},(_,k)=><td key={k}>{val(r[k])}</td>)}</tr>)}</tbody></table>{!matrix(x).length&&<p>空文件</p>}</div>}
 <p className="desc">{plan.some(p=>p.old)?'待定位文件会使用工程清单记录的读取设置。':'逐份选择编码、工作表或表头。重名文件自动改名，原件不会被覆盖。'}</p></>;
 submit=()=>finishImport(plan,v.dir)
 }else if(type==='baseline'){
 const fromBatches=new Set(batches().flatMap(b=>b.left)),ids=v.ids||m.ids,total=new Set([...ids,...fromBatches]).size;
 title='基线管理';large=true;btn='应用设置';
 body=<><div className="baseTitle"><Flag/><div><strong>保护 {total} 份基线文件</strong><small>版本对比使用整组基线。也可以勾选独立文件，逐份设为只读。</small></div></div>
 {batches().map(b=><div className="baseLine" key={b.id}><Package/><span>{b.baseName} · {b.left.length} 份</span><i/><B label="文件对应" on={()=>showBatch(b)}/></div>)}
 <div className="setSearch"><input aria-label="全选筛选出的独立文件" type="checkbox" checked={!!files.length&&files.filter(x=>!fromBatches.has(x.id)&&usable(x)&&clean(x.path).includes(clean(v.filter||''))).every(x=>ids.includes(x.id))} onChange={e=>{const list=files.filter(x=>!fromBatches.has(x.id)&&usable(x)&&clean(x.path).includes(clean(v.filter||''))).map(x=>x.id);update({ids:e.target.checked?[...new Set([...ids,...list])]:ids.filter(id=>!list.includes(id))})}}/><input type="search" placeholder="按文件夹或名称筛选，可批量勾选" value={v.filter||''} onChange={e=>update({filter:e.target.value})}/></div>
 <div className="chooseList">{project.docs.filter(x=>clean(x.path).includes(clean(v.filter||''))).map(x=><label key={x.id} className={ids.includes(x.id)||fromBatches.has(x.id)?'on':''}><input type="checkbox" aria-label={x.path} checked={ids.includes(x.id)||fromBatches.has(x.id)} disabled={fromBatches.has(x.id)||!usable(x)&&!ids.includes(x.id)} onChange={e=>update({ids:e.target.checked?[...ids,x.id]:ids.filter(id=>id!==x.id)})}/><Mark f={x}/><span>{x.path}</span><small>{fromBatches.has(x.id)?'随版本保护':statusBase(x)||abbrev(x)}</small></label>)}</div>
 <div className="impact">基线内容只读。移除版本对比组可释放该组保护，文件保留在工程中。独立勾选不会建立文件对应关系。</div></>;
 extra=<B label="新建版本对比" i={FolderSync} on={()=>stageBatch()}/>;submit=()=>{project.baseIds=ids;touch();close()}

 }else if(type==='newProject'){
 title='新建工程';btn='创建工程';large=true;body=<>{nameField('工程名称')}<div className="fileCaption"><Boxes/>{v.name.trim().replace(/\.aitseqproj$/i,'')||'工程名'}.aitseqproj</div>
 <strong>左侧显示方式</strong><div className="choices"><B sel={v.newRail==='work'} on={()=>update({newRail:'work'})}><PanelLeft/><span>工作台<small>当前文件、工程文件与已存对比</small></span></B><B sel={v.newRail==='tree'} on={()=>update({newRail:'tree'})}><FolderTree/><span>文件树<small>仅显示目录和文件</small></span></B></div>
 {project.loose&&project.docs.length>0&&<label className="ait-settings-check"><input type="checkbox" checked={v.keepFiles} onChange={e=>update({keepFiles:e.target.checked})}/>将当前工作区的 {project.docs.length} 份文件和对比纳入新工程</label>}<div className="impact"><strong>{v.keepFiles?'使用当前文件':'空白工程'}</strong><p>创建后可导入压缩包、文件夹或单份文件，也可从空白序列开始。基线可随时指定。</p><p>工程暂存于本窗口。保存时可选择工程清单或完整工程包。</p></div>{!v.keepFiles&&modified()&&<p className="warn">当前工作区有更改，切换前请先打包。</p>}</>;
 submit=()=>{const name=checkedName().replace(/\.aitseqproj$/i,'');if(!goodPath(name))throw Error('请填写有效工程名称');if(v.keepFiles){Object.assign(project,{name,loose:false,dirty:true});railMode=v.newRail;close();notify('已将当前文件纳入新工程');return}const fn=()=>{railMode=v.newRail;reset({name,docs:[],pairs:[],dirty:true})};if(modified())ask('关闭当前工程','未导出的更改将丢失。',fn,'关闭并新建');else fn()}
 }else if(type==='project'){
 title='工程管理';btn=v.pack?'保存工程包 ZIP':'保存 .aitseqproj';large=true;
 const lost=project.docs.filter(d=>d.missing).length,dirty=project.docs.filter(d=>d.dirty).length;
 body=<>{nameField('工程名称')}<div className="baseLine"><Flag/><span>{baseCount()?'基线 '+baseCount()+' 份 · 版本对比 '+batches().length+' 组':'尚未指定基线'}</span><i/><B label="基线设置" k="baseline"/></div><div className="inline stats">{project.docs.length} 份文件　·　{project.pairs.filter(c=>c.saved).length} 组对比　·　{project.plans?.length?project.plans.length+" 张序列映射　·　":""}{dirty} 份有修改　{lost>0&&<b className="warn">{lost} 份待定位</b>}<i/><B i={Plus} t="添加或定位文件" label="添加文件" k="open"/></div>
 <div className="manifest ait-settings-scroll">{project.docs.map(d=><div key={d.id}>{isBase(d)?<Flag className="pin"/>:<Mark f={d}/>}<span title={d.path}>{d.path}{d.dirty?' •':''}</span><small>{d.missing?'待定位':d.changed?'源已变化':abbrev(d)}</small>
 {d.missing?<B label="定位" on={()=>pick('link',d)}/>:<B i={Pencil} t={'重命名 '+d.path} on={()=>dialog('rename',{f:d})}/>}<B i={Trash2} t={'移除 '+d.path} on={()=>removeFile(d)}/></div>)}{!project.docs.length&&<p>空工程 · 可直接保存或添加文件</p>}</div>
 <div className="choices"><B sel={!v.pack} on={()=>update({pack:false})}><FileCode2/><span>工程清单<small>路径、读法、指令映射和对比关系</small></span></B><B sel={v.pack} on={()=>update({pack:true})}><Package/><span>完整工程包<small>包含清单和当前文件内容</small></span></B></div>
 {[...workDocks.values()].some(w=>w.unexported)&&<p className="warn">审阅记录不随工程保存，请从相应对比的右栏单独导出。</p>}<p className="desc">{v.pack?'可用“打开”重新载入 ZIP。已修改的 XLSX 将生成数据副本，不保留样式。':'清单不保存文件内容。重开时一并选择源文件或打开工程文件夹。要带走修改，请选完整工程包。'}</p></>;
 submit=async()=>{const name=checkedName().replace(/\.aitseqproj$/i,'');if(!goodPath(name))throw Error('请填写有效工程名称');const result=await saveProject({...project,name},v.pack);await download(result);project.name=name;project.dirty=false;if(v.pack)for(const f of project.docs)f.exportedRev=f.rev;project.loose=false;close()};
 extra=<B label="新建工程" k="newProject" i={FolderPlus}/>
 }else if(type==='missing'){
 title='重新定位文件';body=<><strong>{f.path}</strong><p className="desc">{f.reason||'工程清单中只记录了相对路径。请选择该文件，或打开包含清单的完整工程目录。'}</p></>;btn='定位文件';submit=()=>pick('link',f)
 }else if(type==='pair'){
 title='对比两个文件';btn='打开对比';
 body=<>{baseline()&&<div className="baseLine"><Flag/><span>{baseline().path}</span><i/><B label="用作左侧" disabled={!usable(baseline())} on={()=>update({l:baseline().id,r:v.r===baseline().id?v.l:v.r})}/></div>}{fileSelect('l',isBase(doc(v.l))?'左侧 · 工程基线':'左侧 · 本次参考')}<div className="inline"><B i={ArrowLeftRight} label="交换" on={()=>update({l:v.r,r:v.l})}/><i/><B i={FolderOpen} label="打开更多文件" k="open"/></div>{fileSelect('r',isBase(doc(v.r))?'右侧 · 基线只读':'右侧 · 编辑目标')}<p className="desc">{isBase(doc(v.r))?'右侧是受保护的基线，只能查看差异。':'只有右侧文件可以接受修改。'}这次选择不会更改工程基线。</p></>;
 extra=<B label="基线设置" i={Flag} k="baseline"/>;
 submit=()=>{if(!v.l||!v.r||v.l===v.r)throw Error('请选择两份不同的文件');close();pair(v.l,v.r)}
 }else if(type==='align'){
 title='对齐设置';btn='应用设置';large=true;
 const l=labels(a),r=labels(b),opts=(x,empty=false)=>Object.fromEntries([...(empty?[[0,'未配对']]:[]),...x.map((s,i)=>[i+1,cellLabel(x,i)])]);
 const setPair=(key,i,side,val)=>{const ar=copy(v[key]);ar[i][side]=+val;update({[key]:ar})};
 body=<><div className="ait-settings-grid"><Field label="行对齐"><Opt v={v.rows} list={modes} set={rows=>update({rows})}/></Field><Field label="列对应"><Opt v={v.columns} list={{position:'按物理位置','unique-name':'按唯一同名',manual:'手动建立对应'}} set={columns=>update({columns})}/></Field></div>
 <p className="desc">{v.rows==='ordered'?'按完全相同的行定位前后区段。连续变化按顺序并列，仅供人工核对。':v.rows==='key'?'选择左右键列。若有空值或重复项，将提示重新选择。':'从两侧表头之后的第一行开始，按位置逐行并列。'}</p>
 {v.rows==='key'&&<div className="mapping">{v.keys.map((k,i)=><div key={i}><Opt v={k.left} list={opts(l)} set={q=>setPair('keys',i,'left',q)}/><ArrowRight/><Opt v={k.right} list={opts(r)} set={q=>setPair('keys',i,'right',q)}/><B i={X} t="去掉键列" disabled={v.keys.length<=1} on={()=>update({keys:v.keys.filter((_,j)=>i!==j)})}/></div>)}<B i={Plus} label="加入组合键" on={()=>update({keys:[...v.keys,{left:1,right:1}]})}/></div>}
 {v.columns==='manual'&&<div className="mapping">{l.map((q,i)=>{const hit=v.map.find(k=>k.left===i+1);return <div key={i}><span>{cellLabel(l,i)}</span><ArrowRight/><Opt v={hit?.right||0} list={opts(r,true)} set={j=>update({map:[...v.map.filter(k=>k.left!==i+1),{left:i+1,right:+j}]})}/></div>})}</div>}
 <p className="desc">重名或未配对的列会保留在原侧。点击对比上方的文件名，可设置表头或切换工作表。</p></>;
 submit=()=>{const map=v.map.filter(x=>x.right);if(v.columns==='manual'&&(!map.length||new Set(map.map(x=>x.right)).size!==map.length))throw Error('请至少配对一列，并避免重复使用同一个右侧列');
 const next={...p,rows:v.rows,columns:v.columns,columnPairs:map,keyPairs:v.keys,sel:null,index:0,page:0};const problem=diff(a,b,next).problem;if(v.rows==='key'&&problem)throw Error(problem);Object.assign(p,next);if(p.saved)touch();close()}
 }else if(type==='read'){
 title='读取设置 · '+label(f);large=true;btn='应用读取设置';
 let rows=[],error='',test,canRead=f.read.kind!=='xlsx',changed=canRead&&(v.encoding!==f.read.encoding||v.delimiter!==f.read.delimiter);
 try{
 if(!canRead)rows=f.sheets[v.si].rows;
 else if(!changed)rows=matrix(f);
 else{test=readText(f.bytes,f.path,{encoding:v.encoding,delimiter:v.delimiter,kind:v.delimiter?'delimited':'text',quote:f.read.quote});rows=test.rows}
 }catch(ex){error=ex.message}
 body=<><div className="ait-settings-grid">{canRead?<>{eField}{sField}</>:<Field label="选择工作表" wide><select value={v.si} onChange={e=>update({si:+e.target.value,head:f.sheets[+e.target.value].head.at(-1)||0})}>{f.sheets.map((s,i)=><option key={i} value={i}>{s.name}　·　{s.rows.length} 行 × {cols(s.rows)} 列</option>)}</select></Field>}
 {(!canRead||v.delimiter)&&<Field label="表头行号 · 0 表示无表头"><input type="number" min="0" max={rows.length} value={v.head} onChange={e=>update({head:e.target.value})}/></Field>}
 <div className="summary">{rows.length} 行 × {cols(rows)} 列<small>{canRead?(test?.read||f.read).newline+' · '+((test?.read||f.read).bom?'有 BOM':'无 BOM'):'按实际单元格读取'}</small></div></div>
 <div className="preview ait-settings-scroll">{error?<p className="warn">{error}</p>:rows.length?<table><tbody>{rows.slice(0,10).map((r,i)=><tr key={i} className={i+1===+v.head?'markrow':''} onClick={()=>update({head:i+1===+v.head?0:i+1})}><th>{i+1}</th>{r.map((x,k)=><td key={k}>{val(x)}</td>)}</tr>)}</tbody></table>:<p>当前文件没有数据行</p>}</div>
 <p className="desc">{canRead?'切换编码从打开时的字节重新解码，不会修改原件。':'选择实际数据工作表。'}点击预览行设置或取消表头。{changed&&f.dirty?'当前有编辑，应用后将单独打开一个副本。':''}</p></>;
 if(canRead)extra=<B i={Download} label="使用编码保存…" on={()=>dialog('export',{f,encoding:v.encoding})}/>;
 submit=()=>{
  if(isBase(f)&&usable(f))throw Error('基线读法已锁定。可先取消基线，或创建工作副本。');if(error)throw Error(error);const h=canRead&&!v.delimiter?0:+v.head;
  if(!Number.isInteger(h)||h<0||h>rows.length)throw Error('请填写有效表头行号');
  let x=f;
  if(changed&&f.dirty){
   let k=1,path;do{path=f.path.replace(/(\.[^.]+)$/,' (重读 '+(k++)+')$1')}while(project.docs.some(f=>f.path===path));
   x=loadDoc(path,f.bytes,{...test.read,headerRows:h?[h]:[]});project.docs.push(x)
  }else if(changed){changeRuleShape(f);Object.assign(f,loadDoc(f.path,f.bytes,{...test.read,headerRows:h?[h]:[]},f.id))}
  else if(!canRead)selectSheet(f,v.si);
  if(h!==header(x))headSet(x,h);x.changed=false;touch();close();if(x!==f)open(x.id);notify('已应用读取设置 · '+dimensions(x))
 }
 if(isBase(f)&&usable(f)){body=<><p className="desc">工程基线只读。可查看其他读法，创建工作副本后再修改。</p>{body}</>;btn='关闭预览';submit=close}
 }else if(type==='assistSettings'){
   title='补全与语言服务';btn='完成';large=true;body=<ProviderSettings/>;submit=close
 }else if(type==='prefs'){
  title='软件设置';btn='完成';large=true;
  body=<><div className="ait-settings-actions"><B i={Sparkles} label="补全与语言服务" k="assistSettings"/></div><h3>外观</h3><div className="ait-settings-grid"><Field label="主题"><ThemePicker value={theme} onChange={x=>{theme=x;applyDesktopTheme(document.documentElement,x,system);redraw()}} labels={{system:'跟随系统',light:'浅色',dark:'深色',nasa:'NASA Punk',oled:'OLED 黑'}}/></Field>
  <Field label="表格密度"><Opt aria="表格密度" list={{compact:'紧凑',comfortable:'适中',spacious:'宽松'}} v={density} set={x=>{density=x;redraw()}}/></Field>
  <Field label="对比视图"><Opt list={layouts} v={variant} set={changeLayout}/></Field>
  <label className="ait-settings-check"><input type="checkbox" checked={wrap} onChange={()=>run('wrap')}/>单元格自动换行</label></div>
  <h3>工作区</h3><Field label="左侧显示方式"><Opt aria="左侧显示方式" v={railMode} list={{work:'工作台',tree:'文件树'}} set={flipRail}/></Field><div className="ait-settings-actions"><B label={tree?'收起工程侧栏':'显示工程侧栏'} k="left"/><B label={side?'收起右栏':'显示右栏'} k="right"/><B label="恢复默认列宽与侧栏宽度" on={()=>{gridWidths={};paneWidth=269;inspectWidth=328;wideDock=false;redraw()}}/></div><p>设置仅作用于本次会话。表头、工作表、编码和列对应关系跟随各自的工程文件保存。</p></>;
  submit=close
 }else if(type==='about'){
  return <dialog ref={ref} aria-label="关于 AIT Sequence Studio" onCancel={e=>{e.preventDefault();close()}} className="dlg-about">
   <B cls="aboutClose" t="关闭对话框" i={X} on={close}/><ProductAbout/>
  </dialog>
 }else if(type==='help'){
 title='快速上手';body=<div className="tips"><strong>工程与文件</strong><p>拖入文件或使用“打开文件或工程”。单独的 .aitseqproj 只记录文件关联和读取设置，保存完整工程包可保留编辑结果。直接重开 ZIP 即可。</p><strong>文件树与基线</strong><p>点左栏的文件图标，使用“…”切换工作台与文件树。右键文件或使用“工程”菜单设置基线。按 Ctrl+Shift+E 筛选文件名或路径，空格分隔多个关键词，Esc 清空。按 Ctrl 单击可逐项选择，按 Shift 单击选择连续区间，目录复选框可一次选中子文件。打开两个 ZIP 或点“对比 → 新建版本对比”，确认版本方向和文件对应。相同相对路径自动配对，重名手动指定。右侧缩略图展示所有对齐行，点击和拖动可直接定位。点“显示”切换并排、统一、逐字段或上下对照，选择瀑布与版本矩阵可跨文件浏览。Ctrl+P 快速打开，F7 定位下一处差异，Ctrl+K 后按 Z 专注，Esc 返回。</p><strong>右侧工具区</strong><p>点＋打开新标签页，可搜索工具或工程文件。右栏内 Ctrl+T 新建标签页，Ctrl+W 关闭当前页。可在不同标签间切换、逐个关闭或展开右栏。审阅结论只保存在会话中，离开前请从记录标签单独导出。影响页只查同值，不推断依赖。</p><strong>自由编写</strong><p>新建空白文件，双击输入或粘贴 Excel 区域。右键可设表头和插入、删除行列。按 Enter 向下，Tab 向右。Ctrl+Z 撤销。Ctrl+空格或 Ctrl+J 请求补全，Tab 采纳。通过“序列 → 补全与语言服务”连接本机语言服务器和模型。Ctrl+Tab 切换标签，Ctrl+W 关闭标签。</p><strong>对比与编码</strong><p>用“对比 → 选择两个文件”选择两份文件。点文件名编辑，点编码或工作表查看读取预览。色块标出左、右不同的内容，采用左值只修改右侧副本。</p><strong>文件限制</strong><p>文件保存在本机。外部语言服务和本机模型按需启用。文本最多 4 MiB，10,000 行、256 列。XLSX 按值读取，复杂表只读。重新生成的工作簿不保留样式。刷新前请先保存工程包。</p></div>;btn='知道了';submit=close
 }else{title=m.title;body=<p className="desc message">{m.message}</p>;btn=m.ok||'知道了';submit=()=>{close();m.fn?.()}}
 const go=async e=>{e?.preventDefault();try{if(!busy)await submit?.()}catch(e){fail(e)}};
 return <dialog ref={ref} onCancel={e=>{e.preventDefault();close()}} className={(large?'large ':'')+'dlg-'+type}><form onSubmit={go} className="ait-fit-window"><header><strong>{title}</strong><i/><B i={X} t="关闭对话框" on={close}/></header><section className="ait-scroll-body"><div className="ait-settings"><div className="ait-settings-stack"><div className="ait-settings-block">{body}</div></div></div>{err&&<p role="alert" className="error">{err}</p>}</section>{submit&&<footer className="ait-actions">{extra}<i/>{!['help','message','prefs','assistSettings'].includes(type)&&<B label="取消" on={close}/>}<button className="primary" type="submit" disabled={busy||(type==='import'&&!m.items.some(x=>x.selected))}>{btn}</button></footer>}</form></dialog>
}


import reviewSample from './review-demo.json';
// PROTOTYPE · Does a contextual tool dock work better than a second list of changes?
// Same buffer and dock across the three comparison layouts (?variant=A/B/C).
import {AssistantPanel} from '@ait/ait-ui';
import {createAssistantSession} from '@ait/ait-sdk';
import {Minimize2, MessageSquareText, NotebookPen, ChartColumn, BookOpenCheck as ReviewBook, ListTodo, CornerUpRight, CheckCircle, ScanSearch, History as ClockHistory, TextSearch, FileOutput, ListRestart, BadgeCheck} from 'lucide-react';
import './review.css';
let workDocks=new Map(),wideDock=false,toolTime=0;
function dockWidth(){return Math.min(inspectWidth,Math.max(260,Math.floor(innerWidth*.43)))}
function releaseDocks(){
 for(const w of workDocks.values())for(const t of w.tools)t.session?.clear();
 workDocks.clear();wideDock=false
}
const toolset={
 blank:['新标签页',Plus,'搜索工具或工程文件'],
 review:['审阅',NotebookPen,'处理选中行，保存意见和结论'],
 impact:['影响',ChartColumn,'按列统计变动，查找同值引用'],
 source:['来源',Files,'核对配对方式、读法与原文件'],
 command:['指令',ReviewBook,'核对参数、约束和指令出处'],
 row:['行编辑',SquarePen,'纵向编辑当前行的各个字段'],
 check:['校验',ClipboardCheck,'解释当前行的问题，回查对应规则'],
 lookup:['查引用',TextSearch,'搜索工程中的相同单元格值'],
 log:['记录',ClockHistory,'查看审阅意见与采用记录，导出 CSV'],
 chat:['本地查询',MessageSquareText,'新开独立的离线查询会话']
};
const keysFor=(p,f)=>p?['review','impact','source','log','chat']:planFor(f)?['command','check','row','lookup','source','chat']:['row','lookup','source','chat'];
function toolSpec(id){return {id,kind:id,title:toolset[id][0]}}
function dockFor(p,f){
 const key=p?'p/'+p.id:'f/'+JSON.stringify([f.id,sheet(f).name]);let w=workDocks.get(key);
 const kinds=keysFor(p,f);
 if(!w){
  const tools=kinds.slice(0,1).map(toolSpec);
  w={tools,id:tools[0].id,count:0,notes:new Map(),log:[],field:null,querySide:1,unexported:false};workDocks.set(key,w)
 }
 w.tools=w.tools.filter(t=>t.kind==='blank'||kinds.includes(t.kind));
 if(railTab){const id=railTab;railTab='';if(kinds.includes(id)){if(!w.tools.some(x=>x.id===id))w.tools.unshift(toolSpec(id));w.id=id}}
 if(!w.tools.length)w.tools.push(toolSpec('blank'));
 if(!w.tools.some(t=>t.id===w.id))w.id=w.tools[0].id;
 return w
}
function setTool(w,id,focusTab=false){
 w.id=id;const t=w.tools.find(t=>t.id===id);if(t)t.time=++toolTime;
 redraw();
 if(focusTab||id==='blank')requestAnimationFrame(()=>by(focusTab?'.dockHeader [aria-selected=true]':'#dockFind')?.focus({preventScroll:true}))
}
function launchTool(w,kind){
 let t=kind==='chat'?null:w.tools.find(x=>x.kind===kind);
 if(!t){
  if(kind==='chat'){
   const n=++w.count;t={kind,title:'查询 '+n,id:'chat-'+n};
   t.session=createAssistantSession({local:req=>localAnswer(w,req.question)})
  }else t=toolSpec(kind);
  if(w.id==='blank')w.tools.splice(w.tools.findIndex(x=>x.id==='blank'),1,t);
   else w.tools.push(t)
 }
 setTool(w,t.id)
}
function closeTool(w,id,confirmed=false){
 const item=w.tools.find(t=>t.id===id);
 if(!confirmed&&item?.kind==='chat'&&(item.draft||item.session.getSnapshot().messages?.length)){
   ask('关闭本地查询？','本页的查询记录和草稿将一并清除。',()=>closeTool(w,id,true),'关闭并清除');return
 }
 const i=w.tools.findIndex(t=>t.id===id);if(i<0)return;
 const [gone]=w.tools.splice(i,1);gone.session?.clear();
 if(!w.tools.length)w.tools.push(toolSpec('blank'));
 const next=w.id===id?w.tools[Math.min(i,w.tools.length-1)].id:w.id;
 setTool(w,next,next!=='blank')


}
function summon(kind){
 const p=current(),f=now();if(!(p||f))return;
 side=true;if(innerWidth<980)tree=false;launchTool(dockFor(p,f),kind)
}
function ToolHome({w,p,f}){
 const [q,set]=useState(''),filter=pathFilter(q);
 const kinds=keysFor(p,f),recent=w.tools.filter(t=>t.kind!=='blank').sort((a,b)=>(b.time||0)-(a.time||0));
 const matches=kinds.filter(k=>filter.hits([k,...toolset[k].filter(v=>typeof v==='string')].join(' ')));
 const cards=filter.active?matches:kinds.filter(k=>k!==kinds[0]);
 const docs=filter.active?project.docs.filter(x=>filter.hits(x.path)).slice(0,50):[];
 const pages=filter.active?recent.filter(t=>filter.hits(t.title)):recent.slice(0,3);
 const ref=useRef();
 function key(e){
   if(e.nativeEvent.isComposing)return;
   const actions=[...ref.current.querySelectorAll('button')],i=actions.indexOf(e.target);
   if(e.key==='Escape'){if(q)set('');else if(recent.length)setTool(w,recent[0].id,true);else run('right')}
   else if(e.key==='Enter'&&i<0)actions[0]?.click();
   else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     const el=i<0&&e.key==='ArrowUp'?actions.at(-1):actions[i+(e.key==='ArrowDown'?1:-1)];
     (el||$('dockFind')).focus()
   }else return;
   e.preventDefault();e.stopPropagation()
 }
 return <section role="tabpanel" aria-label="新标签页" className="dockHome" onKeyDown={key}>
  <div className="dockLaunch" ref={ref}>
   <label className="dockFind"><Search/><input type="search" id="dockFind" placeholder="搜索文件或工具" aria-label="搜索文件或工具" autoComplete="off" value={q} onChange={e=>set(e.target.value)}/></label>
   {cards.length>0&&<><h3>打开</h3><div className="dockCards">{cards.map(k=><B key={k} i={toolset[k][1]} title={toolset[k][2]} aria-label={toolset[k][0]} on={()=>launchTool(w,k)}><span>{toolset[k][0]}</span></B>)}</div></>}
   <h3>{filter.active?'搜索结果':'最近打开'}</h3>
   <div className="dockResults">
    {pages.map(t=><B key={t.id} t={'切换到 '+t.title} i={toolset[t.kind][1]} on={()=>setTool(w,t.id,true)}><span><strong>{t.title}</strong><small>切换到标签页</small></span></B>)}
    {!pages.length&&!filter.active&&<B i={toolset[kinds[0]][1]} on={()=>launchTool(w,kinds[0])}><span><strong>{toolset[kinds[0]][0]}</strong><small>{toolset[kinds[0]][2]}</small></span></B>}
    {docs.map(x=><B key={x.id} t={x.path} i={FileText} on={()=>{open(x.id);wideDock=false;redraw()}}><span><strong><Highlight path={x.path} text={label(x)} start={x.path.length-label(x).length} filter={filter}/></strong><small><Highlight path={x.path} filter={filter}/></small></span></B>)}
    {filter.active&&!pages.length&&!docs.length&&<small>{cards.length?'没有匹配的文件或已打开标签':'没有匹配结果'}</small>}
   </div>
  </div>
 </section>
}
function DockHeader({w}){
 const head=useRef();
 useLayoutEffect(()=>{
   const el=head.current.querySelector('[role=tablist]');
   el.setAttribute('aria-label','右侧标签栏');
   const scroll=e=>{if(e.deltaY&&el.scrollWidth>el.clientWidth){e.preventDefault();el.scrollLeft+=e.deltaY}};
   el.addEventListener('wheel',scroll,{passive:false});
   return()=>el.removeEventListener('wheel',scroll)
 },[]);
 return <div className="dockHeader" ref={head} onAuxClick={e=>{
   const tab=e.target.closest('.ait-tab')?.querySelector('[data-tab-id]');
   if(e.button===1&&tab){e.preventDefault();closeTool(w,tab.dataset.tabId)}
 }}>
  <DockTabs items={w.tools} active={w.id} onSelect={x=>setTool(w,x,true)} onClose={x=>closeTool(w,x)} onAdd={()=>launchTool(w,'blank')} addId="dockAdd" addLabel="新标签页" closeLabel="关闭标签页"/>
  <B cls="plain" i={wideDock?Minimize2:Maximize2} t={wideDock?'还原宽度':'展开面板'} aria-pressed={wideDock} on={()=>{wideDock=!wideDock;redraw()}}/>
  <B cls="plain" i={PanelRight} t="收起右栏" k="right"/>
 </div>
}

function Details({p,d,f}){
 const w=dockFor(p,f),ctx={p,d,f,w},id=w.id;
 const tools={review:ReviewTool,impact:ImpactTool,source:SourceTool,check:CheckTool,row:EditTool,lookup:LookupTool,log:LogTool,command:RuleDock};
 const View=tools[id];
 function dockKeys(e){
   if(e.nativeEvent.isComposing||!e.ctrlKey||e.altKey)return;
   const k=e.key.toLowerCase();if(!['t','w'].includes(k))return;
   e.preventDefault();e.stopPropagation();
   if(k==='t')launchTool(w,'blank');else closeTool(w,id)
 }
 return <div className={'inspector toolDock'+(wideDock?' wideDock':'')} aria-label="右侧工具区" onKeyDownCapture={dockKeys}>
 {!wideDock&&<PanelResizeHandle className="rightGrip" label="调整右栏宽度" min={-Math.min(1000,Math.max(260,Math.floor(innerWidth*.43)))} max={-260} value={-dockWidth()} onChange={v=>{inspectWidth=-v;redraw()}} onReset={()=>{inspectWidth=390;redraw()}}/>}
 <DockHeader w={w}/>
 {id==='blank'&&<ToolHome {...ctx}/>}

 {View&&<section role="tabpanel" aria-label={toolset[id][0]} key={id} className="toolPage"><View {...ctx}/></section>}

 {w.tools.filter(t=>t.kind==='chat').map(t=><QueryTool key={t.id} t={t} visible={id===t.id}/>)}
 </div>
}
function RuleDock({f}){return <CommandAside f={f} res={resultOf(f)}/>}
function EditTool({f}){
 const x=f,rh=labels(x),r=f.r;
 return <div className="detailScroll ait-settings">
 <h3>第 {r+1} 行 <small>{label(f)}</small></h3>
 <div className="ait-settings-grid">{letters(Math.max(rh.length,f.c+1)).map(i=><label key={i}><span>{cellLabel(rh,i)}</span><input key={[r,f.si,f.rev].join(':')} readOnly={locked(x)||f.raw} defaultValue={val(matrix(f)[r]?.[i])} onBlur={e=>setCell(f,r,i,e.target.value)}/></label>)}</div>
 {bindings(f).length>0&&<div className="termAside"><strong>指令补全</strong>{bindings(f).map(t=><B key={t.at} label={col(t.at)+' 列 · '+(t.paused?'需核对绑定':doc(t.source)?.path)} on={()=>dialog('terms',{f,rule:t})}/>)}<B i={ListChecks} label="核对整列" on={()=>configure(f,true)}/></div>}</div>
}
function SourceTool({p,d,f}){
 const x=f||d.b,group=p?.batch&&batchBy(p.batch);
 return <div className="toolScroll sourceTool">{p&&<div className="pairProof"><h3>文件对应依据</h3><strong>{group?({path:'相对路径唯一匹配',manual:'手动配对',accepted:'已人工确认建议'})[p.method]||'版本内配对':'直接选择的两个文件'}</strong>
 {group&&<p>{group.baseName} → {group.revName}</p>}<p>{modes[p.rows]} · {d.map.filter(a=>!a.includes(-1)).length} 对已匹配列</p><B i={SlidersHorizontal} label="检查行列对应" k="settings"/></div>}
 {(p?[d.a,d.b]:[x]).map((q,i)=><div key={q.id} className="sourceInfo">
 <h3>{p?i?'右侧文件':'左侧文件':'当前文件'} <small>{isBase(q)?'基线只读':q.dirty?'有修改':'工作区'}</small></h3>
 <B cls="plain" on={()=>open(q.id)} t={q.path}><Mark f={q}/>{label(q)}</B>
 <dl>{[['目录',folder(q)],['格式',fmt(q)],['数据',dimensions(q)],['表头',header(q)?'第 '+header(q)+' 行':'无表头'],...(q.read.kind==='xlsx'?[['工作表',sheet(q).name]]:[['编码',abbrev(q)],['换行',q.read.newline],['分隔',sepName(q.read.delimiter)]])].map(([l,v])=><div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>
 <div className="inline"><B label="读取设置" on={()=>dialog('read',{f:q})}/><B label="另存副本" on={()=>dialog('export',{f:q})}/></div></div>)}</div>
}
const verdicts={open:'未审阅',accept:'认可修订',ask:'待确认',apply:'已采用左值',whole:'已采用整行',remove:'已移除右行',restore:'已补入右行'};
function referenceOf(t){return '左 '+(t.x<0?'—':t.x+1)+'　右 '+(t.y<0?'—':t.y+1)}
function reviewIndex(w,p,d){
 if(w.read?.d===d)return w.read;
 const prefix=JSON.stringify([d.a.id,d.b.id,sheet(d.a).name,sheet(d.b).name,p.rows,p.columns,p.keyPairs,p.columnPairs,d.map]);
 const indexes=new Map(),byKey=new Map();
 for(const t of d.changes){const key=JSON.stringify([t.x,t.y,t.left,t.right]);indexes.set(t,key);byKey.set(key,t)}
 w.read={prefix,d,indexes,byKey};return w.read
}
function reviewEntries(w,p,d){
 const r=reviewIndex(w,p,d);let journals=w.books||(w.books=new Map());
 if(!journals.has(r.prefix))journals.set(r.prefix,new Map());
 const items=journals.get(r.prefix),get=t=>items.get(r.indexes.get(t)),current=note=>note.prefix===r.prefix?r.byKey.get(note.key):null;
 return {get,current,items,r}
}
function describeDiff(d,t){
 if(t.x<0||t.y<0)return (t.right||t.left||[]).map(val).join(' · ');
 return t.changed.map(k=>{const [l,r]=d.map[k];return cellLabel(d.lb,r)+'  '+(val(t.left[l])||'空')+' → '+(val(t.right[r])||'空')}).join(' / ')||(t.moved?'行位置移动':'')
}
function reviewSnapshot(p,d,t,key,prefix){
 return {key,prefix,files:[d.a.path,d.b.path],sheets:[sheet(d.a).name,sheet(d.b).name],x:t.x,y:t.y,type:names[t.type],desc:describeDiff(d,t),mark:'open',memo:''}
}
function captureAdoption(p,d,t,cell){
 const w=dockFor(p),{get,r}=reviewEntries(w,p,d);
 const event={...reviewSnapshot(p,d,t,r.indexes.get(t),r.prefix),memo:get(t)?.memo||'',mark:t.x<0?'remove':t.y<0?'restore':cell?'apply':'whole',history:true};
 if(cell){const [l,k]=d.map[p.cell];event.desc=cellLabel(d.lb,k)+'  '+(val(t.left[l])||'空')+' → '+(val(t.right[k])||'空')}
 return ()=>{w.log.unshift(event);w.unexported=true}
}
function reviewStats(w,p,d){
 const {get}=reviewEntries(w,p,d);
 let accepted=0,held=0;const open=[];
 for(const t of d.changes){const m=get(t)?.mark;if(m==='accept')accepted++;else if(m==='ask')held++;else open.push(t)}
 return {accepted,held,open}
}
function differenceSummary(a,b){
 if(a==null||b==null)return '';
 const parts=/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(°[CF]|℃|%|[A-Za-zµμΩ]{1,5}|秒|天|次|帧)?$/;
 const l=val(a).trim().match(parts),r=val(b).trim().match(parts);if(!l||!r||l[2]!==r[2])return '';
 if(!l[2]&&[l[1],r[1]].some(x=>/^[+-]?0\d/.test(x)))return '';
 const delta=Number(r[1])-Number(l[1]);if(!Number.isFinite(delta)||delta===0||[l[1],r[1]].some(x=>Math.abs(Number(x))>Number.MAX_SAFE_INTEGER))return '';
 return (delta>0?'+':'')+Number(delta.toPrecision(10))+(l[2]==='%'?' 个百分点':l[2]?' '+l[2]:'')
}
function ReviewTool({w,p,d}){
 const s=selection(p,d),t=s.it,{get,r,items}=reviewEntries(w,p,d),{accepted,held,open}=reviewStats(w,p,d),total=d.changes.length;
 const note=t&&get(t),status=note?.mark||'open',key=t&&r.indexes.get(t),whole=s.entire,canMark=t?.type&&!d.problem;
 function writeNote(changes){
  if(!canMark)return;
  const obj={...(get(t)||reviewSnapshot(p,d,t,key,r.prefix)),...changes};
  if(!obj.memo&&obj.mark==='open')items.delete(key);else items.set(key,obj);
  w.unexported=true;redraw()
 }
 function next(){
  const hits=open.filter(q=>q!==t);const n=hits.find(q=>q.idx>(t?.idx??-1))||hits[0];if(n)jumpTo(p,d,n)
 }
 const from=s.l,to=s.r,delta=differenceSummary(t?.left?.[from],t?.right?.[to]);
 const others=t&&t.left&&t.right?d.map.map(([l,m],k)=>!t.changed.includes(k)&&l>=0&&m>=0&&val(t.right[m])?{l,m,value:val(t.right[m])}:null).filter(Boolean):[];
 const identifier=others[0]?.value|| (whole?val((t.right||t.left).find(v=>val(v)!=='')):'');
 const ready=t&&t.type&&!d.problem;
 return <><div className="toolScroll reviewScroll">
 <div className="reviewStatus"><div className="toolTitle"><strong>审阅进度</strong><i/><B cls="plain" t="查看审阅记录" i={ClockHistory} on={()=>launchTool(w,'log')}>记录</B></div>
 <div className="reviewTrack"><span style={{width:(accepted*100/(total||1))+'%'}}/><span style={{width:(held*100/(total||1))+'%'}}/></div>
 <div className="reviewLegend"><span>已认可 <b>{accepted}</b></span><span>待确认 <b>{held}</b></span><i/><span>未审阅 <b>{open.length}</b></span></div></div>
 {!ready?<div className="emptyTool"><BadgeCheck/><strong>{d.problem?'先核对对齐设置':t?'所选行内容一致':total?'没有匹配的行':'没有内容差异'}</strong><p>{d.problem||'使用表格或缩略图选择要审阅的行。'}</p>{d.problem&&<B label="检查对齐" k="settings"/>}</div>:<>
 <div className="reviewPart"><div className="toolTitle"><span className={'reviewKind kind'+t.type}>{names[t.type]}{t.moved?' · 移位':''}</span><strong title={identifier}>{identifier||'第 '+(t.idx+1)+' 个对齐行'}</strong><i/><small>{referenceOf(t)}</small></div>
 {whole?<div className="wholeDiff">{d.map.map(([l,k],n)=>{const j=t.x<0?k:l;if(j<0)return null;return <div key={n}><small>{cellLabel(t.x<0?d.lb:d.la,j)}</small><span>{val((t.right||t.left)[j])||'空'}</span></div>})}</div>:
 <>{t.changed.length>1&&<div className="fieldSwitch">{t.changed.map(k=><B key={k} sel={s.j===k} on={()=>pickDiff(p,d,t,k)}>{cellLabel(d.lb,d.map[k][1])}</B>)}</div>}
 {t.changed.length>0?<><div className="diffProof"><div className="was"><small>{isBase(d.a)?'基线':'左侧'} · {from<0?'未配对':col(from)+(t.x+1)}</small><strong>{val(t.left[from])||'空'}</strong></div><ArrowRight/><div className="became"><small>{isBase(d.b)?'基线':isBase(d.a)?'修订':'右侧'} · {to<0?'未配对':col(to)+(t.y+1)}</small><strong>{val(t.right[to])||'空'}</strong></div></div>
 {delta&&<div className="calcDelta"><span>数值变化</span><b>{delta}</b></div>}
 <div className="proofActions"><B label="采用左值" i={ArrowRightToLine} disabled={!s.possible} on={()=>adopt(p,d)}/>{t.changed.length>1&&<B label="采用整行" disabled={!s.possible} on={()=>keep(p,d,t)}/>}<i/><B cls="plain" label="查影响" on={()=>launchTool(w,'impact')}/></div></>:<p>对应行的位置发生变化，已匹配的单元格内容一致。</p>}</>}
 {whole&&<B cls="wholeBtn" label={applyName(t)} disabled={!s.possible} on={()=>keep(p,d,t)}/>}
 {(d.partial||locked(d.b))&&<p className="lockedReason">{d.partial?'列尚未完全配对，暂不能采用左值。':'右侧文件为只读，仅可记录意见。'}</p>}
 <RowRuleStatus d={d} t={t}/>
 </div>
 <div className="reviewPart"><div className="toolTitle"><strong>审阅结论</strong><i/>{status!=='open'?<B cls="plain" label="撤回结论" on={()=>writeNote({mark:'open'})}/>:<small>仅记录，不改文件</small>}</div>
 <div className="verdictBar">{['accept','ask'].map(m=><B key={m} i={m==='accept'?CircleCheck:Flag} cls={'decision '+m} sel={status===m} aria-pressed={status===m} label={verdicts[m]} on={()=>writeNote({mark:m})}/>)}</div>
 <textarea className="memoBox" rows="3" aria-label="审阅备注" placeholder="给复核人留一条备注…" value={note?.memo||''} onChange={e=>writeNote({memo:e.target.value})} maxLength={2000}/>
 <small className="sessionHint">意见只留在本次会话，可从“记录”导出。</small></div></>}
 </div>
 <div className="dockFoot"><B cls="primary" i={CornerUpRight} label="下一处未审阅" disabled={!!d.problem||!open.some(x=>x!==t)} on={next}/><B i={FileDown} t="导出本对比审阅记录" disabled={!allRecords(w).length} on={()=>exportNotes(w,p,d)}/></div></>
}
function RowRuleStatus({d,t}){
 if(t.y<0)return null;
 const report=resultOf(d.b);if(!report)return null;
 const r=getRowState(report,t.y);
 return <div className="ruleEvidence"><strong>右侧指令校验</strong><span>{report.db.errors[0]||r.issues.map(z=>z.why).join('、')||ruleLabel[r.level]||'此行未检查'}</span>
 <B i={ArrowUpRight} cls="plain" label="打开序列" on={()=>jumpRule(d.b,sheet(d.b).name,t.y,r.issues[0]?.j??0,true)}/></div>
}
function allRecords(w){return [...(w.books||new Map()).values()].flatMap(book=>[...book.values()]).concat(w.log)}
function exportNotes(w,p,d){
 const {current}=reviewEntries(w,p,d),notes=allRecords(w);
 const csv=[['左文件','左工作表','左行','右文件','右工作表','右行','差异类型','变更内容','操作或结论','备注','适用性'],...notes.map(n=>[n.files[0],n.sheets[0],n.x<0?'':n.x+1,n.files[1],n.sheets[1],n.y<0?'':n.y+1,n.type,n.desc,verdicts[n.mark],n.memo,n.history?'操作历史':current(n)?'当前差异':'内容或位置已变化'])];
 const field=v=>{const x=String(v??'');return '"'+(/^\s*[=+@-]/.test(x)?"'":'')+x.replaceAll('"','""')+'"'};
 download({name:stem(d.b.path).split('/').at(-1)+'-审阅记录.csv',data:encode(csv.map(r=>r.map(field).join(',')).join('\r\n'),'UTF-8',true)}).then(()=>{w.unexported=false;redraw()}).catch(fail)
}
function LogTool({w,p,d}){
 const a=allRecords(w),{current}=reviewEntries(w,p,d),[filter,set]=useState('all'),rows=a.filter(x=>filter==='all'||x.mark===filter);
 return <><div className="toolScroll"><div className="reviewPart"><div className="toolTitle"><strong>审阅记录 · {a.length}</strong><i/><select aria-label="筛选审阅记录" value={filter} onChange={e=>set(e.target.value)}><option value="all">全部</option><option value="ask">待确认</option><option value="accept">认可修订</option></select></div>
 <small>仅本次对比。采用操作保留为历史，撤销后仍可追溯。请在离开前单独导出。</small></div>
 {!rows.length&&<div className="emptyTool"><NotebookPen/><strong>还没有相应记录</strong><p>可为选中行记录结论或留下备注。</p><B label="前往审阅" on={()=>launchTool(w,'review')}/></div>}
 {rows.map((n,i)=>{const t=current(n);return <div key={i} className="reviewPart logEntry"><div className="toolTitle"><strong>{verdicts[n.mark]}</strong><i/><small>{referenceOf(n)}</small></div><div>{n.desc}</div>{n.memo&&<p>{n.memo}</p>}{t&&!n.history?<B i={ArrowUpRight} label="返回此处" on={()=>{jumpTo(p,d,t);launchTool(w,'review')}}/>:<small>{n.history?'操作历史':'内容或位置已变化，原结论不计入进度'}</small>}</div>})}</div>
 <div className="dockFoot"><B i={FileDown} cls="primary" label="导出全部记录 CSV" disabled={!a.length} on={()=>exportNotes(w,p,d)}/></div></>
}
function changeByField(d){
 const paired=d.changes.filter(q=>q.x>=0&&q.y>=0),out=d.map.map(([l,r],k)=>({k,l,r,name:cellLabel(d.lb,r>=0?r:l),hits:[]}));
 for(const q of paired)for(const k of q.changed)if(out[k])out[k].hits.push(q);
 return out.filter(q=>q.hits.length).sort((a,b)=>b.hits.length-a.hits.length)
}
function ImpactTool({p,d,w}){
 const s=selection(p,d),{it:t}=s,stats=useMemo(()=>changeByField(d),[d]),k=t&&d.map[p.cell]?p.cell:s.j;
 const [a,b]=d.map[k]||[-1,-1],before=val(t?.left?.[a]),after=val(t?.right?.[b]);
 const [where,pick]=useState(1),which=!before?1:!after?0:where,v=which?after:before;
 return <div className="toolScroll impactTool">
 <div className="reviewPart"><div className="toolTitle"><strong>哪些列改得最多</strong><i/><small>当前文件对</small></div>
 <small>按列统计两侧都有记录的修改行，点击列可跳至下一处。</small>
 <div className="impactBars">{stats.map(x=><B key={x.k} sel={k===x.k} t={x.name+' · '+x.hits.length+' 行'} on={()=>jumpTo(p,d,x.hits.find(y=>y.idx>(t?.idx??-1))||x.hits[0],x.k)}><span>{x.name}</span><em><b style={{width:(100*x.hits.length/stats[0].hits.length)+'%'}}/></em><strong>{x.hits.length}</strong></B>)}</div>
 {stats.length===0&&<p>没有可统计的字段修改。</p>}<small>另有新增 {d.counts[2]} 行、移除 {d.counts[3]} 行</small></div>
 <div className="reviewPart"><div className="toolTitle"><strong>其他文件中也有这个值吗</strong></div>
 <select className="refColumn" aria-label="查找字段" value={k} disabled={!t} onChange={e=>pickDiff(p,d,t,+e.target.value)}>{d.map.map(([l,r],j)=><option key={j} value={j}>{cellLabel(r>=0?d.lb:d.la,r>=0?r:l)} · {val(t?.right?.[r]??t?.left?.[l]).slice(0,30)||"空"}</option>)}</select>
 {before||after?<>{before===after?<div className="sameValue"><small>左右相同</small><strong>{before}</strong></div>:<div className="valueChoice">{[before,after].map((x,j)=><B key={j} sel={j===which} disabled={!x} on={()=>pick(j)}><small>{j?'右侧':'左侧'}</small><strong>{x||'—'}</strong></B>)}</div>}
 {before&&after&&before!==after&&<div className="transitionStats">本列相同改法<i/><span>{d.changes.filter(x=>x.x>=0&&x.y>=0&&val(x.left?.[a])===before&&val(x.right?.[b])===after).length} 行</span></div>}
 <EqualValues value={v} skip={[d.a.id,d.b.id]} preferred={p.batch?batchBy(p.batch)?.right:null}/></>:<small>请选择包含值的字段。</small>}</div>
 </div>
}
function EqualValues({value,skip,preferred}){
 const [all,set]=useState(!preferred),files=project.docs.filter(f=>!skip.includes(f.id)&&usable(f)&&f.draft==null&&(all||preferred?.includes(f.id))),state=JSON.stringify(files.map(f=>[f.id,f.rev,f.si,f.path]));
 const hits=useMemo(()=>{
  if(!value)return [];
  const out=[];
  for(const f of files)for(const ws of f.sheets){
   const cells=[];let count=0;
   for(let i=Math.max(0,...(ws.head||[]));i<ws.rows.length;i++)for(let j=0;j<ws.rows[i].length;j++){
    if(val(ws.rows[i][j])===value){count++;if(cells.length<5)cells.push({i,j})}
   }
   if(count)out.push({f,ws,cells,count})
  }
  return out
 },[value,state,project]);
 if(!value)return <small>请选择非空单元格。</small>;
 return <div className="refsBoard">
 {preferred&&<select aria-label="同值检索范围" value={all?'all':'changed'} onChange={e=>set(e.target.value==='all')}><option value="changed">修订包中其他文件</option><option value="all">工程中其他文件</option></select>}
 <div className="refCount"><span>检查 {files.length} 份文件</span><i/><b>{hits.reduce((n,x)=>n+x.count,0)} 处相同值</b></div>
 <small>按单元格显示值精确匹配，跳过表头。相同值仅供追查，不能证明存在依赖。</small>
 {hits.slice(0,60).map(({f,ws,cells,count})=><div className="refFile" key={f.id+ws.name}><div className="inline"><Mark f={f}/><strong title={f.path}>{label(f)}</strong><i/><small>{count} 处</small></div>
 <small>{folder(f)} · {ws.name}</small>
 <div>{cells.map(({i,j})=><B key={i+'/'+j} cls="plain" t={'打开 '+f.path+' '+col(j)+(i+1)} on={()=>jumpRule(f,ws.name,i,j)}>{col(j)+(i+1)}<ArrowUpRight/></B>)}{count>5&&<small>仅列前 5 处</small>}</div></div>)}
 {hits.length>60&&<small>展示前 60 张匹配表。</small>}</div>
}
function LookupTool({f}){
 return <div className="toolScroll"><div className="reviewPart"><div className="toolTitle"><strong>工程同值检索</strong><i/>{col(f.c)+(f.r+1)}</div>
 <p className="searchVal">{val(matrix(f)[f.r]?.[f.c])}</p>
 <EqualValues value={val(matrix(f)[f.r]?.[f.c])} skip={[f.id]}/></div></div>
}
function CheckTool({f}){
 const res=resultOf(f),r=getRowState(res,f.r),p=res.db.plan;
 return <><div className="toolScroll"><div className="reviewPart"><div className="toolTitle"><strong>第 {f.r+1} 行</strong><i/><span className={'ruleTag '+r.level}>{ruleLabel[r.level]||'未检查'}</span></div>
 {r.issues.map((x,i)=><div className="issueDetail" key={i}><div className="toolTitle"><strong>{x.name||x.why}</strong><i/><B cls="plain" on={()=>choose(f,f.r,x.j,true)}>{col(x.j)+(f.r+1)}<ArrowUpRight/></B></div><span className={'ruleTag '+x.level}>{x.why}</span><p>当前值　{val(x.value)||'空'}</p>{x.want&&<p>要求　{val(x.want)}</p>}{x.addr&&<B i={BookOpen} cls="refLink" on={()=>origin(x.addr)}>{doc(x.addr.file).path} · {addrName(x.addr)}</B>}</div>)}
 {!r.issues.length&&<p>{res.db.errors[0]||(f.r<p.start-1?'位于数据起始行之前。':!r.level?'此行为空。':'此行已通过所映射的规则。')}</p>}</div>
 <div className="reviewPart"><div className="toolTitle"><strong>检查依据</strong></div>
 <p>{label(f)} · {p.sheet}</p><p>标识列 {col(p.command)} · 第 {p.start} 行起</p><p>{p.catalogs.map(x=>x.scope).join(' / ')}</p><B i={SlidersHorizontal} label="查看映射" on={()=>configureRule(f)}/></div></div>
 <div className="dockFoot"><B cls="primary" i={ClipboardCheck} label="查看全表检查结果" on={()=>openChecks(f)}/></div></>
}
function localAnswer(w,question){
 const p=current(),f=now(),q=question.trim();
 if(p){
  const d=getDiff(p),t=selected(p,d);
  if(/列|影响|分布/.test(q))return '两侧都存在的行中，'+(changeByField(d).map(x=>x.name+' 改了 '+x.hits.length+' 行').join('，')||'没有字段修改')+'。新增与移除另计。';
  if(/审阅|进度|确认|剩/.test(q)){const s=reviewStats(w,p,d);return '当前文件对有 '+d.changes.length+' 处差异，已认可 '+s.accepted+' 处，待确认 '+s.held+' 处，未审阅 '+s.open.length+' 处。'}
  if(/当前|这行|选中/.test(q))return t?referenceOf(t)+' · '+names[t.type]+'\n'+describeDiff(d,t):'没有选中行。';
  if(/差异|摘要|统计/.test(q))return '当前文件对共 '+d.items.length+' 个对齐行，修改 '+d.counts[1]+' 行，新增 '+d.counts[2]+' 行，移除 '+d.counts[3]+' 行。'
 }else if(f){
  const res=resultOf(f),r=getRowState(res,f.r);
  if(/参数|校验|检查/.test(q))return !res?'此工作表尚未绑定指令表。':res.db.errors[0]||r.issues.map(x=>col(x.j)+(f.r+1)+' '+x.why+' '+x.want).join('\n')|| (r.cmd?describe(r.cmd)||'此指令无参数。':'所选行没有可核对的指令。');
  if(/当前|这行|选中/.test(q))return label(f)+' · 第 '+(f.r+1)+' 行\n'+(matrix(f)[f.r]||[]).map((x,j)=>col(j)+' '+val(x)).join('　')
 }
 if(/文件|编码|来源/.test(q))return (p?[doc(p.left),doc(p.right)]:[f]).map(x=>x.path+' · '+abbrev(x)+' · '+dimensions(x)).join('\n');
 return '本地查询只支持界面列出的统计和当前选择，可点上方示例提问。'
}
function QueryTool({t,visible}){
 const session=t.session,snap=React.useSyncExternalStore(session.subscribe,session.getSnapshot);
 const labels={title:t.title,description:'按当前选择和文件内容做本地查询，不连接模型。',prompt:'询问当前选择或统计…',user:'我',assistant:'本地查询',local:'离线',busy:'查询中',cancel:'取消',send:'查询',clear:'清空',error:'查询失败'};
 return <div onInput={e=>{if(e.target.tagName==='TEXTAREA')t.draft=e.target.value}} hidden={!visible} className="dockQuery" role="tabpanel" aria-label={t.title}><AssistantPanel labels={labels} prefix={'local-'+t.id} suggestions={current()?['哪些列改动最多？','还有几处未审阅？','当前行改了什么？']:['当前行内容','参数检查','文件编码']} {...snap} allowRemote={false} allowContext={false} onClear={()=>{t.draft="";session.clear()}} onCancel={session.cancel} onSend={q=>{t.draft="";return session.send(q)}}/></div>
}

import './studio8.css';
import './studio11.css';
import {pathFilter} from './path-filter.mjs';
let fileQuery='';
const filteredFolders=new Set();
function updateFilter(value){
 fileQuery=value;filteredFolders.clear();selections.delete('source');
 const list=by('.listing8 .nodes8');if(list)list.scrollTop=0;
 redraw()
}
function Highlight({path,start=0,text=path,filter}){
 if(!filter?.active)return text;
 const nodes=[];let i=0;
 for(const [a,b] of filter.ranges(path)){
   const left=Math.max(a-start,0),right=Math.min(b-start,text.length);
   if(right<=left)continue;
   nodes.push(text.slice(i,left),<mark key={left}>{text.slice(left,right)}</mark>);i=right
 }
 return <>{nodes}{text.slice(i)}</>
}
function FileFilter({results,filter,listRef}){
 const clear=()=>{updateFilter('');$('fileFilter')?.focus()};
 function key(e){
   if(e.nativeEvent.isComposing||e.key==='Process')return;
   const first=()=>listRef.current?.querySelector('[data-pick] button');
   if(e.key==='Escape')fileQuery?clear():$('grid')?.focus();
   else if(e.key==='Enter')first()?.click();
   else if(e.key==='ArrowDown')first()?.focus();
   else return;
   e.preventDefault();e.stopPropagation()
 }
 return <div className="fileFilter" role="search" aria-label="工程文件筛选">
   <Search/><input id="fileFilter" aria-label="筛选文件名或路径" placeholder="筛选文件名或路径" autoComplete="off" value={fileQuery} onChange={e=>updateFilter(e.target.value)} onKeyDown={key}/>
   {filter.active&&<small role="status">{results.length}/{project.docs.length}</small>}
   {fileQuery&&<B i={X} t="清空文件筛选" on={clear}/>}
 </div>
}
import { LayoutPanelLeft, Rows2, GalleryVerticalEnd, Grid2X2, Pin, PanelLeftClose, ChevronsDownUp, Maximize, Eye, ZoomIn, Command, ListCollapse, Filter, ArrowDownUp, Target, PanelTop, FileSearch2 } from 'lucide-react';
let hideActivity=false,section='files',overlay='',overview='',resumeView='',railTop=false,sideFilter='all',workspace='标准',savedLayout=null,scale=100,globalQuery='',prefixTime=0;
const viewOptions=new Map(),positions=new Map(),overviewPositions=new Map();
function optionsFor(x){
 const id=x?.id||'';if(!viewOptions.has(id))viewOptions.set(id,{filter:'all',expanded:new Set(),hidden:new Set(),freeze:false});return viewOptions.get(id)
}
const filters={all:'全部行',changes:'仅差异',context:'差异及前后 3 行',1:'仅修改',2:'仅新增',3:'仅移除'};
function filterRows(p,v){const x=optionsFor(p);x.filter=v;x.expanded.clear();p.only=v==='changes';jump=true;redraw()}
function clearWorkspace(){selections.clear();fileQuery='';filteredFolders.clear();
 hideActivity=false;section='files';overview=resumeView=overlay=globalQuery='';sideFilter='all';workspace='标准';savedLayout=null;
 positions.clear();viewOptions.clear();overviewPositions.clear()
}
function scrollKey(){return active+'|'+(current()?variant:now()?.si)+'|'+overview}
function remember(){const el=by('main .ait-ui-grid-region');if(el&&active)positions.set(scrollKey(),[el.scrollLeft,el.scrollTop])}
function togglePop(name){findOpen=false;find='';overlay=overlay===name?'':name;menu=null;redraw()}
function pickSection(id,force=false){if(!force&&tree&&section===id){tree=false}else{hideActivity=false;tree=true;section=id;if(innerWidth<1030)side=false}if(section==='search')setTimeout(()=>$('globalFind')?.focus(),0);redraw()}
function setWorkspace(k){
 if(savedLayout){({tree,side,showMap,density,section,scale,workspace,railTop}=savedLayout);savedLayout=null;if(!k||k===workspace){redraw();return}}
 if(['专注','演示'].includes(k)){savedLayout={tree,side,showMap,density,section,scale,workspace,railTop};tree=false;side=false;showMap=false;if(k==='演示'){density='spacious';scale=120}}
 else{tree=innerWidth>=820;side=k==='审阅'&&innerWidth>=1020;showMap=k!=='编写';section=k==='审阅'?'compare':'files';scale=100;density='comfortable'}
 workspace=k||'标准';redraw()
}
function showOverview(mode){
 if(!mode){overview='';jump=true;redraw();return}
 if(!batchNow()){run('newBatch');return}
 if(!current()?.batch){const pair=links(batchNow()).find(p=>usable(doc(p.left))&&usable(doc(p.right)));if(!pair)return notify('请先完成至少一组文件对应');open(pair.id);if(current()!==pair)return}
 remember();overview=mode;resumeView='';overlay='';findOpen=false;find='';redraw()
}
function openOverviewPair(x,t){const v=overview;open(x.id);if(current()!==x)return;resumeView=v;optionsFor(x).filter='all';x.only=false;if(t)jumpTo(x,getDiff(x),t);else jump=true;redraw()}
function goPosition(s){
 const p=current(),f=now(),n=Number(s)-1;
 if(!Number.isInteger(n)||n<0)return false;
 if(p){const d=getDiff(p);if(!d.items[n])return false;jumpTo(p,d,d.items[n])}
 else if(f&&n<10000){choose(f,n,f.c,true)}else return false;return true
}
function version(f,p){
 const b=batchBy(p.batch),s=b?(p.left===f.id?b.baseName:b.revName):folder(f);
 return s?.match(/[RV]\d+(?:\.\d+)?(?=\.zip$|$)/i)?.[0]||(s==='工程根目录'?'':s?.split('/').at(-1))
}
function listOptions(e){showList([['纯文件树',()=>flipRail('tree'),railMode==='tree'?Check:FolderTree],['工作台',()=>flipRail('work'),railMode==='work'?Check:PanelLeft],['设置工程基线…','baseline',Flag],['打开工程…','projectOpen',FolderOpen],['工程管理…','project',Layers],['软件设置…','prefs',Settings2]],e)}
function openFilesMenu(e){showList([['新建文件','new',FilePlus2],['导入文件…','files',Files],['导入压缩包…','archive',FileArchive],['打开文件夹…','folder',FolderInput],['打开工程…','projectOpen',PackageOpen]],e)}

const sections={files:['文件',Files],compare:['对比',GitCompareArrows],search:['搜索',Search],command:['指令',BookOpenText],checks:['检查',ClipboardCheck]};
const pairFilter={all:'全部文件',changed:'有差异',pending:'待处理',single:'单侧文件',moved:'路径变更'};
import {emptySelection,selectOne,selectGroup,groupState} from './selection.mjs';
import {CheckSquare2,Square,SquareMinus, Sparkles, Plug, Power, MousePointer2, FolderCheck, FileCheck, BrainCircuit} from 'lucide-react';
const selections=new Map();
function SelectionBox({state,label,on}){
 return <input type="checkbox" className="treeCheck" checked={state==='all'} aria-label={'选择 '+label} title={'选择 '+label} ref={el=>{if(el)el.indeterminate=state==='mixed'}} onChange={()=>{}} onClick={e=>{e.stopPropagation();on(e)}}/>
}
function selectionUI({key,file,scope,match,results,b,listRef}){
 const entries=file?results:scope?match:[],id=t=>file?t.id:t.p?.id||t.l||t.r;
 const byId=new Map(entries.map(t=>[id(t),t]));
 const sk=file?'source':scope?'mapped/'+key+'/'+sideFilter:'other';
 const old=selections.get(sk)||emptySelection();
 const state={...old,ids:new Set([...old.ids].filter(k=>byId.has(k)))};
 const selected=[...state.ids].map(k=>byId.get(k)),n=selected.length,visible=()=>[...(listRef.current?.querySelectorAll('[data-pick]')||[])].map(x=>x.dataset.pick);
 const update=(v,multi=true)=>{selections.set(sk,{...v,multi:multi&&v.ids.size>0});redraw()};
 const reset=()=>update(emptySelection());
 const one=(e,entry,go,checkbox=false)=>{
   const multi=e.ctrlKey||e.metaKey||checkbox;
   const change=selectOne(checkbox&&!state.multi&&!e.shiftKey?emptySelection():state,id(entry),visible(),{toggle:multi&&(!e.shiftKey||e.ctrlKey||e.metaKey),range:e.shiftKey});
   update(change,multi||e.shiftKey);
   if(!multi&&!e.shiftKey)go()
 };
 const box=(t,label)=><SelectionBox label={label} state={state.multi&&state.ids.has(id(t))?'all':'none'} on={e=>one(e,t,null,true)}/>;
 const group=(items,label)=><SelectionBox label={label} state={state.multi?groupState(state.ids,items.map(id)):'none'} on={()=>update(selectGroup(state.multi?state:emptySelection(),items.map(id)))}/>;
 function openMany(){
    if(project.docs.some(x=>x.draft!=null))return notify('请先应用或还原原文修改');
    const ids=selected.map(x=>file?x.id:id(x)).filter(k=>doc(k)?!doc(k).missing:cmp(k)&&![cmp(k).left,cmp(k).right].some(v=>doc(v).missing));
    if(!ids.length)return notify('所选文件均需重新定位');
    for(const k of ids)if(!tabs.includes(k))tabs.push(k);
    open(ids[0]);reset();if(ids.length!==n)notify('已跳过未连接的文件')
 }
 const pairs=scope?selected.map(x=>x.p).filter(Boolean):[];
 function compareTwo(){
   const [a,b]=selected;
   if(isBase(b)&&!isBase(a))pair(b.id,a.id);else pair(a.id,b.id);
   reset()
 }
 const actions=[['打开所选',openMany,Files],...(file?[
   ['对比两份文件',compareTwo,GitCompareArrows,n!==2||selected.some(x=>x.missing)],
   ['加入工程基线…',()=>dialog('baseline',{ids:[...new Set([...(project.baseIds||[]),...selected.map(x=>x.id)])]}),Flag,selected.some(x=>x.missing)]
 ]:[
   ['批量对比所选（'+pairs.length+'）',()=>runBatch(b,pairs),Play,!pairs.length||!!task],
   ['仅勾选这些配对',()=>{for(const p of links(b))p.enabled=pairs.includes(p);touch();showBatch(b)},ListChecks,!pairs.length||!!task]
 ]),['清除选择',reset,X]];
 const context=(e,t,fn)=>{if(state.multi&&state.ids.has(id(t))){e.preventDefault();showList(actions,e)}else fn()};
 function keyboard(e){
   const ctrl=e.ctrlKey||e.metaKey, row=e.target.closest('[data-pick]'),k=e.key.toLowerCase();
   if(!scope&&!file||e.target.matches('input:not(.treeCheck),select,textarea'))return;
   if(ctrl&&k==='a'){update({ids:new Set(byId.keys()),pivot:visible()[0]})}
   else if(k==='escape'){reset()}
   else if(!row)return;
   else if(k===' '){one(e,byId.get(row.dataset.pick),null,true)}
   else if(k==='enter'&&state.multi){openMany()}
   else if(['arrowup','arrowdown','home','end'].includes(k)){
     const all=visible(),at=all.indexOf(row.dataset.pick),next=all[k==='home'?0:k==='end'?all.length-1:Math.max(0,Math.min(all.length-1,at+(k==='arrowup'?-1:1)))];
     const el=[...listRef.current.querySelectorAll('[data-pick]')].find(x=>x.dataset.pick===next);
     el?.querySelector('button')?.focus();
     if(!ctrl||e.shiftKey)update(selectOne({...state,pivot:state.pivot||row.dataset.pick},next,all,{toggle:ctrl,range:e.shiftKey}),true)
   }else return;
   e.preventDefault();e.stopPropagation()
 }
 const bar=!state.multi||!n?null:<div className="bulkLine">
  {group(entries,'全部') }<span>{n} 项{scope&&pairs.length!==n?' · '+pairs.length+' 对':''}</span><i/>
  {scope?<B i={Play} t={'对比所选 '+pairs.length+' 对'} disabled={!!task||!pairs.length} on={()=>runBatch(b,pairs)}/>:n===2?<B i={GitCompareArrows} t="对比两份文件" disabled={selected.some(x=>x.missing)} on={compareTwo}/>:<B i={Files} t="打开所选" on={openMany}/>}
  <B i={Ellipsis} t="对所选项操作" on={e=>showList(actions,e)}/><B i={X} t="清除选择" on={reset}/>
 </div>;
 return {id,box,one,group,keyboard,bar,context,selected:t=>state.multi&&state.ids.has(id(t))?' pickedItem':'',all:()=>update({ids:new Set(byId.keys()),pivot:visible()[0]})}
}
function Tree(){
 const f=now(),p=current(),b=batchNow(),scope=section==='compare',file=section==='files';
 const listRef=useRef();useLayoutEffect(()=>{const el=listRef.current?.querySelector('.active8');if(el)el.scrollIntoView({block:'nearest'})},[section,active,tree,railMode]);
 const all=scope&&b?tableRows(b):[],match=all.filter(t=>sideFilter==='all'||(sideFilter==='changed'?t.kind==='changed':sideFilter==='pending'?['waiting','issue','suggest','candidate','conflict'].includes(t.kind):sideFilter==='single'?['removed','added'].includes(t.kind):t.p&&rel(b,t.l)!==rel(b,t.r)));
 const filter=useMemo(()=>pathFilter(file?fileQuery:''),[file,fileQuery]);
 const results=filter.active?project.docs.filter(x=>filter.hits(x.path)):project.docs;
 const folders=filter.active?filteredFolders:collapsed;
 const key=scope?b?.id||'pairs':'files',prefix='rail/'+key+'/';const sel=selectionUI({key,file,scope,match,results,b,listRef});
 const toggle=k=>{folders.has(k)?folders.delete(k):folders.add(k);redraw()};
 const activity=<div className="activity8">{Object.entries(sections).map(([id,[name,Icon]])=><B key={id} t={name+'视图'} i={Icon} sel={tree&&section===id} aria-pressed={tree&&section===id} on={()=>pickSection(id,railTop)}/>)}<i/><B i={Layers} t="工程管理" k="project"/><B i={SlidersHorizontal} t="侧栏设置" on={listOptions}/></div>;
 function fileEntry(x,indent,inherited){
  const tag=x.id===p?.left?'左':x.id===p?.right?'右':'';
  return <div key={x.id} data-pick={x.id} className={'entry8 '+sel.selected(x)+' '+(x===f||x.id===anchor?'active8':'')} onContextMenu={e=>sel.context(e,x,()=>fileMenu(e,x))} style={{paddingLeft:indent}}>
  {sel.box(x,x.path)}<B t={x.path} on={e=>sel.one(e,x,()=>{if(anchor&&anchor!==x.id){pair(anchor,x.id);return}anchor='';open(x.id)})}><Mark f={x}/><span><Highlight path={x.path} start={x.path.length-label(x).length} text={label(x)} filter={filter}/></span>{unsavedFile(x)&&<b className="dot"/>}{(x.missing||x.pending||x.changed)&&<AlertCircle className="warn"/>}{!inherited&&isBase(x)&&<Flag className="pin"/>}{tag&&<small>{tag}</small>}</B><B cls="hover8" i={Ellipsis} t={'管理 '+x.path} on={e=>fileMenu(e,x)}/></div>
 }
 function pairEntry(t,indent){
  const {l,r,kind,p:q,v}=t,id=r||l,changed=q&&rel(b,l)!==rel(b,r),path=rel(b,id),title=q?rel(b,l)+' → '+rel(b,r):path;
  const conf=['suggest','conflict','candidate'].includes(kind),Ico=changed?ArrowLeftRight:kind==='added'?Plus:kind==='removed'?Minus:conf?AlertCircle:FileDiff;
  const mark=kind==='added'?'新增':kind==='removed'?'移除':conf?'待配':kind==='issue'?'核对':kind==='waiting'?'待比':kind==='same'?'✓':v?.changed||'列';
  const alt=e=>{e.preventDefault();showList([...(q?[['打开对比',()=>open(q.id),FileDiff]]:[]),...(l?[['打开基线文件',()=>open(l),Flag],['调整文件对应…',()=>dialog('mapFile',{b,t}),Link2,!!task]]:[]),...(r?[['打开修订文件',()=>open(r),FilePenLine]]:[]),...(q?[['解除对应…',()=>ask('解除文件对应',title+'。保留两份源文件，移除当前对应关系。',()=>{linkFiles(b,l,null);showBatch(b)},'解除对应'),Unlink2,!!task]]:[]),['全部文件对应',()=>showBatch(b),ListTree]],e)};
  const go=()=>q?open(q.id):conf&&l?dialog('mapFile',{b,t}):open(id);
  return <div key={l||r} data-pick={sel.id(t)} className={'entry8 '+kind+sel.selected(t)+(q===p&&p||id===f?.id||l&&l===f?.id?' active8':'')} style={{paddingLeft:indent}} onContextMenu={e=>sel.context(e,t,()=>alt(e))}>{sel.box(t,title)}<B t={title} on={e=>sel.one(e,t,go)}><Ico/><span>{base(path)}</span><small>{mark}</small></B><B cls="hover8" t={'管理对应 '+path} i={Ellipsis} on={alt}/></div>
 }
 function group(k,name,Icon,indent,count,child,items){
  const shut=folders.has(k);
  return <React.Fragment key={k}><div className="branchPick" style={{paddingLeft:indent}}>{items&&sel.group(items,name)}<B cls="folder8" aria-expanded={!shut} t={name} on={()=>toggle(k)}>{shut?<ChevronRight/>:<ChevronDown/>}<Icon/><span>{filter.active&&items?<Highlight text={name} start={k.length-prefix.length-name.length} path={items[0].path} filter={filter}/>:name}</span>{count!==''&&<small>{count}</small>}</B></div>{!shut&&child()}</React.Fragment>
 }
 function children(items,path='',depth=0,inherited=false){
  const branches=new Map(),leaves=[],indent=7+depth*13;
  for(const t of items){const k=(scope?rel(b,t.r||t.l):t.path).slice(path.length).split('/');if(k.length===1){leaves.push(t);continue}if(!branches.has(k[0]))branches.set(k[0],[]);branches.get(k[0]).push(t)}
  return <>{Array.from(branches,([n,rows])=>group(prefix+path+n,n,!scope&&!inherited&&rows.every(isBase)?Flag:Folder,indent,scope?'':rows.length,()=>children(rows,path+n+'/',depth+1,!scope&&rows.every(isBase)),rows))}{leaves.map(x=>scope?pairEntry(x,indent+14):fileEntry(x,indent+14,inherited))}</>
 }
 const standalone=project.pairs.filter(x=>!x.batch),favorites=standalone.filter(x=>x.saved);
 const list=items=>items.map(x=><B cls="jump8" i={doc(x.id)?FileText:GitCompareArrows} key={x.id} sel={x.id===active} t={doc(x.id)?.path||tabLabel(x)} on={()=>open(x.id)}><span>{doc(x.id)?label(x):groupName(x)}</span></B>);
 const collapseAll=()=>{const keys=(scope?match:results).flatMap(t=>{const path=(scope?rel(b,t.r||t.l):t.path).split('/').slice(0,-1);return path.map((_,i)=>prefix+path.slice(0,i+1).join('/'))});const flag=keys.some(k=>!folders.has(k));for(const k of keys)flag?folders.add(k):folders.delete(k);redraw()};
 const more=e=>showList([['新建版本对比…','newBatch',FolderSync],['选择两个文件…','pair',GitCompareArrows],['文件对应与批量结果','batch',ListTree,!b],['设置工程基线…','baseline',Flag],['瀑布浏览',()=>showOverview('water'),GalleryVerticalEnd,!b],['版本矩阵',()=>showOverview('matrix'),Grid2X2,!b]],e);
 return <Sidebar label="工程资源" className={'nav8'+(railTop?' horizontal8':'')} width={tree?paneWidth:40} resize={tree?{value:paneWidth,min:215,max:390,label:'调整工程侧栏宽度',onChange:v=>{paneWidth=v;redraw()},onReset:()=>{paneWidth=269;redraw()}}:undefined}>
 {activity}{tree&&<section className="listing8" onKeyDown={sel.keyboard}><div className="cap8"><strong>{file?(railMode==='tree'?'文件':'工作台'):scope?'版本对比':sections[section][0]}</strong><i/>
 {(file&&results.length>0||scope&&match.length>0)&&<B i={ListChecks} t="选择全部" on={sel.all}/>}{file&&<B i={Plus} t="添加文件" on={openFilesMenu}/>}{scope&&<B i={FolderSync} t="新建版本对比" k="newBatch"/>}{(file||scope)&&<B i={ChevronsDownUp} t="折叠或展开全部目录" on={collapseAll}/>}
 {scope&&b&&<B t="筛选文件对" i={ListFilter} sel={sideFilter!=='all'} on={e=>showList(Object.entries(pairFilter).map(([k,name])=>[name,()=>{sideFilter=k;redraw()},sideFilter===k?Check:null]),e)}/>}<B i={Ellipsis} t="侧栏选项" on={scope?more:listOptions}/></div>
 {file&&<FileFilter filter={filter} results={results} listRef={listRef}/>}
 {scope&&b&&<div className="scope8"><B t="切换版本对比" on={e=>showList([...batches().map(v=>[v.name,()=>{sideFilter='all';showBatch(v)},v===b?Check:GitCompareArrows]),['新建版本对比…','newBatch',Plus]],e)}><span>{b.baseName.match(/[RV]\d+(?=\.zip$|$)/i)?.[0]||b.baseName} → {b.revName.match(/[RV]\d+(?=\.zip$|$)/i)?.[0]||b.revName}</span><ChevronDown/></B><B cls="toResults8" t="文件对应与批量结果" sel={route==='batch'} on={()=>showBatch(b)}>文件对应</B></div>}
 {scope&&sideFilter!=='all'&&<B cls="reset8" i={X} on={()=>{sideFilter='all';redraw()}}>{pairFilter[sideFilter]} · {match.length}</B>}
 {sel.bar}<div className="nodes8" key={section+key} ref={listRef}>
 {file?<>{anchor&&<B i={X} cls="reset8" label="再选一份文件对比" on={()=>{anchor='';redraw()}}/>}
 {!filter.active&&railMode==='work'&&<>{!!tabs.length&&group('opened','已打开',FileStack,6,tabs.length,()=>list(tabs.map(id=>doc(id)||cmp(id)).filter(Boolean)))}{!!favorites.length&&group('saved','已保存的对比',GitCompareArrows,6,favorites.length,()=>list(favorites))}{!!batches().length&&group('batches','版本对比',Layers,6,batches().length,()=>batches().map(v=><B key={v.id} cls="jump8" i={FolderSync} on={()=>showBatch(v)}><span>{v.name}</span></B>))}</>}
 {filter.active&&!results.length?<div className="filterEmpty"><FileSearch2/><span>没有匹配的文件</span><B label="清空筛选" on={()=>updateFilter('')}/></div>:project.docs.length?(railMode==='tree'||filter.active?children(results):group('allFiles','工程文件',Folder,6,project.docs.length,()=>children(project.docs))):<div className="empty8"><B i={FolderOpen} label="打开文件或工程" k="open"/><B i={FilePlus2} label="新建文件" k="new"/></div>}</>:scope?<>{b&&children(match)}{b&&!match.length&&<p>当前筛选没有结果</p>}{!!standalone.length&&group('standalone','文件对比',GitCompareArrows,5,standalone.length,()=>list(standalone))}{!b&&<div className="empty8"><B label="批量对比两个版本" k="newBatch" i={FolderSync}/><B label="选择两个文件" k="pair" i={FileDiff}/></div>}</>:section==='search'?<SearchTree/>:<RuleTree f={f||editable()}/>}</div></section>}
 </Sidebar>
}
function SearchTree(){
 const q=clean(globalQuery.trim()),hits=[];
 if(q)for(const x of project.docs){if(clean(x.path).includes(q))hits.push([x,-1,0,x.path]);if(!x.missing)for(const [i,row] of matrix(x).entries()){const j=row.findIndex(v=>clean(val(v)).includes(q));if(j>=0)hits.push([x,i,j,val(row[j])]);if(hits.length>=150)break}if(hits.length>=150)break}
 return <div className="listTools8"><input type="search" id="globalFind" value={globalQuery} placeholder="查文件路径或单元格" onChange={e=>{globalQuery=e.target.value;redraw()}}/><small>{q?hits.length+' 个结果'+(hits.length>=150?' · 已截取':''):'搜索工程中各文件的当前工作表'}</small>{hits.map(([x,i,j,s])=><B key={x.id+i} t={x.path+' · '+s} on={()=>{open(x.id);if(i>=0&&now()===x){x.raw=false;choose(x,i,j,true)}}}><span>{label(x)}{i>=0&&' · '+col(j)+(i+1)}<small>{s}</small></span></B>)}</div>
}
function RuleTree({f}){
 const checks=section==='checks',items=(project.plans||[]).filter(v=>doc(v.target)&&!doc(v.target).missing),target=f&&!f.missing?f:doc(items[0]?.target);
 return <div className="listTools8">{target&&<B i={checks?ClipboardCheck:TableProperties} on={()=>checks?openChecks(target,true):configureRule(target)}>{checks&&items.length?'检查全部映射':'设置指令表映射'}</B>}
 {!items.length&&<p>打开序列文件，映射指令表后可按分系统查看指令与检查结果。</p>}
 {items.map(v=>{const x=doc(v.target),res=resultsFor(v);return <React.Fragment key={v.target+v.sheet}><B i={FileText} t={x.path+' · '+v.sheet} on={()=>jumpRule(x,v.sheet,v.start-1,v.command,true)}><span>{label(x)}</span></B>
 {checks?<>{res.db.errors.length>0&&<B on={()=>configureRule(x)}>核对映射</B>}<small>需修正 {res.states.error}　待核对 {res.states.review}</small>{res.records.filter(r=>r.issues.length).slice(0,50).map(r=><B cls={'issue8 '+r.level} key={r.i} on={()=>{jumpRule(x,v.sheet,r.i,r.issues[0].j??v.command);summon('check')}}><span>{r.i+1} · {r.issues[0].why}<small>{r.issues[0].want}</small></span></B>)}</>:<>{v.catalogs.map((c,i)=><B key={i} i={BookMarked} on={()=>open(c.source)}><span>{c.scope}<small>{doc(c.source)?.path}</small></span></B>)}<B i={ListPlus} on={()=>{if(now()!==x||sheet(x).name!==v.sheet)jumpRule(x,v.sheet,v.start-1,v.command,true);openCommand(x)}}>选择指令与参数</B></>}</React.Fragment>})}</div>
}
function source8(f,p){
 const v=version(f,p),l=f.id===p.left;
 return <div className="src">{isBase(f)?<B cls="pinned plain" t="管理工程基线" k="baseline"><Flag/>基线</B>:<small>{p.batch?'修订':l?'左':'右'}</small>}{v&&<small title={folder(f)}>{v}</small>}<B cls="plain" on={()=>open(f.id)} t={'编辑 '+f.path}><strong>{label(f)}</strong>{unsavedFile(f)&&<b className="dot"/>}</B><i/><B cls="codec8" t={'读取设置 · '+label(f)} on={()=>dialog('read',{f})}>{abbrev(f)}<ChevronDown/></B></div>
}
function StudioActions({p,f}){
 const d=p&&getDiff(p),it=p&&selected(p,d),hits=p?visible(p,d).filter(t=>t.type):[],n=hits.indexOf(it),x=optionsFor(p||f);
 const display=<B i={Eye} cls="launchPop8 display8" sel={overlay==='display'} t="显示" on={()=>togglePop('display')}>显示<ChevronDown/></B>;
 if(overview)return <>{display}<B i={ListTree} label="文件对应" k="batch"/></>;
 const more=e=>showList([['选择两个文件…','pair',GitCompareArrows],['行列对齐…','settings',SlidersHorizontal],['交换左右','swap',ArrowLeftRight],...(p.batch?[['文件对应与批量结果','batch',ListTree]]:[[p.saved?'取消保留对比':'保留此对比','retain',SaveAll]]),['采用左侧字段',()=>adopt(p,d),ArrowRight,!selection(p,d).possible],['另存右侧文件…','save',Download],['已打开的标签页',()=>togglePop('open'),Files]],e);
 return <div className="actions8">{p&&<>{x.filter!=='all'&&<B cls="filter8" i={X} on={()=>filterRows(p,'all')}>{filters[x.filter]}</B>}<span className="meter8">{n>=0?(n+1)+' / '+hits.length:hits.length+' 处差异'}</span><B t="上一处差异" i={ChevronUp} disabled={!hits.length} on={()=>goDiff(p,d,-1)}/><B t="下一处差异" i={ChevronDown} disabled={!hits.length} on={()=>goDiff(p,d,1)}/></>}
 {f&&<>{locked(f)?<B cls="accent" i={Copy} label="创建工作副本" on={()=>cloneDoc(f)}/>:!planFor(f)&&<B i={BookOpenCheck} on={()=>configureRule(f)}>指令映射</B>}{f.read.kind!=='xlsx'&&<B i={f.raw?Table2:Braces} label={f.raw?'表格':'原文'} on={()=>{if(f.draft!=null)return notify('请先应用或还原原文修改');f.raw=!f.raw;redraw()}}/>}<B i={GitCompareArrows} t={baseCount()&&!isBase(f)?'与基线对比':'文件对比'} on={()=>baseCount()&&!isBase(f)?compareTo(f):run('pair')}/></>}
 {active?<><B disabled={f?.raw} cls="search8" i={Search} t="查找" k="find"/>{display}{p?<>{!side&&<B i={NotebookPen} cls="review8" t="打开审阅" on={()=>summon('review')}/>}<B i={Ellipsis} t="更多对比操作" on={more}/></>:<B i={Ellipsis} t="文件选项" on={e=>fileMenu(e,f)}/>}</>:<><B i={ChevronsUpDown} t="已打开的标签页" on={()=>togglePop('open')}/></>}</div>
}
function Find8({p,f}){
 return <div className="find8"><Search/><SearchBox p={p} f={f}/>{p&&<small>{visible(p,getDiff(p)).length} 行</small>}<B i={X} t="关闭查找" on={()=>{findOpen=false;find='';jump=true;redraw()}}/></div>
}
function HistoryBar({p,f,d}){
 const x=f||d?.b,b=batchBy(p?.batch),ps=b?links(b):[],i=ps.indexOf(p),it=p&&selected(p,d),option=optionsFor(p||f);
 const next=ps.slice(i+1).concat(ps.slice(0,i)).find(z=>z.done&&receipt(z).changed);
 return <StatusBar className="workstatus" ariaLabel="当前工作状态" live="polite"
 start={<>{savedLayout&&<B cls="exit8" t="退出临时布局" i={Minimize2} on={()=>setWorkspace()}>退出{workspace}</B>}{overview?<span>只读浏览　·　打开文件对后可审阅</span>:b?<><B i={ChevronLeft} t="上一对文件" disabled={i<=0} on={()=>open(ps[i-1].id)}/><B t="文件对应" on={()=>showBatch(b)}>{i+1} / {ps.length} 对</B><B i={ChevronRight} t="下一对文件" disabled={i>=ps.length-1} on={()=>open(ps[i+1].id)}/><B t="下一对有差异的文件" i={FileDiff} disabled={!next} on={()=>open(next.id)}/></>:<span className={'statusLabel '+(unsavedFile(x)?'unsaved':'')}><b/>{busy?'正在读取':unsavedFile(x)?'有未导出的修改':isBase(x)?'基线只读':project.loose?'本地工作区':'原件未改动'}</span>}</>}
 end={<>{x&&!overview&&<>{p&&unsavedFile(x)&&<b className="warn">副本已修改</b>}<B i={Undo2} t="撤销" disabled={locked(x)||!x.undo.length} k="undo"/><B i={Redo2} t="重做" disabled={locked(x)||!x.redo.length} k="redo"/><B t="定位行" cls="launchPop8" on={()=>togglePop('line')}>{f?col(f.c)+(f.r+1):((it?.idx??-1)+1)+' / '+d.items.length+' 行'}</B>{f?<B t="更改编码或读取设置" k="read">{abbrev(f)}</B>:<B t="对齐设置" k="settings">{modes[p.rows]}</B>}<B t="缩放和密度" cls="launchPop8" on={()=>togglePop('scale')}>{scale}%</B></>}</>}>
 {toast?<span className="toast8">{toast}</span>:overview?batchNow()?.name:p?<div className="diffCounts8"><B cls="launchPop8" t="筛选差异类型" on={()=>togglePop('range')}>{d.problem?'待核实':d.changes.length+' 处差异'}<ChevronDown/></B>{[1,2,3].map(k=><B key={k} t={'筛选'+names[k]} cls={'tone'+k} sel={option.filter===String(k)} on={()=>filterRows(p,option.filter===String(k)?'all':String(k))}>{signs[k]}{d.counts[k]}</B>)}</div>:f?<><span>{dimensions(f)}</span><B k="read" t="设置表头">{header(f)?'表头第 '+header(f)+' 行':'无表头'}</B>{!f.raw&&<B i={Sparkles} t="补全与语言服务" k="assistSettings">{assistance.ai?'AI':assistance.server?'LSP':'补全'}</B>}{!f.raw&&<B i={Plus} k="appendRow" disabled={locked(f)}>添行</B>}{!f.raw&&f.read.kind!=='text'&&<B i={Plus} k="appendCol" disabled={locked(f)}>添列</B>}</>:project.docs.length?project.docs.length+' 份文件　·　基线 '+baseCount()+' 份':'AIT Sequence Studio　·　'+appMeta.version}
 </StatusBar>
}
const layoutIcons={A:SquareSplitHorizontal,B:Rows3,C:ListTree,D:Rows2};
function Pop8(){
 const mode=overlay,p=current(),f=now(),x=optionsFor(p||f),d=p&&getDiff(p),[q,set]=useState(''),[pos,at]=useState(0);
 const runNow=fn=>{overlay='';if(typeof fn==='string')run(fn);else fn();redraw()};
 const item=(name,Icon,fn,sel=false,hint='',disabled=false,stay=false)=><B key={name} i={Icon} sel={sel} disabled={disabled} on={()=>stay?(fn(),redraw()):runNow(fn)}><span>{name}</span>{sel?<Check/>:hint&&<kbd>{hint}</kbd>}</B>;
 const sub=name=><h4>{name}</h4>;
 const range=()=>Object.entries(filters).sort(([a],[b])=>Number(!isNaN(a))-Number(!isNaN(b))).map(([v,s])=>item(s,null,()=>filterRows(p,v),v===x.filter));
 const node=by('button[title="显示"]')?.getBoundingClientRect(),position=mode==='display'||mode==='cols'?{top:Math.min(73,innerHeight*.14),right:Math.max(6,Math.min(innerWidth-312,innerWidth-(node?.right||innerWidth-10)))}:mode==='space'?{top:35,right:10}:['scale','range'].includes(mode)?{bottom:28,right:Math.min(innerWidth-312,(side&&active?inspectWidth:0)+8)}:undefined;
 const quick=mode==='commands'||mode==='open'||mode==='line';
 function palette(){
  const cmds=[['打开文件或工程','open','Ctrl+O'],['新建文件','new','Ctrl+N'],['保存工程','project','Ctrl+Shift+S'],['设置工程基线','baseline'],['新建版本对比','newBatch'],['选择两个文件对比','pair'],['工程搜索',()=>pickSection('search',true),'Ctrl+Shift+F'],['筛选文件名或路径',filterInTree,'Ctrl+Shift+E'],['补全与语言服务','assistSettings'],['打开文件树',()=>flipRail('tree')],['显示对比树',()=>pickSection('compare',true)],['专注模式',()=>setWorkspace('专注'),'Ctrl+K Z'],['软件设置','prefs'],...(active?[['显示选项',()=>togglePop('display')],['定位行',()=>togglePop('line'),'Ctrl+G'],['切换右栏','right','Ctrl+Shift+B']]:[]),...(p?Object.entries(layouts).map(([k,v],i)=>[v,()=>changeLayout(k),'Alt+'+(i+1)]):[]),...(f?[['指令表映射',()=>configureRule(f)],['检查序列',()=>openChecks(f,true)]]:[])];
  const list=(mode==='commands'||q.startsWith('>')?cmds:[...project.docs.map(y=>[y.path,()=>open(y.id),fmt(y)]),...project.pairs.map(y=>[groupName(y)+' · '+(batchBy(y.batch)?.name||'文件对比'),()=>open(y.id),'对比'])]).filter(([s])=>clean(s).includes(clean(q.replace(/^>/,'').trim()))).slice(0,80);
  const enter=()=>{if(mode==='line'){if(goPosition(q)){overlay='';redraw()}else notify('请输入有效行号')}else if(list[pos])runNow(list[pos][1])};
  return <><input autoFocus value={q} placeholder={mode==='line'?'输入行号，按 Enter 定位':mode==='commands'?'输入命令名称':'按路径打开文件或对比，输入 > 查找命令'} onChange={e=>{set(e.target.value);at(0)}} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Enter'){e.preventDefault();enter()}if(['ArrowDown','ArrowUp'].includes(e.key)&&list.length){e.preventDefault();at((pos+(e.key==='ArrowDown'?1:-1)+list.length)%list.length);requestAnimationFrame(()=>by('.pop8 .sel')?.scrollIntoView({block:'nearest'}))}}}/>{mode==='line'?<small>{p?'对齐行 1 – '+d.items.length:'工作表行 1 – 10000'}</small>:list.length?list.map(([s,fn,h],i)=><B key={i} sel={i===pos} on={()=>runNow(fn)}><span>{s}</span><kbd>{h}</kbd></B>):<p>没有匹配项</p>}</>
 }
 const choices=mode==='cols'?(p?d.map.map(([l,r])=>[l<0?'—':cellLabel(d.la,l),r<0?'—':cellLabel(d.lb,r)].join(' ↔ ')):letters(Math.min(256,f.read.kind==='text'?1:Math.max(7,cols(matrix(f))+1,f.c+1))).map(j=>col(j))):[];
 return <section className={'pop8 '+(quick?'quick8':'')} style={position} role="dialog" aria-label="工作区选项">
 {quick?palette():mode==='space'?<>{sub('工作区布局')}{['标准','编写','审阅','专注','演示'].map((k,i)=>item(k,[LayoutPanelLeft,FilePenLine,NotebookPen,Maximize,PanelTop][i],()=>setWorkspace(savedLayout&&k===workspace?null:k),workspace===k,i===3?'Ctrl+K Z':''))}
 {sub('侧栏')}{item('工程侧栏',PanelLeft,'left',tree,'Ctrl+B')}{item('右侧工具',PanelRight,'right',active&&side,'Ctrl+I',!active||!!overview)}{item('左侧图标横排',PanelTop,()=>{railTop=!railTop;tree=true},railTop)}{item('命令面板',Command,()=>togglePop('commands'),false,'Ctrl+Shift+P')}</>:mode==='scale'?<>{sub('表格字号')}<div className="zoom8">{[85,100,110,120,140].map(v=><B key={v} sel={scale===v} on={()=>{scale=v;redraw()}}>{v}%</B>)}</div>{sub('行高')}{Object.entries({compact:'紧凑',comfortable:'适中',spacious:'宽松'}).map(([v,n])=>item(n,Rows3,()=>{density=v},density===v))}</>:mode==='range'&&p?<>{sub('行范围')}{range()}</>:mode==='cols'?<>{item('返回显示选项',ChevronLeft,()=>togglePop('display'))}{item('显示全部列',Eye,()=>{x.hidden.clear()},false,'',false,true)}{sub(p?'按列对应关系显示':'选择显示列')}{choices.map((s,i)=>item(s,null,()=>{if(x.hidden.has(i))x.hidden.delete(i);else{x.hidden.add(i);if(f&&f.c===i)f.c=choices.findIndex((_,j)=>!x.hidden.has(j))}},!x.hidden.has(i),'',!x.hidden.has(i)&&choices.filter((_,j)=>!x.hidden.has(j)).length<=1,true))}</>:<>
 {p&&<>{sub('文件对比')}<div className="layoutGroup8">{Object.entries(layouts).map(([v,n],i)=>item(n,layoutIcons[v],()=>changeLayout(v),!overview&&variant===v,'Alt+'+(i+1)))}</div>
 {p.batch&&<>{sub('跨文件浏览')}<div className="layoutGroup8">{item('瀑布浏览',GalleryVerticalEnd,()=>showOverview('water'),overview==='water')}{item('版本矩阵',Grid2X2,()=>showOverview('matrix'),overview==='matrix')}</div></>}
 {!overview&&<>{sub('行范围')}{['all','changes','context'].map(v=>item(filters[v],null,()=>filterRows(p,v),v===x.filter))}</>}</>}
 {!overview&&<>{sub('表格')}{p&&item('差异缩略图',MapIcon,'mini',showMap)}{item('自动换行',WrapText,'wrap',wrap)}{item('冻结首列',Pin,()=>{x.freeze=!x.freeze},x.freeze,'',variant==='C'&&!!p)}{item(x.hidden.size?'显示列 · 已隐藏 '+x.hidden.size+' 列':'选择显示列',Columns3,()=>togglePop('cols'),false,'›')}{item('恢复列宽',ArrowLeftRight,()=>{for(const k of Object.keys(gridWidths))if(k.startsWith(active+'.'))delete gridWidths[k]})}{item('缩放与行高',ZoomIn,()=>togglePop('scale'),false,scale+'%')}</>}
 {item('专注模式',Maximize,()=>setWorkspace(workspace==='专注'?null:'专注'),workspace==='专注','Ctrl+K Z')}</>}
 </section>
}
function shortcuts8(e,k,input){
 const ctrl=e.ctrlKey||e.metaKey;
 if(k==='escape'&&overlay){overlay='';redraw();return true}
 if(input)return false;
 if(!ctrl&&k==='z'&&Date.now()<prefixTime){setWorkspace(workspace==='专注'?null:'专注');prefixTime=0;return true}
 if(ctrl&&k==='k'){prefixTime=Date.now()+2500;return true}
 if(ctrl&&k==='p'){togglePop(e.shiftKey?'commands':'open');return true}
 if(ctrl&&e.shiftKey&&k==='e'){filterInTree();return true}
 if(ctrl&&e.shiftKey&&k==='f'){pickSection('search',true);return true}
 if(ctrl&&e.shiftKey&&k==='b'){if(active&&!overview)run('right');return true}
 if(ctrl&&k==='g'&&active&&!overview){togglePop('line');return true}
 if(k==='escape'&&!menu&&!findOpen){if(savedLayout){setWorkspace();return true}if(overview){showOverview('');return true}}
 if(overview||overlay)return true;
 if(k==='f7'&&current()){goDiff(current(),getDiff(current()),e.shiftKey?-1:1);return true}return false
}
function addThird(b){
 try{
  if(!project.demo||batches().some(x=>x.revName==='联试修订_R03'))return;
  const g={id:uid(),name:b.baseName+' → 联试修订_R03',baseName:b.baseName,revName:'联试修订_R03',left:[...b.left],right:[],paths:{},singles:[]},add=[],pairs=[];
  for(const l of b.left)g.paths[l]=rel(b,l);
  for(const [i,id] of b.right.entries()){
   const old=doc(id),path=g.revName+'/'+rel(b,id),k=uid();pathCheck(path);if(old.missing)throw Error('请先连接修订文件');
   const dup=copy(old),rows=matrix(dup);
   if(i===0&&dup.read.kind!=='xlsx'&&rows[2]?.length>=4){rows[2][2]='22 °C';rows[2][3]='第三轮复测';rows.push(['补测 389','TC-08','23 °C','R03 复核']);dup.dirty=true}
   const q=links(b).find(x=>x.right===id),x=loadDoc(path,serialize(dup),copy(dup.read),k);add.push(x);g.paths[k]=rel(b,id);g.right.push(k);
   if(q)pairs.push({...copy(q),id:uid(),right:k,batch:g.id,done:true,sel:null,index:0})
  }
  if(project.docs.length+add.length>500)throw Error('工程文件数量达到上限');
  project.docs.push(...add);project.batches.push(g);project.pairs.push(...pairs);touch();notify('已在示例工程中添加 R03，可打包保存')
 }catch(e){fail(e)}
}
function Overview({p}){
 const b=batchBy(p.batch),water=overview==='water',ref=useRef(),key=overview+b.id,[q,set]=useState(''),[only,setOnly]=useState(false),[fold,setFold]=useState(new Set());
 const groups=[b,...batches().filter(g=>g!==b&&g.left.some(id=>b.left.includes(id)))].sort((u,v)=>batches().indexOf(u)-batches().indexOf(v));
 const matches=s=>clean(s).includes(clean(q));
 useLayoutEffect(()=>{ref.current.scrollTop=overviewPositions.get(key)||0},[]);
 const table=tableRows(b),extra=groups.flatMap(g=>g.right.filter(id=>!links(g).some(z=>z.right===id)).map(id=>({id,g})));
 function cell(g,l){
  const a=links(g).find(x=>x.left===l),v=a?.done?receipt(a):null;
  return <td key={g.id}>{a?<B t={g.revName+' · '+rel(g,a.right)} on={()=>openOverviewPair(a)}>{!v?'待对比':v.problem?'需检查':v.changed?<><b>{v.changed} 处</b>{v.counts[1]>0&&<small className="tone1">±{v.counts[1]}</small>}{v.counts[2]>0&&<small className="tone2">+{v.counts[2]}</small>}{v.counts[3]>0&&<small className="tone3">−{v.counts[3]}</small>}</>:v.structural?'列变化':<><Check/>一致</>}</B>:g.left.includes(l)?<B cls="tone3" on={()=>showBatch(g)}>仅基线 / 待配</B>:'—'}</td>
 }
 const extraRows=new Map();for(const {g,id} of extra){let path=rel(g,id),key=clean(path);if(!extraRows.has(key))extraRows.set(key,{path,ids:new Map()});extraRows.get(key).ids.set(g.id,id)}
 const visibleTable=table.filter(t=>matches(rel(b,t.l||t.r))&&(!only||t.kind!=='same'));
 function sectionRow({l,r,p:x,kind,v}){
  const title=rel(b,l||r),id=l||r,skip=fold.has(id),d=x&&x.done&&!v?.problem&&!skip?getDiff8(x):null;
  return <section className="water8" key={id}><div><B i={skip?ChevronRight:ChevronDown} on={()=>{const s=new Set(fold);s.has(id)?s.delete(id):s.add(id);setFold(s)}}>{title}</B><small>{v?.changed?v.changed+' 处差异':categories[kind]}</small><i/><B t={'打开 '+title} on={()=>x?openOverviewPair(x):open(id)}>{x?'打开对比':'查看文件'}<ArrowUpRight/></B></div>
  {!skip&&d?.changes.map(t=>{const ks=t.changed.length?t.changed:d.map.map((_,k)=>k),render=right=>ks.map(k=>val((right?t.right:t.left)?.[d.map[k][+right]])).join('　·　');return <B cls="waterLine8" key={t.idx} t={'定位 '+title+' 第 '+(t.idx+1)+' 行'} on={()=>openOverviewPair(x,t)}><small>{t.x<0?'—':t.x+1}</small><span>{t.left?.[0]??t.right?.[0]}</span><span className="old">{t.left?render(false):'—'}</span><ArrowRight/><small>{t.y<0?'—':t.y+1}</small><span className="new">{t.right?render(true):'—'}</span></B>})}</section>
 }
 return <div className="overview8"><div className="crossHead8"><strong>{water?b.name:b.baseName+' · '+groups.length+' 个目标版本'}</strong><i/><input type="search" value={q} onChange={e=>set(e.target.value)} placeholder="筛选文件路径"/>{water?<><B i={ListFilter} sel={only} on={()=>setOnly(!only)}>隐藏一致</B><B i={ChevronsDownUp} t="折叠或展开全部文件" on={()=>setFold(fold.size?new Set():new Set(table.map(t=>t.l||t.r)))}/></>:<>{project.demo&&/R02(\.zip)?$/i.test(b.revName)&&!batches().some(x=>x.revName==='联试修订_R03')&&<B cls="accent" i={Plus} on={()=>addThird(b)}>添加示例 R03</B>}<B i={Plus} k="newBatch">添加版本</B></>}</div>
 <div className="crossScroll8" ref={ref} onScroll={e=>overviewPositions.set(key,e.currentTarget.scrollTop)}>
 {water?visibleTable.length?visibleTable.map(sectionRow):<p>没有符合条件的文件</p>:<>
 <table className="matrix8"><thead><tr><th>基线相对路径</th>{groups.map(g=><th key={g.id}>{g.revName}</th>)}</tr></thead><tbody>{b.left.filter(l=>matches(rel(b,l))).map(l=><tr key={l}><td><B i={Flag} on={()=>open(l)}>{rel(b,l)}</B></td>{groups.map(g=>cell(g,l))}</tr>)}{Array.from(extraRows.values()).filter(v=>matches(v.path)).map(({path,ids})=><tr key={'extra'+path}><td><B i={Plus} on={()=>open([...ids.values()][0])}>{path}</B></td>{groups.map(a=><td key={a.id}>{ids.has(a.id)?<B cls="tone2" on={()=>open(ids.get(a.id))}>仅修订 / 待配</B>:'—'}</td>)}</tr>)}</tbody></table>
 <p>按同一份基线文件汇总。添加版本时，从工程中复用现有基线，再选择新的修订文件。点击结果可打开该文件对。</p></>}
 </div></div>
}
const waterCache=new WeakMap();
function getDiff8(p){if(p===current())return getDiff(p);const rec=receipt(p),old=waterCache.get(p);if(old?.rec===rec)return old.d;const d=diff(doc(p.left),doc(p.right),p);waterCache.set(p,{rec,d});return d}
// The shared DataGrid owns headers, resizing and cells. Large tables receive two spacer rows.
function WindowGrid({rows,columns,target,className,getRowKey,getRowProps,getCellProps,...rest}){
 const ref=useRef(),[offset,setOffset]=useState(0),rowPx=density==='compact'?30:density==='spacious'?45:37;
 const lazy=!wrap&&(rows.length>650||rows.length*columns.length>14000),size=100,focusRow=Math.max(0,target),next=jump&&lazy&&Math.abs(offset-focusRow)>36?focusRow:offset;
 const start=lazy?Math.max(0,next-36):0,end=lazy?Math.min(rows.length,next+size):rows.length,chunk=rows.slice(start,end),flag=optionsFor(current()||now()).freeze;
 if(start)chunk.unshift({pad8:start});if(end<rows.length)chunk.push({pad8:rows.length-end});
 const token=scrollKey(),sideKey=className.includes('bottom8')?'bot':'',last=useRef('');
 useLayoutEffect(()=>{
  const g=ref.current?.firstChild;if(!g)return;
  if(last.current!==token){last.current=token;const [x,y]=positions.get(token)||[0,0];g.scrollLeft=x;g.scrollTop=y}
  if(lazy&&jump&&(focusRow<offset||focusRow>offset+24)){g.scrollTop=Math.max(0,(focusRow-5)*rowPx)}
  const update=()=>{if(lazy){const i=Math.floor(g.scrollTop/rowPx);if(Math.abs(i-offset)>12)setOffset(i)}
   if(variant==='D'&&current()){const other=by(sideKey?'.top8':'.bottom8');if(other){if(other.scrollTop!==g.scrollTop)other.scrollTop=g.scrollTop;if(other.scrollLeft!==g.scrollLeft)other.scrollLeft=g.scrollLeft}}
  };g.addEventListener('scroll',update);return()=>g.removeEventListener('scroll',update)
 });
 const colset=columns.map((c,i)=>({...c,renderCell:v=>v?.pad8?null:v?.gap8?i?null:<B i={UnfoldVertical} t={'展开 '+v.gap8+' 行'} on={()=>{const x=optionsFor(current());for(let j=v.from;j<v.from+v.gap8;j++)x.expanded.add(j);redraw()}}>展开 {v.gap8} 行</B>:c.renderCell(v)}));
 return <div ref={ref} className="window8"><DataGrid {...rest} columns={colset} rows={chunk} className={className+(flag?' freeze8':'')+(lazy?' virtual8':'')} getRowKey={v=>v?.pad8?'pad'+(chunk[0]===v?'top':'end'):v?.gap8?'gap'+v.from:getRowKey(v)} getRowProps={v=>v?.pad8?{className:'pad8',style:{height:v.pad8*rowPx}}:v?.gap8?{className:'gap8'}:getRowProps(v)} getCellProps={(v,c)=>v?.pad8||v?.gap8?{}:getCellProps(v,c)}/></div>
}
function compareRows(p,d,rows,merge){
 const list=[];let prior=-1;const gaps=optionsFor(p).filter==='context'&&!find;
 for(const t of rows){if(gaps&&t.idx>prior+1)list.push({gap8:t.idx-prior-1,from:prior+1});prior=t.idx;
 if(merge&&t.left&&t.right&&t.type)list.push({t,right:false},{t,right:true});else list.push({t,right:!t.left})}
 if(gaps&&rows.length&&prior<d.items.length-1)list.push({gap8:d.items.length-prior-1,from:prior+1});return list
}
function Start(){
 const entry=project.loose&&!project.docs.length,empty=!project.docs.length;
 const act=(Icon,title,desc,fn,main=false)=><B cls={'startAction'+(main?' important':'')} on={typeof fn==='string'?()=>run(fn):fn}><Icon/><span><strong>{title}</strong><small>{desc}</small></span><ChevronRight/></B>;
 return <div className="launchScroll"><div className="launch">
 <div className="launchTitle">{entry?<img src={family} width="45" height="45" alt=""/>:<FolderOpen/>}<div><h1>{entry?'AIT Sequence Studio':project.name}</h1><p>{entry?'直接打开文件，或用工程管理多份序列和对比记录。':project.loose?'临时工作区 · 可随时保存为工程':project.name+'.aitseqproj　 ·　'+project.docs.length+' 份文件　 ·　'+(baseCount()?'基线 '+baseCount()+' 份':'未设置基线')}</p></div></div>
 <div className="launchGrid"><section><h2>{entry?'新建或打开':empty?'添加工程内容':'继续工作'}</h2>
 {act(FolderSync,'批量对比两个版本','导入两个 ZIP、目录或工程文件组','newBatch',true)}
 {entry?act(FolderPlus,'新建工程','命名工程，管理文件与对比','newProject'):!empty?act(FileStack,'打开最近的文件',project.docs.at(-1).path,()=>open(project.docs.at(-1).id),true):act(FileInput,'导入文件','可多选 XLSX、CSV、TSV、TXT','files',true)}
 {entry?act(PackageOpen,'打开工程','选择 .aitseqproj 或完整工程包','projectOpen'):act(FileArchive,'导入压缩包','预览 ZIP 内容，保留目录层级','archive')}
 {entry?act(FileInput,'打开文件','可多选 XLSX、CSV、TSV、TXT','files'):act(FolderInput,'导入文件夹','按原有目录结构加入文件','folder')}
 {entry&&act(FileArchive,'导入压缩包','选取 ZIP 中的序列文件','archive')}
 {act(FilePlus2,'新建空白序列','直接编写，不预设列和词条','new')}
 {!entry&&!empty&&act(Flag,'设置工程基线','按目录或文件选择多份基线','baseline')}
 </section>
 <section><h2>{entry?'试用示例':'使用示例素材'}</h2>
 {act(NotebookPen,'审阅版本变更','对比树 · 显示模式 · 审阅与版本矩阵',()=>preparedDemo('review'),true)}
 {act(BookOpenCheck,'多分系统指令编写','3 种指令表 · 选择参数 · 检查已有序列',()=>ruleSample())}
 {act(BookOpenText,'选择指令与参数','试填第 17 行 · 预览将写入的单元格',()=>ruleSample('fill'))}
 {act(ClipboardCheck,'检查已有序列','按行定位 · 回查来源 · 导出检查结果',()=>ruleSample('audit'))}
 {act(GitCompareArrows,'联试基线 R01 → 修订 R02','两个 ZIP · 各 11 份序列 · 含重名和移位',()=>stageBatch([],true))}
 {act(ListChecks,'查看已配对的批量结果','10 组文件 · 含手动配对和单侧文件',()=>preparedDemo())}

 <details className="other8"><summary>更多示例素材</summary>{act(BookMarked,'试用单列补全','来源表 · 中文检索 · 同名和未收录提示',commandExample)}
 {act(Package,'巡检序列.zip','普通压缩包 · 两层目录 · 2 份序列',()=>demoImport('zip'))}
 {act(Files,'自定义表头.csv、采样日志.txt','两份独立文件 · 预览后加入',()=>demoImport('files'))}</details>
 <div className="dropInfo"><FolderInput/><span>也可以把文件或 ZIP 拖到窗口中<small>仅在本机读取。打包工程可保留文件内容。</small></span></div>
 </section></div>
 <div className="launchFoot"><B cls="plain" i={BookOpen} label="快速上手" k="help"/><i/>{!entry&&<B cls="plain" i={Layers} label="工程管理" k="project"/>}<B cls="plain" label="直接打开示例对比" i={GitCompareArrows} k="demo"/></div>
 </div></div>
}

let cache={};
function getDiff(p){const a=doc(p.left),b=doc(p.right),k=JSON.stringify([a.rev,b.rev,a.si,b.si,a.pending,b.pending,a.changed,b.changed,p.rows,p.columns,p.keyPairs,p.columnPairs]);if(cache.a!==a||cache.b!==b||cache.k!==k)cache={a,b,k,d:diff(a,b,p)};return cache.d}

function App(){
 const [,force]=useState(0);redraw=()=>force(x=>x+1);
 const f=now(),p=current(),d=p&&getDiff(p);
 useLayoutEffect(()=>{
  if(!side||overview||!active)wideDock=false;
  document.title=(f?label(f):project.name)+' — AIT Sequence Studio · '+appMeta.version;
  if(focus&&!editing){$('grid')?.focus({preventScroll:true});focus=false}
  if(jump){jump=false;for(const el of document.querySelectorAll('main [data-focus]'))el.scrollIntoView({block:'nearest',inline:'nearest'})}
 });
 const skin=theme==='oled'?'dark':theme==='nasa'?'light':theme;
 const left=tree||(!hideActivity&&!savedLayout&&!railTop)?<Tree/>:undefined,right=!!active&&!overview&&(p||f)?<Details key={active} f={f} p={p} d={d}/>:undefined;
 return <ThemeScope className={'studio'+(variant==='D'?' stacked8':'')+(!side?' railClosed':'')+(wideDock&&side?' dockWide':'')} theme={skin} density={density} style={{'--ait-ui-sidebar-width':(tree?paneWidth:40)+'px','--font8':(13*scale/100)+'px','--ait-ui-ai-width':dockWidth()+'px'}}>
 <Workbench flush responsive="keep-rails" workspaceElement="main" titleBar={<Top/>} labels={{workspace:'文件工作区',sidebar:'工程资源',aiPanel:'右侧工具区',bottomPanel:'工作区状态'}}
 sidebar={left} aiPanel={right}
 workspace={<>{(active||project.docs.length>0)&&<OpenTabs/>}{route==='batch'&&batchNow()?<BatchView key={chosenBatch} b={batchNow()}/>:overview&&p?<Overview key={overview+chosenBatch} p={p}/>:f?<Editor key={active} f={f}/>:p?<Compare key={active} p={p} d={d}/>:<Start/>}</>}
 bottomPanel={<HistoryBar f={f} p={p} d={d}/>}/>
 <input id="open" hidden type="file" multiple onChange={e=>load([...e.target.files])}/><input id="folder" hidden type="file" webkitdirectory="" multiple onChange={e=>load([...e.target.files])}/>
 {modal?.type==='rule'?<RuleSetup key={modal.key} f={modal.f}/>:modal?.type==='insertCommand'?<InsertCommand key={modal.key} m={modal}/>:modal?.type==='checks'?<SequenceCheck key={modal.key} m={modal}/>:modal?.type==='terms'?<TermSetup key={modal.key} m={modal}/>:modal?.type==='mapFile'?<MapFile key={modal.key} m={modal}/>:modal?.type==='batchSetup'?<BatchSetup key={modal.key} m={modal}/>:modal&&<Dialog key={modal.key} m={modal}/>}
 {overlay&&!modal&&<Pop8 key={overlay}/>}{findOpen&&active&&!overview&&!modal&&<Find8 p={p} f={f}/>}{menu&&<div className="popup" role="menu" style={{left:menu.x,top:menu.y}}>{menu.items.map(([t,fn,I,disabled],i)=><B key={i} label={t} disabled={!!disabled} i={I} on={()=>{menu=null;typeof fn==='string'?run(fn):fn();redraw()}}/>)}</div>}
 {toast&&!modal&&!active&&route!=='batch'&&<div className="toast" role="status">{toast}</div>}{dragging>0&&<div className="drop"><FolderInput/>松开以打开工程或文件</div>}</ThemeScope>
}
window.addEventListener('pointerdown',e=>{if(overlay&&!e.target.closest('.pop8,.launchPop8,[title="快速打开 · Ctrl+P"],[title="工作区布局"]')){overlay='';redraw()}if(menu&&!e.target.closest('.popup')){menu=null;redraw()}});
window.addEventListener('keydown',e=>{
 if(modal||e.isComposing||e.defaultPrevented)return;const k=e.key.toLowerCase(),input=e.target.matches('input,select,textarea,[contenteditable]'),p=current();
 if(k==='f10'&&!e.shiftKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();by('.menus11 .ait-ui-menubar__group>button[tabindex="0"]')?.focus();return}
 if(shortcuts8(e,k,input)){if(!input)e.preventDefault();return}
 if(k==='escape'){menu=null;anchor='';findOpen=false;find='';redraw();return}
 if(input)return;
 if(e.altKey&&['1','2','3','4'].includes(k)){changeLayout(Object.keys(layouts)[+k-1]);return}
 if(e.target.closest('.toolDock,[role=tablist],[role=menu],[role=menubar],[role=separator]'))return;
 if(e.ctrlKey||e.metaKey)return;
 if(p&&!e.target.closest('#grid')&&(k==='arrowleft'||k==='arrowright')){e.preventDefault();changeLayout(k==='arrowleft'?-1:1)}
 if(p&&(k==='f7'||k==='arrowdown'||k==='arrowup')){e.preventDefault();goDiff(p,getDiff(p),e.shiftKey||k==='arrowup'?-1:1)}
});
window.addEventListener('dragover',e=>{e.preventDefault();if(e.dataTransfer.types.includes('Files')&&!dragging){dragging=1;redraw()}});
window.addEventListener('dragleave',e=>{if(!e.relatedTarget){dragging=0;redraw()}});
window.addEventListener('drop',e=>{e.preventDefault();dragging=0;link=null;redraw();if(!modal)load([...e.dataTransfer.files])});
let lastWidth=innerWidth;
window.addEventListener('resize',()=>{
 if(innerWidth<1210&&lastWidth>=1210)side=false;
 if(innerWidth<850&&lastWidth>=850)tree=false;
 if(innerWidth<770&&lastWidth>=770&&variant==='A'&&!new URL(location.href).searchParams.has('variant'))variant='B';
 if(innerWidth>=770&&lastWidth<770&&variant==='B'&&!new URL(location.href).searchParams.has('variant'))variant='A';
 lastWidth=innerWidth;redraw()
});
window.addEventListener('beforeunload',e=>{if(!native&&modified()){e.preventDefault();e.returnValue=''}});
observeSystemColor(v=>{system=v;applyDesktopTheme(document.documentElement,theme,v)});
if(params.get('demo')==='review'){fresh();preparedDemo('review')}else if(['rules','config','fill','audit'].includes(params.get('demo'))){fresh();ruleSample(params.get('demo'))}else if(params.get('demo')==='terms'){fresh();setTimeout(commandExample,100)}else if(['results','map'].includes(params.get('demo'))){fresh();preparedDemo(params.get('demo')==='map')}else if(params.get('demo')==='batch'){fresh();stageBatch([],true)}else if(params.get('demo')==='1')demo();else fresh();
createRoot($('root')).render(<App/>);
