// Match normalized paths without treating user input as a regular expression.
// Keep offsets into the original string so compatibility characters stay intact.
export const foldPath=s=>s.normalize('NFKC').replaceAll('\\','/').toLowerCase();
export function pathFilter(query){
 const words=[...new Set(foldPath(query).trim().split(/\s+/u).filter(Boolean))];
 function hits(path){
   const text=foldPath(path);
   return words.every(word=>text.includes(word))
 }
 function ranges(path){
   const offsets=[], normalized=foldPath(path);
   let i=0;
   for(const ch of path){
     for(let n=0;n<foldPath(ch).length;n++)offsets.push(i);
     i+=ch.length
   }
   offsets.push(i);
   const found=[];
   for(const word of words){
     let at=normalized.indexOf(word);
     while(at>=0){
       found.push([offsets[at],offsets[at+word.length]]);
       at=normalized.indexOf(word,at+1)
     }
   }
   const merged=[];
   for(const [a,b] of found.sort((a,b)=>a[0]-b[0])){
     const last=merged.at(-1);
     if(last&&a<=last[1])last[1]=Math.max(last[1],b);
     else merged.push([a,b])
   }
   return merged
 }
 return {active:!!words.length,hits,ranges}
}
