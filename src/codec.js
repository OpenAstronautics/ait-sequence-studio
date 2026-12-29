import {gunzipSync} from 'fflate';
import {tables,ranges} from './codecs.json';
export const bytes64=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
export const encs=['UTF-8','GB18030','GBK','GB2312','UTF-16 LE','UTF-16 BE','Big5','Windows-1252','ISO-8859-1','ASCII'];
export const normalize=x=>({'utf8':'UTF-8','cp936':'GBK','utf16le':'UTF-16 LE','utf16be':'UTF-16 BE','utf-16le':'UTF-16 LE','utf-16be':'UTF-16 BE'}[x?.toLowerCase()]||encs.find(e=>e.toLowerCase()===x?.toLowerCase())||x);
const marks={'UTF-8':[239,187,191],'UTF-16 LE':[255,254],'UTF-16 BE':[254,255]};
export const hasMark=enc=>!!marks[enc];
const detectMark=b=>Object.keys(marks).find(e=>marks[e].every((v,i)=>b[i]===v));
const cache={};
const western='€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ';
function page(enc){
 const k=enc.toLowerCase();if(!tables[k])return null;
 if(!cache[k]){
  const raw=gunzipSync(bytes64(tables[k])),list=new Uint16Array(raw.buffer,raw.byteOffset,raw.length/2),index=new Map();
  list.forEach((c,n)=>{if(c&&!index.has(c))index.set(c,n)});cache[k]={list,index};
 }return cache[k]
}
export function decode(arr,enc){
 enc=normalize(enc);if(!encs.includes(enc))throw Error('不支持的编码 '+enc);
 const bom=detectMark(arr),b=arr.subarray(bom===enc?marks[bom].length:0);
 if(marks[enc]){try{return new TextDecoder(enc.replace(' ',''),{fatal:true,ignoreBOM:true}).decode(b)}catch{throw Error('不能严格按 '+enc+' 读取，请尝试其他编码。')}}
 const p=page(enc);let s='';
 for(let i=0;i<b.length;i++){
  const x=b[i];let c=x;
  const fail=()=>{throw Error(enc+' 无法解码第 '+(i+1)+' 字节附近的内容')};
  if(p&&x>=128){
   if(x<129||x>254)fail();const y=b[++i];
   if(enc==='GB18030'&&y>=48&&y<58){
    const z=b[++i],w=b[++i];if(!(z>=129&&z<=254&&w>=48&&w<58))fail();
    const n=(((x-129)*10+y-48)*126+z-129)*10+w-48,r=ranges.find(t=>n>=t[0]&&n<=t[1]);if(!r)fail();
    c=n-r[0]+r[2];
   }else{if(!(y>=64&&y<=254))fail();c=p.list[(x-129)*191+y-64];if(!c)fail()}
  }else if(enc==='ASCII'&&x>127)fail();
  else if(enc==='Windows-1252'&&x>=128&&x<160){c=western.charCodeAt(x-128);if(!c)fail()}
  s+=String.fromCodePoint(c)
 }return s
}
export function encode(s,enc='UTF-8',bom=false){
 enc=normalize(enc);if(!encs.includes(enc))throw Error('编码无效');
 const a=bom?[...(marks[enc]||[])]:[];
 if(enc==='UTF-8'){const t=new TextEncoder().encode(s);if(!a.length)return t;const o=new Uint8Array(t.length+a.length);o.set(a);o.set(t,a.length);return o}
 if(enc.startsWith('UTF-16')){
  const o=new Uint8Array(a.length+2*s.length);o.set(a);const v=new DataView(o.buffer);
  for(let i=0;i<s.length;i++)v.setUint16(a.length+i*2,s.charCodeAt(i),enc.endsWith('LE'));return o
 }
 const p=page(enc);let pos=0;
 for(const ch of s){
  const c=ch.codePointAt(0);
  const fail=()=>{const part=s.slice(0,pos).split(/\r\n|\r|\n/);throw Error(enc+' 无法表示「'+ch+'」 · 第 '+part.length+' 行第 '+(part.at(-1).length+1)+' 个字符。请改用 UTF-8。')};
  if(c<128)a.push(c);
  else if(p){
   const n=p.index.get(c);
   if(n!=null)a.push(129+Math.floor(n/191),64+n%191);
   else if(enc==='GB18030'){
    const t=ranges.find(t=>c>=t[2]&&c<=t[2]+t[1]-t[0]);if(!t)fail();
    const q=c-t[2]+t[0];a.push(129+Math.floor(q/12600),48+Math.floor(q/1260)%10,129+Math.floor(q/10)%126,48+q%10)
   }else fail()
  }else if(enc==='Windows-1252'&&western.includes(ch))a.push(128+western.indexOf(ch));
  else if(c<=255&&(enc==='ISO-8859-1'||(enc==='Windows-1252'&&c>=160)))a.push(c);
  else fail();pos+=ch.length
 }return Uint8Array.from(a)
}
export function guess(b){
 const marked=detectMark(b);if(marked)return marked;
 let n=Math.min(512,b.length),odd=0,even=0;
 for(let i=0;i<n;i++)if(b[i]===0){if(i%2)odd++;else even++}
 if(n>4&&Math.max(odd,even)>n*.21)return odd>even?'UTF-16 LE':'UTF-16 BE';
 for(const e of ['UTF-8','GB18030','Big5','Windows-1252'])try{decode(b,e);return e}catch{}
 return 'ISO-8859-1'
}
export function splitCSV(s,d,quote='"'){
 if(!s)return [];
 if(!d)return s.replace(/(\r\n|\n|\r)$/,'').split(/\r\n|\n|\r/).map(x=>[x]);
 const a=[];let field='',row=[],quoted=false;
 function put(){row.push(field);field='';if(row.length>256)throw Error('原型最多支持 256 列，请检查分隔符。')}
 function push(){put();a.push(row);row=[];if(a.length>10000)throw Error('原型最多支持 10,000 行。')}
 for(let i=0;i<s.length;i++){
  const x=s[i];
  if(quoted){if(x===quote){if(s[i+1]===quote){field+=x;i++}else quoted=false}else field+=x}
  else if(x===quote&&!field)quoted=true;
  else if(x===d)put();
  else if(x==='\n'||x==='\r'){push();if(x==='\r'&&s[i+1]==='\n')i++}
  else field+=x
 }
 if(quoted)throw Error('引号未闭合。可改用纯文本查看。');
 if(!/[\r\n]$/.test(s))push();return a
}
export function joinCSV(a,rd){
 const newline=({CRLF:'\r\n',CR:'\r',LF:'\n'})[rd.newline]||'\r\n',q=rd.quote||'"',d=rd.delimiter||'';
 const cell=x=>{const s=String(x??'');return d&&(s.includes(d)||s.includes(q)||/[\n\r]/.test(s))?q+s.replaceAll(q,q+q)+q:s};
 return a.map(r=>Array.from(r,cell).join(d)).join(newline)+(rd.end&&a.length?newline:'')
}
export function readText(bytes,path,opts={}){
 const encoding=normalize(opts.encoding)||guess(bytes),s=decode(bytes,encoding);
 const nl=s.match(/\r\n|\r|\n/g)||[],types=new Set(nl);
 const newline=types.size>1?'mixed':({'\r\n':'CRLF','\n':'LF','\r':'CR'})[nl[0]]||'none';
 let delimiter=opts.kind==='text'?'':opts.delimiter??(/\.txt$/i.test(path)?'':/\.tsv$/i.test(path)?'\t':',');
 if(!opts.kind&&/\.csv$/i.test(path)){const first=s.split(/[\r\n]/,1)[0];if(!first.includes(','))delimiter=[';','\t','|'].find(z=>first.includes(z))||','}
 const r={kind:delimiter?'delimited':'text',encoding,bom:detectMark(bytes)===encoding,newline,delimiter,quote:opts.quote||'"',end:/[\r\n]$/.test(s),headerRows:delimiter?(opts.headerRows||[]):[]};
 let rows,warning='';
 try{rows=splitCSV(s,delimiter,r.quote)}catch(e){if(opts.kind)throw e;warning=e.message+' 已按文本打开';r.kind='text';r.delimiter='';rows=splitCSV(s,'')}
 if(rows.length>10000)throw Error('原型最多支持 10,000 行。');
 return {read:r,rows,warning}
}
