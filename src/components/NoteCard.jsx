import React,{useEffect,useRef,useState} from 'react';
import {useDraggable,useDroppable} from '@dnd-kit/core';
import {GripVertical,Ellipsis,Star,Pin,Maximize2,Check,Square,SquareCheck,FileText,Clock3} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {CatIcon,IconButton} from './ui.jsx';
import {useNotebook} from '../store.js';
import {handleTaskCompletionKey,completeTaskInEditor} from '../utils/taskCompletion.js';
export function MarkdownContent({content,onLink,onChecklist}){
 // ReactMarkdown escapes raw HTML; links allow only safe protocols by default.
 let idx=-1;
 const converted=content.replace(/\[\[([^\]\n]+)\]\]/g,(_,title)=>'['+title.replace(/[\[\]]/g,'')+'](daynote:'+encodeURIComponent(title)+')');
 return <ReactMarkdown remarkPlugins={[remarkGfm]} urlTransform={url=>url.startsWith('daynote:')||/^(https?:|mailto:|#)/i.test(url)?url:''} components={{
  a:({href,children})=>href?.startsWith('daynote:')?<button className="note-link" onClick={e=>{e.stopPropagation();onLink(decodeURIComponent(href.slice(8)))}}>{children}</button>:<a href={href||undefined} target="_blank" rel="noopener noreferrer" onClick={e=>e.stopPropagation()}>{children}</a>,
  img:({alt})=><span className="muted">[Image: {alt||"external image"}]</span>,
  input:({checked,type})=>{const i=++idx;return <input type={type} checked={checked||false} onClick={e=>e.stopPropagation()} onChange={()=>onChecklist?.(i)} disabled={!onChecklist} aria-label="Toggle checklist item"/>}
 }}>{converted}</ReactMarkdown>
}
export function NoteCard({note,categories,settings,selected,toggleSelect,editing,setEditing,openMenu,expand,onCategory,onLink}){
 const patch=useNotebook(s=>s.patch),card=useRef(null),body=useRef(null),title=useRef(null);
 const drag=useDraggable({id:'note:'+note.id,data:{type:'note',id:note.id}}),drop=useDroppable({id:'note-drop:'+note.id,data:{type:'note',id:note.id,date:note.noteDate}});
 const active=editing===note.id;const [manualFocus,setManualFocus]=useState(false);
 useEffect(()=>{if(active){if(manualFocus){body.current?.focus();setManualFocus(false)}else if(!card.current?.contains(document.activeElement)){title.current?.focus({preventScroll:true});card.current?.scrollIntoView({block:"nearest",behavior:"smooth"})}}},[active,manualFocus]);
 useEffect(()=>{if(active){const f=e=>{if(!card.current?.contains(e.target)&&!e.target.closest('.modal,.popover'))setEditing(null)};document.addEventListener('pointerdown',f);return()=>document.removeEventListener('pointerdown',f)}},[active]);
 const toggleChecklist=i=>{let current=-1;patch(note.id,{content:note.content.replace(/^(\s*[-*+]\s+\[)( |x|X)(\])/gm,(m,a,b,c)=>++current===i?a+(b===' '?'x':' ')+c:m)})};
 const start=()=>{if(note.isDeleted)return;setManualFocus(true);setEditing(note.id)};
 const autoSize=e=>{e.target.style.height='auto';e.target.style.height=e.target.scrollHeight+'px'};
 useEffect(()=>{if(active&&body.current){body.current.style.height='auto';body.current.style.height=Math.max(90,body.current.scrollHeight)+'px'}},[active,note.content]);
 return <article ref={el=>{card.current=el;drop.setNodeRef(el)}} className={'note-card color-'+note.backgroundColor+(selected?' selected':'')+(active?' editing':'')+(drag.isDragging?' dragging':'')+(drop.isOver?' drop-active':'')} style={{'--note-font':settings.fontSize+'px'}} data-testid="note-card">
  <header className="card-header">
    <button className="drag-handle" title="Drag note to a category or date" aria-label="Drag note" ref={drag.setNodeRef} {...drag.listeners} {...drag.attributes}><GripVertical size={16}/></button>
    <button className={'select-note '+(selected?'checked':'')} title="Select note" aria-label="Select note" onClick={()=>toggleSelect(note.id)}>{selected?<SquareCheck size={15}/>:<Square size={15}/>}</button>
    <span className="card-spacer"/>
    {note.isPinned&&<Pin size={13} className="indigo" fill="currentColor"/>}
    {note.isFavorite&&<Star size={14} className="gold" fill="currentColor"/>}
    <span className="card-actions"><IconButton icon={Maximize2} label="Expand note" onClick={()=>expand(note.id)}/><IconButton icon={Ellipsis} label="Note options" onClick={e=>openMenu(e,note.id)}/></span>
  </header>
  {active?<div className="inline-editor" onKeyDown={e=>{if(e.key==='Escape'){setEditing(null);e.stopPropagation()}}}><input ref={title} className="inline-title" aria-label="Note title" maxLength={300} value={note.title} placeholder="Untitled note" onChange={e=>patch(note.id,{title:e.target.value})}/><textarea ref={body} className="inline-content" aria-label="Note content" maxLength={200000} value={note.content} placeholder="Write something…" onInput={autoSize} onKeyDown={e=>handleTaskCompletionKey(e,content=>patch(note.id,{content}))} onChange={e=>patch(note.id,{content:e.target.value})}/><div className="inline-foot"><small>{note.content.trim()?note.content.trim().split(/\s+/).length:0} words</small><span className="row"><button className="text-button" type="button" title="Toggle task completion (Alt/Option + X)" aria-label="Toggle task completion" onMouseDown={e=>e.preventDefault()} onClick={()=>completeTaskInEditor(body.current,content=>patch(note.id,{content}))}><SquareCheck size={14}/> Complete</button><button className="text-button" onClick={()=>setEditing(null)}><Check size={14}/> Done</button></span></div></div>:<div className="card-main" onClick={start}>
   <h3>{note.title||(!note.content?'Untitled note':'')}</h3>
   <div className={'note-text '+(!note.content?'empty-text':'')} tabIndex={0} role="button" aria-label={'Edit '+(note.title||'note')} onKeyDown={e=>{if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();start()}}}>{note.content?(settings.markdown?<MarkdownContent content={note.content} onLink={onLink} onChecklist={note.isDeleted?undefined:toggleChecklist}/>:<div className="plain-content">{note.content}</div>):'Click to start writing…'}</div>
  </div>}
  <footer className="card-footer"><div className="chips">{categories.filter(c=>note.categoryIds.includes(c.id)).map(c=><button key={c.id} className="chip" title={c.name} style={{'--chip-color':c.color}} onClick={()=>onCategory(c.id)}><CatIcon category={c} size={12}/>{c.name}</button>)}</div><span className="card-time" title={'Updated '+new Date(note.updatedAt).toLocaleString()}>{new Date(note.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',timeZone:settings.timezone})}</span></footer>
 </article>
}
