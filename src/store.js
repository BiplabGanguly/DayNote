import {create} from 'zustand';
import {get,set} from 'idb-keyval';
import {demoWorkspace,emptyWorkspace,newNote,updateNote,now,workspaceSchema} from '../shared/model.js';

export const localOnly=import.meta.env.VITE_LOCAL_ONLY==='true'&&!import.meta.env.PROD;
const CACHE=localOnly?'daynote-demo-v1':'daynote-private-v1';
let timer, writing=false, sequence=0, cacheWrites=Promise.resolve();
const persist=()=>{
 const {workspace,revision,dirty}=useNotebook.getState();
 const record={workspace,revision,dirty};
 cacheWrites=cacheWrites.catch(()=>{}).then(()=>set(CACHE,record)).catch(()=>{useNotebook.setState({storageError:'Browser storage unavailable. Export a backup to protect unsynced notes.'})});
};
async function api(method='GET',body){
 const res=await fetch('/api/workspace',{method,credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
 const result=await res.json().catch(()=>({error:'API unavailable'}));
 if(!res.ok){const err=new Error(result.error||'Request failed');err.status=res.status;err.result=result;throw err}return result;
}
function schedule(){clearTimeout(timer);timer=setTimeout(sync,850)}
async function sync(){
 const state=useNotebook.getState();if(localOnly||writing||!state.ready||!state.dirty||state.conflict)return;
 if(!navigator.onLine){useNotebook.setState({status:'offline'});return}
 writing=true;const seq=sequence;useNotebook.setState({status:'saving'});
 try{
  const result=await api('PUT',{workspace:state.workspace,baseRevision:state.revision});
  useNotebook.setState({revision:result.revision,dirty:sequence!==seq,status:sequence!==seq?'saving':'saved',authRequired:false});persist();
 }catch(e){if(e.status===409)useNotebook.setState({conflict:e.result,status:'conflict'});else useNotebook.setState({status:navigator.onLine?'error':'offline',error:e.message,authRequired:e.status===401});}
 finally{writing=false;if(useNotebook.getState().dirty&&sequence!==seq&&!useNotebook.getState().conflict)schedule()}
}
export const useNotebook=create((setState,getState)=>({
 workspace:emptyWorkspace(),revision:0,dirty:false,ready:false,status:'loading',conflict:null,error:'',authRequired:false,storageError:'',
 async boot(){
  if(getState().ready)return;
  let cached;try{cached=await get(CACHE)}catch{}
  if(cached&&workspaceSchema.safeParse(cached.workspace).success)setState({...cached,status:localOnly?'local':'loading'});else cached=null;
  if(localOnly){if(!cached)setState({workspace:demoWorkspace()});setState({ready:true,status:'local'});persist();return}
  try{
   const remote=await api();
   if(cached?.dirty){
    if(remote.revision!==cached.revision)setState({conflict:remote,status:'conflict'});
    else setState({status:'saving'});
   }else setState({workspace:remote.workspace,revision:remote.revision,dirty:false,status:'saved'});
  }catch(e){setState({status:navigator.onLine?'error':'offline',error:e.message,authRequired:e.status===401})}
  setState({ready:true});persist();if(getState().dirty&&!getState().conflict)schedule();
 },
 commit(fn){
  sequence++;
  setState(s=>({workspace:fn(s.workspace),dirty:!localOnly,status:localOnly?'local':s.conflict?'conflict':navigator.onLine?'saving':'offline'}));
  persist();schedule();
 },
 patch(ids,patch,options){
  const wanted=new Set(Array.isArray(ids)?ids:[ids]);
  getState().commit(w=>({...w,notes:w.notes.map(n=>wanted.has(n.id)?updateNote(n,typeof patch==='function'?patch(n):patch,options):n)}));
 },
 create(date,categoryIds=[],extra={}){
  const n=newNote(date,categoryIds,extra);
  getState().commit(w=>({...w,notes:[n,...w.notes]}));return n.id;
 },
 permanentlyDelete(ids){
  const wanted=new Set(ids);getState().commit(w=>({...w,notes:w.notes.filter(n=>!wanted.has(n.id)).map(n=>({...n,links:n.links.filter(x=>!wanted.has(x))}))}));
 },
 assign(ids,categoryId){getState().patch(ids,n=>({categoryIds:[...new Set([...n.categoryIds,categoryId])]}))},
 async retry(){if(getState().dirty)return sync();try{const result=await api();setState({...result,status:'saved',authRequired:false,error:''});persist()}catch(e){setState({error:e.message,status:'error',authRequired:e.status===401})}},
 resolveConflict(keepLocal){
  const c=getState().conflict;if(!c)return;
  if(keepLocal){setState({revision:c.revision,conflict:null,status:'saving',dirty:true});persist();schedule()}
  else{setState({workspace:c.workspace,revision:c.revision,dirty:false,conflict:null,status:'saved'});persist()}
 }
}));
window.addEventListener('online',()=>useNotebook.getState().retry());
window.addEventListener('offline',()=>{if(!localOnly)useNotebook.setState({status:'offline'})});
window.addEventListener('pagehide',persist);
window.addEventListener('beforeunload',e=>{if(useNotebook.getState().dirty){e.preventDefault();e.returnValue=''}});
