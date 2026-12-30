import { z } from 'zod';
export const id = () => globalThis.crypto.randomUUID();
export const now = () => new Date().toISOString();
export const dateIn = (timeZone='Asia/Kolkata', day=new Date()) => new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(day);
export const shiftDate = (date,offset) => { const d = new Date(date+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+offset); return d.toISOString().slice(0,10); };
export const dateLabel = (date,opts={weekday:'long',month:'long',day:'numeric',year:'numeric'}) => new Intl.DateTimeFormat('en-US',{timeZone:'UTC',...opts}).format(new Date(date+'T12:00:00Z'));
export const COLORS=['default','lavender','mint','peach','sand','blue','rose'];
export const CAT_COLORS=['#7869d8','#448978','#d48a36','#d66578','#4f8ac9','#8a909c','#a16dc0','#a6764c'];
export const ICONS=['folder','hash','flag','book','briefcase','code','heart','star','bookmark','target'];
export const defaultSettings = {theme:'system',layout:'masonry',sort:'newest',timezone:'Asia/Kolkata',fontSize:15,sidebarCollapsed:false,sections:['domain','tab','flag'],collapsedSections:[],markdown:true};
export const newNote = (date,categoryIds=[],data={}) => ({id:id(),title:'',content:'',noteDate:date,backgroundColor:'default',isPinned:false,isFavorite:false,isArchived:false,isDeleted:false,sortOrder:0,version:1,createdAt:now(),updatedAt:now(),deletedAt:null,categoryIds:[...new Set(categoryIds)],versions:[],links:[],...data});
export const newCategory = (kind,name,color=CAT_COLORS[0],icon=kind==='domain'?'folder':kind==='tab'?'hash':'flag',sortOrder=0) => ({id:id(),kind,name,color,icon,sortOrder,createdAt:now(),updatedAt:now()});
export const newTemplate = (name,title='',content='') => ({id:id(),name,title,content,createdAt:now()});
export const emptyWorkspace = () => ({notes:[],categories:[],templates:[
  newTemplate('Daily work log','Daily work log','## Completed\n- [ ] \n\n## In progress\n- [ ] \n\n## Tomorrow\n- '),
  newTemplate('Meeting notes','Meeting notes','## Agenda\n\n## Discussion\n\n## Action items\n- [ ] '),
  newTemplate('Learning notes','Learning notes','## What I learned\n\n## Examples\n\n## Next steps\n'),
  newTemplate('Project idea','Project idea','## Problem\n\n## Solution\n\n## Next steps\n')
],settings:{...defaultSettings}});
export function demoWorkspace(){
 const w=emptyWorkspace(), t=dateIn(), y=shiftDate(t,-1);
 w.categories=[newCategory('domain','Office',CAT_COLORS[0],'briefcase'),newCategory('domain','Personal',CAT_COLORS[1],'heart',1),newCategory('domain','Learning',CAT_COLORS[3],'book',2),newCategory('tab','SQL Server',CAT_COLORS[4],'code'),newCategory('tab','.NET',CAT_COLORS[0],'hash',1),newCategory('tab','React.js',CAT_COLORS[1],'hash',2),newCategory('flag','Important',CAT_COLORS[3],'flag'),newCategory('flag','Follow up',CAT_COLORS[2],'flag',1)];
 const make=(title,content,indices,extra={})=>newNote(t,indices.map(i=>w.categories[i].id),{title,content,...extra});
 w.notes=[make('Daily work log','## Today’s focus\n- [x] Review incentive reports\n- [ ] Validate depot targets\n- [ ] Share updated files\n\nKeep the confirmation notes here.',[0,6],{isPinned:true}),make('SQL performance notes','Review the execution plan before adding indexes.\n\n- Avoid unnecessary scans\n- Check joins and cardinality\n- Measure before and after',[0,3],{backgroundColor:'lavender'}),make('Ideas for the weekend','Build a small tool to simplify repetitive work. Start with the smallest useful version.',[1],{backgroundColor:'mint'}),make('React patterns','Explore custom hooks for reusable logic. Keep UI components focused on presentation.',[2,5]),make('Remember to follow up','Confirm the revised report with the team before migration.',[0,7],{backgroundColor:'sand'}),make('A little progress every day','Make space for learning, rest and the work that matters.',[1],{isFavorite:true}),make('Yesterday’s notes','Reviewed database mappings and made a checklist for the next release.',[0,3],{noteDate:y})]; return w;
}
const str=z.string().max(200000), short=z.string().max(300), ident=z.string().min(1).max(80), iso=z.string().datetime(), date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{try{return new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v}catch{return false}});
export const settingsSchema=z.object({theme:z.enum(['light','dark','system']),layout:z.enum(['masonry','grid','list','compact']),sort:z.enum(['newest','oldest','modified','alphabetical','manual']),timezone:short.refine(v=>{try{dateIn(v);return true}catch{return false}}),fontSize:z.number().int().min(12).max(22),sidebarCollapsed:z.boolean(),sections:z.array(z.enum(['domain','tab','flag'])).length(3).refine(v=>new Set(v).size===3),collapsedSections:z.array(z.enum(['domain','tab','flag'])).max(3),markdown:z.boolean()});
export const categorySchema=z.object({id:ident,kind:z.enum(['domain','tab','flag']),name:z.string().trim().min(1).max(80),color:z.string().regex(/^#[0-9a-fA-F]{6}$/),icon:z.enum(ICONS),sortOrder:z.number().int(),createdAt:iso,updatedAt:iso});
export const noteSchema=z.object({id:ident,title:short,content:str,noteDate:date,backgroundColor:z.enum(COLORS),isPinned:z.boolean(),isFavorite:z.boolean(),isArchived:z.boolean(),isDeleted:z.boolean(),sortOrder:z.number().int(),version:z.number().int().min(1),createdAt:iso,updatedAt:iso,deletedAt:iso.nullable(),categoryIds:z.array(ident).max(5000),versions:z.array(z.object({id:ident,title:short,content:str,createdAt:iso})).max(100),links:z.array(ident).max(5000)});
export const workspaceSchema=z.object({notes:z.array(noteSchema).max(5000),categories:z.array(categorySchema).max(5000),templates:z.array(z.object({id:ident,name:short.min(1),title:short,content:str,createdAt:iso})).max(1000),settings:settingsSchema}).superRefine((w,ctx)=>{
 const unique=(arr)=>new Set(arr).size===arr.length;
 const ns=new Set(w.notes.map(n=>n.id)),cs=new Set(w.categories.map(c=>c.id));
 if(ns.size!==w.notes.length||cs.size!==w.categories.length||!unique(w.templates.map(x=>x.id))||!unique(w.notes.flatMap(n=>n.versions.map(v=>v.id))))ctx.addIssue({code:'custom',message:'Duplicate entity IDs'});
 for(const n of w.notes)if(!unique(n.categoryIds)||!unique(n.links)||n.categoryIds.some(c=>!cs.has(c))||n.links.some(l=>!ns.has(l)||l===n.id))ctx.addIssue({code:'custom',message:'Invalid note relationships'});
});
export const updateNote=(note,patch,{recordHistory=true}={})=>{
 const changed=('title'in patch && patch.title!==note.title)||('content'in patch && patch.content!==note.content);
 let versions=note.versions;
 // Retain one pre-edit snapshot per five-minute editing window.
 if(recordHistory&&changed&&(note.title||note.content)&&(!versions[0]||Date.now()-Date.parse(versions[0].createdAt)>300000))versions=[{id:id(),title:note.title,content:note.content,createdAt:now()},...versions].slice(0,50);
 return {...note,...patch,versions:patch.versions??versions,updatedAt:now(),version:note.version+1};
};
export function matchingNotes(w,view,{search='',filterIds=[],from='',to='',day=''}={}){
 let list=w.notes.filter(n=>view==='trash'?n.isDeleted:view==='archive'?n.isArchived&&!n.isDeleted:!n.isArchived&&!n.isDeleted);
 const today=dateIn(w.settings.timezone);
 if(view==='today'||view==='yesterday'||view==='day')list=list.filter(n=>n.noteDate===(day||(view==='yesterday'?shiftDate(today,-1):today)));
 if(view==='favorites')list=list.filter(n=>n.isFavorite);
 if(view==='pinned')list=list.filter(n=>n.isPinned);
 if(w.categories.some(c=>c.id===view))list=list.filter(n=>n.categoryIds.includes(view));
 if(filterIds.length)list=list.filter(n=>filterIds.every(c=>n.categoryIds.includes(c)));
 if(from)list=list.filter(n=>n.noteDate>=from); if(to)list=list.filter(n=>n.noteDate<=to);
 if(search.trim()){const q=search.toLowerCase().trim();list=list.filter(n=>[n.title,n.content,n.noteDate,...w.categories.filter(c=>n.categoryIds.includes(c.id)).map(c=>c.name)].join(' ').toLowerCase().includes(q))}
 const sort=w.settings.sort;
 return list.sort((a,b)=>(Number(b.isPinned)-Number(a.isPinned))||(sort==='manual'?a.sortOrder-b.sortOrder:sort==='oldest'?a.createdAt.localeCompare(b.createdAt):sort==='modified'?b.updatedAt.localeCompare(a.updatedAt):sort==='alphabetical'?a.title.localeCompare(b.title):b.createdAt.localeCompare(a.createdAt)));
}

export function linkedIds(note,notes){
 const titles=[...note.content.matchAll(/\[\[([^\]\n]+)\]\]/g)].map(m=>m[1].trim().toLowerCase());
 return [...new Set([...note.links,...notes.filter(n=>n.id!==note.id&&!n.isDeleted&&n.title&&titles.includes(n.title.toLowerCase())).map(n=>n.id)])];
}
