// Optional database integration test. Run only against a new disposable, migrated DB.
import assert from 'node:assert/strict';
import {demoWorkspace,workspaceSchema} from '../shared/model.js';
if(process.env.DAYNOTE_TEST_DATABASE!=='true')throw Error('Set DAYNOTE_TEST_DATABASE=true only when DATABASE_URL is a disposable test database.');
const {readWorkspace,writeWorkspace,Conflict}=await import('../server/workspace.js');
const {prisma}=await import('../server/db.js');
try{
 const initial=await readWorkspace();assert.equal(initial.revision,0,'Test requires an unused database');
 const workspace=demoWorkspace();await writeWorkspace(0,workspace);
 const fetched=await readWorkspace();assert.equal(fetched.revision,1);assert.equal(fetched.workspace.notes.length,workspace.notes.length);assert.ok(workspaceSchema.safeParse(fetched.workspace).success);
 await assert.rejects(()=>writeWorkspace(0,workspace),Conflict);
 workspace.notes[0].content='Integration test updated text';await writeWorkspace(1,workspace);
 const updated=await readWorkspace();assert.equal(updated.revision,2);assert.equal(updated.workspace.notes.find(n=>n.id===workspace.notes[0].id).content,'Integration test updated text');
 console.log('Database persistence and optimistic conflict handling passed.');
}finally{await prisma.$disconnect()}
