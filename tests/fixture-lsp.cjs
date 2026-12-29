// Synthetic stdio integration fixture. Run only in test sessions.
const {createServer}=require('../src/completion.cjs');
const receive=createServer(message=>{
 const b=Buffer.from(JSON.stringify(message));
 process.stdout.write('Content-Length: '+b.length+'\r\n\r\n');
 process.stdout.write(b)
});
let pending=Buffer.alloc(0);
process.stdin.on('data',part=>{
 pending=Buffer.concat([pending,part]);
 for(;;){
  const start=pending.indexOf('\r\n\r\n');if(start<0)return;
  const n=Number(pending.toString('ascii',0,start).split(':')[1]);
  if(pending.length<start+4+n)return;
  const msg=JSON.parse(pending.subarray(start+4,start+4+n));pending=pending.subarray(start+4+n);
  if(msg.method==='initialize')msg.params.initializationOptions={entries:[{label:'温度复核',detail:'测试服务',source:'本机',row:1}]};
  if(typeof receive(msg)==='number')process.exit(0);
 }
})
