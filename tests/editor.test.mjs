import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptySelection,selectOne,selectGroup,groupState} from '../src/selection.mjs';
import {plainCompletions,localComplete} from '../src/language-client.mjs';
test('tree selection follows visible order, Ctrl, Shift, Ctrl+Shift and directory tri-state',()=>{
 const order=['e','a','q','b','d'];
 let s=selectOne(emptySelection(),'e',order);
 s=selectOne(s,'q',order,{toggle:true});assert.deepEqual([...s.ids],['e','q']);
 s=selectOne(s,'d',order,{range:true,toggle:true});assert.deepEqual([...s.ids],['e','q','b','d']);
 s=selectOne(s,'a',order,{range:true});assert.deepEqual([...s.ids],['a','q']);
 assert.equal(groupState(s.ids,['a','q','e']),'mixed');
 s=selectGroup(s,['a','q','e']);assert.equal(groupState(s.ids,['e','a']),'all');
 s=selectGroup(s,['a','q','e']);assert.equal(s.ids.size,0);
});
test('UTF-16 offsets include surrogate pairs, accept one edit, never apply command or snippet',()=>{
 const range={start:{line:0,character:2},end:{line:0,character:3}};
 const item={label:'温度',textEdit:{range,newText:'温度'}};
 const list=plainCompletions([item,{...item,insertTextFormat:2},{...item,additionalTextEdits:[{}]},{label:'a\nb'}],'🌍温',3);
 assert.equal(list.length,1);assert.equal(list[0].value,'🌍温度');
});
test('built-in vocabulary remains empty until populated by data',()=>{
 assert.deepEqual(localComplete([],'A',1),[]);
 assert.equal(localComplete([{label:'测点',source:'本列',row:1}],'测',1)[0].label,'测点');
});
