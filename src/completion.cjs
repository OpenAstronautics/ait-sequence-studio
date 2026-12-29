'use strict';
// A virtual sequence is a single chosen column, one value per physical row.
// One session has one explicitly assigned vocabulary. Never scan the workspace.
const compare=(a,b)=>a.order-b.order||a.row-b.row;
function buildCatalog(entries){
 const byLabel=new Map(),items=[];
 for(const e of entries||[]){
  if(typeof e.label!=='string'||!e.label.trim()||/[\n\r]/.test(e.label))continue;
  const x={label:e.label,detail:String(e.detail||''),source:String(e.source||''),row:e.row||1,uri:e.uri||'',end:e.label.length};
  if(!byLabel.has(x.label))byLabel.set(x.label,[]);
  byLabel.get(x.label).push(x);items.push(x)
 }
 return {byLabel,items}
}
function query(db,prefix,limit=30){
 const q=prefix.toLowerCase();
 return db.items.flatMap(x=>{
  const k=x.label.toLowerCase(),order=!q?3:k===q?0:k.startsWith(q)?1:k.includes(q)?2:x.detail.toLowerCase().includes(q)?3:4;
  if(order===4)return [];
  return [{...x,order,ambiguous:db.byLabel.get(x.label).length>1}]
 }).sort(compare).slice(0,limit)
}
function inspect(db,value){
 if(!value.trim())return '';
 const count=db.byLabel.get(value)?.length||0;
 return count===0?'未收录':count>1?'同名多义':''
}
const range=(line,end)=>({start:{line,character:0},end:{line,character:end}});
function createServer(send){
 let db=buildCatalog([]),state='new';const docs=new Map();
 const publish=(uri,lines)=>send({jsonrpc:'2.0',method:'textDocument/publishDiagnostics',params:{uri,diagnostics:lines.flatMap((s,i)=>{
  const note=inspect(db,s);return note?[{range:range(i,s.length),severity:note==='未收录'?3:2,source:'ait-sequence',message:note+' · 保留原文'}]:[]
 })}});
 return message=>{
  const {method,params={},id}=message;
  const ack=result=>{if(id!==undefined)send({jsonrpc:'2.0',id,result})};
  const fail=(code,message)=>{if(id!==undefined)send({jsonrpc:'2.0',id,error:{code,message}})};
  try{
   if(method==='exit')return state==='closed'?0:1;
   if(method==='initialize'&&state==='new'){
    db=buildCatalog(params.initializationOptions?.entries||[]);state='ready';
    return ack({capabilities:{positionEncoding:'utf-16',textDocumentSync:1,completionProvider:{resolveProvider:false},hoverProvider:true,definitionProvider:true},serverInfo:{name:'AIT Sequence Studio · vocabulary probe',version:'0.5'}})
   }
   if(state!=='ready')return fail(state==='new'?-32002:-32600,'Service unavailable');
   if(method==='shutdown'){state='closed';docs.clear();return ack(null)}
   const ref=params.textDocument||{},uri=ref.uri;
   if(method==='textDocument/didOpen'||method==='textDocument/didChange'){
    const old=docs.get(uri);if(method.endsWith('didChange')&&(!old||old.version>=ref.version))return;
    const value=ref.text??params.contentChanges?.at(-1)?.text;
    if(typeof value!=='string')return;
    const lines=value.split(/\r\n|\n|\r/);docs.set(uri,{version:ref.version,lines});publish(uri,lines);return
   }
   if(method==='textDocument/didClose'){docs.delete(uri);publish(uri,[]);return}
   if(!['textDocument/completion','textDocument/hover','textDocument/definition'].includes(method))return fail(-32601,'Unsupported request');
   const pos=params.position,line=docs.get(uri)?.lines[pos?.line];
   if(line==null||pos.character>line.length||pos.character<0)return fail(-32602,'Invalid virtual document position');
   const refs=db.byLabel.get(line)||[],where=range(pos.line,line.length);
   if(method==='textDocument/definition')return ack(refs.filter(e=>e.uri).map(e=>({uri:e.uri,range:range(e.row-1,e.end)})));
   if(method==='textDocument/hover')return ack(refs.length?{contents:{kind:'plaintext',value:refs.map(m=>m.detail+' · '+m.source+' / '+m.row).join('\n')},range:where}:null);
   const items=query(db,line.slice(0,pos.character),101);
   return ack({isIncomplete:items.length>100,items:items.slice(0,100).map(e=>({label:e.label,kind:12,detail:(e.ambiguous?'同名 · ':'')+e.detail+' · '+e.source+' / '+e.row,textEdit:{range:where,newText:e.label}}))})
  }catch(e){fail(-32602,'Invalid parameters')}
 }
}
module.exports={buildCatalog,query,inspect,createServer};
