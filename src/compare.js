import {cols,col,header,matrix,activeSheet} from './io';
export const val=v=>v==null?'':String(v);
export function labels(f){
 const a=matrix(f),h=activeSheet(f).head;
 return Array.from({length:cols(a)},(_,i)=>h.map(k=>val(a[k-1]?.[i])).filter(Boolean).join(' / '))
}
const indices=n=>Array.from({length:n},(_,i)=>i);
function relate(a,b,mode,map){
 const used=new Set(),l=labels(a),r=labels(b),unique=(a,v)=>v&&a.indexOf(v)===a.lastIndexOf(v);
 const z=l.map((v,i)=>{
  let k=mode==='position'?i:mode==='manual'?(map?.find(m=>m.left===i+1)?.right||0)-1:unique(l,v)&&unique(r,v)?r.indexOf(v):-1;
  if(k<0||k>=r.length||used.has(k))k=-1;else used.add(k);return [i,k]
 });
 r.forEach((v,i)=>{if(!used.has(i))z.push([-1,i])});return z
}
function align(a,b,mode){
 const n=a.length,m=b.length,out=[];
 const fill=(i,j,u,v)=>{for(let k=0;k<Math.max(u-i,v-j);k++)out.push([i+k<u?i+k:-1,j+k<v?j+k:-1])};
 if(mode==='position'){fill(0,0,n,m);return out}
 if(mode==='key'){
  const right=new Map(b.map((k,i)=>[k,i])),old=new Set(a);
  for(let i=0;i<n;i++)out.push([i,right.get(a[i])??-1]);
  for(let i=0;i<m;i++)if(!old.has(b[i]))out.push([-1,i]);return out
 }
 if(n*m>4000000)throw Error('顺序对齐超过原型计算范围，请切换到按位置对比。');
 const dp=indices(n+1).map(()=>new Uint16Array(m+1));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=a[i]===b[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
 let i=0,j=0,u=0,v=0;
 while(i<n&&j<m){
  if(a[i]===b[j]){fill(u,v,i,j);out.push([i,j]);u=++i;v=++j}
  else if(dp[i+1][j]>=dp[i][j+1])i++;else j++
 }fill(u,v,n,m);return out
}
export function diff(a,b,p){
 const map=relate(a,b,p.columns,p.columnPairs),la=labels(a),lb=labels(b),ha=header(a),hb=header(b),ra=matrix(a).slice(ha),rb=matrix(b).slice(hb);
 const common=map.filter(([i,j])=>i>=0&&j>=0);
 const structural=map.filter(([i,j])=>i<0||j<0||la[i]!==lb[j]||i!==j).length;
 let problem=[a,b].some(f=>f.pending||f.changed)?'请先在文件中确认工作表或内容变化。':!ra.length||!rb.length?'至少一侧没有数据行，请检查工作表与表头。':!common.length?'没有已配对的列，请设置列对应关系。':'';
 const keys=p.rows==='key'?p.keyPairs?.map(q=>[q.left-1,q.right-1])||[]:common;
 function signatures(rows,t){
  const arr=rows.map(r=>{
   const k=keys.map(x=>r[x[t]]??'');
   if(p.rows==='key'&&(!k.length||k.includes('')))problem='键列存在空值或尚未指定，请重新选列。';
   return JSON.stringify(k)
  });
  if(p.rows==='key'&&new Set(arr).size!==arr.length)problem='键列有重复值，无法唯一配对。请选择其他列。';return arr
 }
 let seq;
 try{
  const a1=signatures(ra,0),b1=signatures(rb,1);seq=align(a1,b1,problem?'position':p.rows)
 }catch(e){problem=e.message;seq=align(ra,rb,'position')}
 let counts=[0,0,0,0],items=seq.map(([x,y],idx)=>{
  const left=ra[x],right=rb[y];
  const changed=map.map(([i,j],k)=>i<0||j<0||(left?.[i]??'')!==(right?.[j]??'')?k:-1).filter(n=>n>=0);
  const moved=p.rows==='key'&&x>=0&&y>=0&&x!==y;
  const type=x<0?2:y<0?3:changed.length||moved?1:0;counts[type]++;
  return {x:x<0?-1:x+ha,y:y<0?-1:y+hb,left,right,type,idx,changed,moved}
 });
 return {a,b,items,counts,changes:items.filter(it=>it.type),map,la,lb,ha,hb,problem,structural,partial:common.length<map.length}
}
export function cellLabel(l,i){return i<0?'未配对':col(i)+(l[i]?' · '+l[i]:'')}
