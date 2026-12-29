'use strict';
// Node stdio transport for the prototype. No project file access.
const {createServer}=require('./completion.cjs');
let buffer=Buffer.alloc(0);
function emit(obj){
 const data=Buffer.from(JSON.stringify(obj),'utf8');
 process.stdout.write('Content-Length: '+data.length+'\r\n\r\n');process.stdout.write(data)
}
const receive=createServer(emit);
process.stdin.on('data',chunk=>{
 buffer=Buffer.concat([buffer,chunk]);
 for(;;){
  const pos=buffer.indexOf('\r\n\r\n');
  if(pos<0){if(buffer.length>8192)process.exit(1);return}
  const n=Number(buffer.toString('ascii',0,pos).match(/^Content-Length:\s*(\d+)\s*$/im)?.[1]);
  if(!Number.isSafeInteger(n)||n>8000000)process.exit(1);
  const end=pos+4+n;if(buffer.length<end)return;
  try{
   const code=receive(JSON.parse(buffer.toString('utf8',pos+4,end)));
   if(typeof code==='number'){process.stdin.pause();process.exitCode=code;return}
  }catch{emit({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}})}
  buffer=buffer.subarray(end)
 }
});
