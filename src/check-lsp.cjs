// Synthetic protocol check for Node.js, no editor installation required.
const {spawnSync}=require('node:child_process'),assert=require('node:assert/strict'),path=require('node:path');
const entries=[{label:'记录.复核',detail:'回查记录',source:'合成目录',uri:'aitseq://catalog/list',row:2},{label:'记录.回签',source:'样例',row:3},{label:'记录.回签',source:'样例',row:6}];
const uri='aitseq://demo/colC',doc={uri},at=(line,character)=>({textDocument:doc,position:{line,character}});
const requests=[
 ['initialize',{processId:null,rootUri:null,capabilities:{},initializationOptions:{entries}},1],['initialized',{}],
 ['textDocument/didOpen',{textDocument:{uri,text:'回查\n记录.回签\n本地补记',version:1,languageId:'ait-sequence'}}],
 ['textDocument/completion',at(0,2),2],
 ['textDocument/didChange',{textDocument:{uri,version:2},contentChanges:[{text:'记录.复核\n记录.回签'}]}],
 ['textDocument/hover',at(0,1),3],['textDocument/definition',at(0,1),4],
 ['textDocument/didClose',{textDocument:doc}],['shutdown',{},5],['exit',{}]
];
function packet([method,params,id]){
 const text=JSON.stringify({jsonrpc:'2.0',method,params,id});
 return 'Content-Length: '+Buffer.byteLength(text)+'\r\n\r\n'+text
}
const res=spawnSync(process.execPath,[path.join(__dirname,'sequence-lsp.cjs')],{input:Buffer.from(requests.map(packet).join('')),timeout:6000});
assert.equal(res.status,0);let b=res.stdout;const all=[];
while(b.length){const k=b.indexOf('\r\n\r\n');assert(k>0);const n=Number(b.subarray(0,k).toString().split(':')[1]);all.push(JSON.parse(b.subarray(k+4,k+4+n)));b=b.subarray(k+4+n)}
const get=id=>all.find(x=>x.id===id).result,ds=all.filter(x=>x.method==='textDocument/publishDiagnostics');
assert.equal(get(1).capabilities.positionEncoding,'utf-16');assert.equal(get(2).items[0].textEdit.newText,'记录.复核');assert(get(3).contents.value.includes('回查记录'));assert.equal(get(4)[0].range.start.line,1);assert.equal(get(5),null);
assert.deepEqual(ds.map(x=>x.params.diagnostics.length),[3,1,0]);assert(ds[1].params.diagnostics[0].message.includes('同名'));console.log('PASS · stdio LSP, UTF-8 framing, completion, hover, definition, diagnostics, shutdown');
