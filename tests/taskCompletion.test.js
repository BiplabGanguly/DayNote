import test from 'node:test';
import assert from 'node:assert/strict';
import {toggleTaskCompletion} from '../src/utils/taskCompletion.js';

test('cursor toggles current task without changing other lines',()=>{
 const original='First task\nSecond task';
 const result=toggleTaskCompletion(original,4);
 assert.equal(result.value,'~~First task~~\nSecond task');
 assert.equal(toggleTaskCompletion(result.value,result.start).value,original);
});
test('partial selection wraps and unwraps selected words',()=>{
 const original='Review SQL report today';
 const result=toggleTaskCompletion(original,7,17);
 assert.equal(result.value,'Review ~~SQL report~~ today');
 assert.equal(result.value.slice(result.start,result.end),'SQL report');
 assert.equal(toggleTaskCompletion(result.value,result.start,result.end).value,original);
});
test('checklists toggle checked state, preserving bullet and whitespace',()=>{
 const original='  - [ ] Check report\n- [ ] Another task';
 const result=toggleTaskCompletion(original,12);
 assert.equal(result.value,'  - [x] Check report\n- [ ] Another task');
 assert.equal(toggleTaskCompletion(result.value,result.start).value,original);
});
test('multiline selection toggles each touched task and preserves bullet syntax',()=>{
 const original='- Task one\n- Task two\nLeave this alone';
 const result=toggleTaskCompletion(original,0,21);
 assert.equal(result.value,'- ~~Task one~~\n- ~~Task two~~\nLeave this alone');
 assert.equal(toggleTaskCompletion(result.value,result.start,result.end).value,original);
});
test('empty and whitespace-only lines are unchanged',()=>{
 assert.equal(toggleTaskCompletion('',0).value,'');
 assert.equal(toggleTaskCompletion('   ',2).value,'   ');
});
test('selected strikethrough delimiters are removed',()=>{
 assert.equal(toggleTaskCompletion('A ~~task~~ to do',2,10).value,'A task to do');
});
test('Mac/Windows editor helper works with selected text around spaces',()=>{
 const result=toggleTaskCompletion('A task here',1,7);
 assert.equal(result.value,'A ~~task~~ here');
});
