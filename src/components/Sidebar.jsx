import React from 'react';
import {useDraggable,useDroppable} from '@dnd-kit/core';
import {NotebookPen,CalendarDays,Layers,Calendar,Star,Pin,Archive,Trash2,Settings,Sun,Moon,PanelLeftClose,Plus,ChevronDown,ChevronRight,Ellipsis,Clock3,Share2,Activity,GripVertical,X} from 'lucide-react';
import {CatIcon,IconButton} from './ui.jsx';
export const NAV=[['today','Today',CalendarDays],['yesterday','Yesterday',Clock3],['all','All notes',Layers],['calendar','Calendar',Calendar],['favorites','Favorites',Star],['pinned','Pinned',Pin],['recent','Recently edited',Clock3],['graph','Connections',Share2],['activity','Activity',Activity],['archive','Archive',Archive],['trash','Trash',Trash2]];
function CategoryRow({category,active,count,onClick,onEdit}){
 const drag=useDraggable({id:'category:'+category.id,data:{type:'category',id:category.id,kind:category.kind}});
 const drop=useDroppable({id:'category-drop:'+category.id,data:{type:'category',id:category.id,kind:category.kind}});
 return <div ref={drop.setNodeRef} className={'nav-row cat-row '+(active?'active ':'')+(drop.isOver?'drop-active ':'')+(drag.isDragging?'dragging':'')}>
  <button className="nav-main" onClick={onClick}><CatIcon category={category}/><span>{category.name}</span><small>{count}</small></button>
  <button className="cat-edit" title={'Edit '+category.name} aria-label={'Edit '+category.name} onClick={onEdit}><Ellipsis size={15}/></button>
  <button className="cat-grip" title={'Reorder '+category.name} aria-label={'Reorder '+category.name} ref={drag.setNodeRef} {...drag.listeners} {...drag.attributes}><GripVertical size={13}/></button>
 </div>
}
function Section({kind,categories,settings,workspace,view,navigate,openCategory,patchSettings}){
 const label=kind==='domain'?'Domains':kind==='tab'?'Tabs':'Flags';
 const collapsed=settings.collapsedSections.includes(kind);
 const drag=useDraggable({id:'section:'+kind,data:{type:'section',kind}}),drop=useDroppable({id:'section-drop:'+kind,data:{type:'section',kind}});
 return <section className={'nav-section '+(drop.isOver?'drop-active':'')} ref={drop.setNodeRef}>
  <div className="section-heading"><button ref={drag.setNodeRef} {...drag.listeners} {...drag.attributes} className="section-grip" aria-label={'Reorder '+label}><GripVertical size={12}/></button><button className="section-label" onClick={()=>patchSettings({collapsedSections:collapsed?settings.collapsedSections.filter(k=>k!==kind):[...settings.collapsedSections,kind]})}>{collapsed?<ChevronRight size={13}/>:<ChevronDown size={13}/>} {label}</button><IconButton icon={Plus} label={'Add '+kind} onClick={()=>openCategory(kind)}/></div>
  {!collapsed&&categories.filter(c=>c.kind===kind).sort((a,b)=>a.sortOrder-b.sortOrder).map(c=><CategoryRow key={c.id} category={c} active={view===c.id} count={workspace.notes.filter(n=>!n.isDeleted&&!n.isArchived&&n.categoryIds.includes(c.id)).length} onClick={()=>navigate(c.id)} onEdit={()=>openCategory(kind,c)}/>)}
  {!collapsed&&!categories.some(c=>c.kind===kind)&&<button className="nav-empty" onClick={()=>openCategory(kind)}>+ Add {kind}</button>}
 </section>
}
export function Sidebar({workspace,view,navigate,newNote,openCategory,patchSettings,openSettings,closeMobile,mobileOpen}){
 const {categories,settings}=workspace;
 return <><div className={'mobile-scrim '+(mobileOpen?'shown':'')} onClick={closeMobile}/><aside className={'sidebar '+(settings.sidebarCollapsed?'collapsed ':'')+(mobileOpen?'mobile-open':'')}>
  <div className="brand"><div className="brand-mark"><NotebookPen size={23}/></div><div><strong>DayNote</strong><small>Personal workspace</small></div><IconButton className="mobile-close" icon={X} label="Close sidebar" onClick={closeMobile}/></div>
  <button className="primary-btn new-sidebar" onClick={newNote}><Plus size={19}/> New note <kbd>N</kbd></button>
  <div className="side-scroll">
   <div className="sidebar-caption">Workspace</div>
   {NAV.slice(0,9).map(([id,label,Icon])=><button key={id} className={'nav-row nav-main '+(view===id?'active':'')} onClick={()=>navigate(id)}><Icon size={17}/><span>{label}</span>{id==='today'&&<small>•</small>}</button>)}
   <div className="sidebar-line"/>
   {settings.sections.map(kind=><Section key={kind} {...{kind,categories,settings,workspace,view,navigate,openCategory,patchSettings}}/>)}
   <div className="sidebar-line"/>
   {NAV.slice(9).map(([id,label,Icon])=><button key={id} className={'nav-row nav-main '+(view===id?'active':'')} onClick={()=>navigate(id)}><Icon size={17}/><span>{label}</span></button>)}
  </div>
  <footer className="sidebar-footer"><button className="nav-row nav-main" onClick={openSettings}><Settings size={17}/><span>Settings</span></button><div className="footer-line"><span>Made for your day.</span><IconButton icon={settings.theme==='dark'?Sun:Moon} label="Toggle theme" onClick={()=>patchSettings({theme:settings.theme==='dark'?'light':'dark'})}/><IconButton icon={PanelLeftClose} className="desktop-only" label="Collapse sidebar" onClick={()=>patchSettings({sidebarCollapsed:true})}/></div></footer>
 </aside></>
}
