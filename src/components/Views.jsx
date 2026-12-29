import React,{useState} from 'react';
import {ChevronLeft,ChevronRight,Plus,CalendarDays,FileText,Link2,NotebookPen} from 'lucide-react';
import {dateIn,dateLabel,shiftDate,linkedIds} from '../../shared/model.js';
import {IconButton} from './ui.jsx';
export function CalendarView({workspace,onDay,onCreate}){
 const today=dateIn(workspace.settings.timezone);const [month,setMonth]=useState(today.slice(0,7));
 const start=month+'-01',offset=(new Date(start+'T12:00:00Z').getUTCDay()+6)%7,first=shiftDate(start,-offset);
 const move=n=>{const d=new Date(start+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);setMonth(d.toISOString().slice(0,7))};
 const notes=workspace.notes.filter(n=>!n.isDeleted&&!n.isArchived);
 return <div className="calendar-view"><div className="calendar-head"><h2>{dateLabel(start,{month:'long',year:'numeric'})}</h2><div className="row"><IconButton icon={ChevronLeft} label="Previous month" onClick={()=>move(-1)}/><button className="secondary-btn" onClick={()=>setMonth(today.slice(0,7))}>Today</button><IconButton icon={ChevronRight} label="Next month" onClick={()=>move(1)}/></div></div><div className="calendar-grid">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><div className="weekday" key={d}>{d}</div>)}{Array.from({length:42},(_,i)=>{const date=shiftDate(first,i),items=notes.filter(n=>n.noteDate===date);return <div className={'calendar-day '+(!date.startsWith(month)?'out':'')+(date===today?' current':'')} key={date}><button className="cal-date" onClick={()=>onDay(date)}>{Number(date.slice(-2))}{items.length>0&&<span>{items.length}</span>}</button><button className="cal-plus" title={'New note on '+date} onClick={()=>onCreate(date)}><Plus size={13}/></button>{items.slice(0,3).map(n=><button key={n.id} className="cal-note" onClick={()=>onDay(date)}>{n.title||'Untitled note'}</button>)}{items.length>3&&<small>+{items.length-3} more</small>}</div>})}</div></div>
}
export function ActivityView({workspace,onDay}){
 const today=dateIn(workspace.settings.timezone),notes=workspace.notes.filter(n=>!n.isDeleted);
 const counts={};for(const n of notes)counts[n.noteDate]=(counts[n.noteDate]||0)+1;
 let streak=0;for(let i=0;i<366&&counts[shiftDate(today,-i)];i++)streak++;
 const stats=[['Total notes',notes.length],['Today',counts[today]||0],['This week',notes.filter(n=>n.noteDate>=shiftDate(today,-6)&&n.noteDate<=today).length],['Day streak',streak]];
 return <div className="activity-view"><div className="stat-grid">{stats.map(([l,v])=><div className="panel" key={l}><span>{l}</span><strong>{v}</strong></div>)}</div><div className="panel"><h3>Writing activity</h3><p className="muted">Last 16 weeks · click a day to open notes</p><div className="heatmap">{Array.from({length:112},(_,i)=>{const d=shiftDate(today,i-111),n=counts[d]||0;return <button key={d} className={'heat h'+Math.min(n,4)} title={d+': '+n+' notes'} aria-label={d+': '+n+' notes'} onClick={()=>onDay(d)}/>})}</div></div></div>
}
export function GraphView({workspace,onOpen}){
 const notes=workspace.notes.filter(n=>!n.isDeleted),byId=new Map(notes.map(n=>[n.id,n]));
 const pairs=[];for(const n of notes)for(const t of linkedIds(n,notes))if(byId.has(t))pairs.push([n,byId.get(t)]);
 const connected=notes.filter(n=>pairs.some(p=>p.some(x=>x.id===n.id))).slice(0,32);
 const pos=new Map(connected.map((n,i)=>[n.id,{x:50+38*Math.cos(i*2*Math.PI/connected.length),y:50+38*Math.sin(i*2*Math.PI/connected.length)}]));
 return <div className="graph-view panel"><h3>Connected notes</h3>{connected.length?<div className="graph-canvas"><svg viewBox="0 0 100 100" preserveAspectRatio="none">{pairs.filter(([a,b])=>pos.has(a.id)&&pos.has(b.id)).map(([a,b],i)=><line key={i} x1={pos.get(a.id).x} y1={pos.get(a.id).y} x2={pos.get(b.id).x} y2={pos.get(b.id).y} stroke="currentColor" strokeWidth=".23"/>)}</svg>{connected.map(n=><button key={n.id} className="graph-node" style={{left:pos.get(n.id).x+'%',top:pos.get(n.id).y+'%'}} onClick={()=>onOpen(n.id)}>{n.title||'Untitled'}</button>)}</div>:<div className="empty-state"><Link2 size={32}/><h3>No connections yet</h3><p>Open a note and link it to another note.</p></div>}{pairs.map(([a,b],i)=><div className="link-row" key={i}><button onClick={()=>onOpen(a.id)}>{a.title||'Untitled'}</button><Link2 size={14}/><button onClick={()=>onOpen(b.id)}>{b.title||'Untitled'}</button></div>)}</div>
}
