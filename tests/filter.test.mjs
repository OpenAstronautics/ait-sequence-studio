import test from 'node:test';
import assert from 'node:assert/strict';
import {pathFilter} from '../src/path-filter.mjs';
test('folder paths, multiple terms and literal punctuation',()=>{
 const f=pathFilter('R０１\\热控  巡检.CsV');
 const path='基线_R01/热控/巡检.csv';
 assert(f.hits(path));assert(!f.hits('修订_R02/热控/巡检.csv'));
 assert.deepEqual(f.ranges(path).map(([l,r])=>path.slice(l,r)),['R01/热控','巡检.csv']);
 assert(!pathFilter('.*').hits(path));
 assert(!pathFilter('　 ').active);
});
test('highlight overlaps, repeated terms and compatibility forms',()=>{
 assert.deepEqual(pathFilter('AA aaa').ranges('BaaaaA'),[[1,6]]);
 assert.deepEqual(pathFilter('ff').ranges('🚀ﬀ/ff'),[[2,3],[4,6]]);
});
