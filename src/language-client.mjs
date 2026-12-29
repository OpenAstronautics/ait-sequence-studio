import {createServer} from './completion.cjs';
// Only one cell is exposed to external services. No disk URI, surrounding rows or project metadata.
export function localComplete(entries,text,character) {
 let answer=[];
 const uri='aitseq://cell/current';
 const rpc=createServer(m=>{if(m.id===2)answer=m.result?.items||[]});
 rpc({jsonrpc:'2.0',id:1,method:'initialize',params:{rootUri:null,processId:null,initializationOptions:{entries},capabilities:{}}});
 rpc({jsonrpc:'2.0',method:'initialized',params:{}});
 rpc({jsonrpc:'2.0',method:'textDocument/didOpen',params:{textDocument:{uri,languageId:'ait-sequence',version:1,text}}});
 rpc({jsonrpc:'2.0',id:2,method:'textDocument/completion',params:{textDocument:{uri},position:{line:0,character}}});
 rpc({jsonrpc:'2.0',method:'textDocument/didClose',params:{textDocument:{uri}}});
 rpc({jsonrpc:'2.0',id:3,method:'shutdown'});rpc({jsonrpc:'2.0',method:'exit'});
 return answer
}
export function plainCompletions(list,text,cursor,source='LSP'){
 const out=[];
 for(const item of list||[]){
  if(!item||typeof item.label!=='string'||item.insertTextFormat===2||item.additionalTextEdits?.length)continue;
  const edit=item.textEdit,range=edit?.range||edit?.replace;
  let start=text.slice(0,cursor).search(/[^\s,;:()\[\]{}]*$/u),end=cursor;
  if(edit){
    if(!range?.start||!range.end||range.start.line!==0||range.end.line!==0)continue;
    start=range.start.character;end=range.end.character;
    if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>text.length||start>cursor||end<cursor)continue
  }
  const insert=edit?.newText??item.insertText??item.label;
  if(typeof insert!=='string'||insert.length>4096||/[\r\n\t\0]/.test(insert))continue;
  out.push({label:item.label.slice(0,160),value:text.slice(0,start)+insert+text.slice(end),detail:String(item.detail||'').slice(0,220),source})
 }
 return out
}
