import {prisma} from './db.js';
import {emptyWorkspace,defaultSettings} from '../shared/model.js';
const jsonDates = data => JSON.parse(JSON.stringify(data));
export async function readWorkspace(){
 return prisma.$transaction(async tx=>{
  const meta=await tx.workspace.findUnique({where:{id:1}});
  if(!meta)return {revision:0,workspace:emptyWorkspace()};
  const [notes,categories,templates]=await Promise.all([tx.note.findMany({include:{categories:true,versions:{orderBy:{createdAt:'desc'}},outgoing:true}}),tx.category.findMany({orderBy:{sortOrder:'asc'}}),tx.template.findMany()]);
  return jsonDates({revision:meta.revision,workspace:{settings:{...defaultSettings,...meta.settings},categories,templates,notes:notes.map(({categories,versions,outgoing,...n})=>({...n,categoryIds:categories.map(c=>c.categoryId),versions:versions.map(({noteId,...v})=>v),links:outgoing.map(l=>l.targetNoteId)}))}});
 },{isolationLevel:'RepeatableRead'});
}
export class Conflict extends Error{}
export async function writeWorkspace(baseRevision,w){
 try{
 return await prisma.$transaction(async tx=>{
  // The conditional revision update is the write lock: stale browser tabs cannot overwrite notes.
  const existing=await tx.workspace.findUnique({where:{id:1}});
  if(!existing){if(baseRevision!==0)throw new Conflict();await tx.workspace.create({data:{id:1,revision:1,settings:w.settings}})}
  else {const result=await tx.workspace.updateMany({where:{id:1,revision:baseRevision},data:{revision:{increment:1},settings:w.settings}});if(!result.count)throw new Conflict();}
  // A single-user atomic snapshot keeps every relationship consistent. Cascades clear old joins.
  await tx.note.deleteMany(); await tx.category.deleteMany(); await tx.template.deleteMany();
  if(w.categories.length)await tx.category.createMany({data:w.categories});
  if(w.templates.length)await tx.template.createMany({data:w.templates});
  const notes=w.notes.map(({categoryIds,versions,links,...n})=>n);
  if(notes.length)await tx.note.createMany({data:notes});
  const assignments=w.notes.flatMap(n=>n.categoryIds.map(categoryId=>({noteId:n.id,categoryId})));
  const versions=w.notes.flatMap(n=>n.versions.map(v=>({...v,noteId:n.id})));
  const links=w.notes.flatMap(n=>n.links.map(targetNoteId=>({sourceNoteId:n.id,targetNoteId})));
  for(const [table,rows] of [[tx.noteCategory,assignments],[tx.noteVersion,versions],[tx.noteLink,links]])for(let i=0;i<rows.length;i+=1000)await table.createMany({data:rows.slice(i,i+1000)});
  return {revision:baseRevision+1};
 },{timeout:25000});
 }catch(err){if(err.code==='P2002'||err.code==='P2034')throw new Conflict();throw err;}
}
