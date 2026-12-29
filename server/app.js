import 'dotenv/config';
import express from 'express';
import {timingSafeEqual,createHash} from 'node:crypto';
import {z} from 'zod';
import {workspaceSchema} from '../shared/model.js';
import {readWorkspace,writeWorkspace,Conflict} from './workspace.js';

const app=express();
app.disable('x-powered-by');
app.use((req,res,next)=>{
 res.set({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});
 const pass=process.env.DAYNOTE_PASSWORD;
 // Production fails closed. Local development without a password is allowed only on loopback.
 if((!pass||pass.length<20||pass==='replace-with-a-strong-private-password') && (process.env.NODE_ENV==='production'||process.env.VERCEL))return res.status(503).json({error:'Private access is not configured.'});
 if(pass){
  const auth=req.get('authorization')||'';
  let supplied='';try{if(auth.startsWith('Basic '))supplied=Buffer.from(auth.slice(6),'base64').toString('utf8')}catch{}
  const hash=s=>createHash('sha256').update(s).digest();
  if(!timingSafeEqual(hash(supplied),hash('daynote:'+pass))){
   res.set('WWW-Authenticate','Basic realm="DayNote", charset="UTF-8"');
   return res.status(401).json({error:'Private notebook. Unlock with your password.'});
  }
 }
 // Reject cross-origin mutations and form posts (no CORS access).
 if(!['GET','HEAD','OPTIONS'].includes(req.method)){
  const origin=req.get('origin');const host=req.get('x-forwarded-host')||req.get('host');
  if(origin&&new URL(origin).host!==host)return res.status(403).json({error:'Cross-origin request rejected.'});
  if(!req.is('application/json'))return res.status(415).json({error:'JSON required.'});
 }
 next();
});
app.use(express.json({limit:'8mb'}));
const api=express.Router();
api.get('/unlock',(req,res)=>res.redirect('/'));
api.get('/health',(req,res)=>res.json({status:'ok'}));
api.get('/workspace',async(req,res)=>res.json(await readWorkspace()));
api.put('/workspace',async(req,res)=>{
 const parsed=z.object({baseRevision:z.number().int().nonnegative(),workspace:workspaceSchema}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:parsed.error.issues[0]?.message||'Invalid workspace.'});
 try{res.json(await writeWorkspace(parsed.data.baseRevision,parsed.data.workspace))}
 catch(err){if(err instanceof Conflict)return res.status(409).json({error:'A newer cloud version exists.',...await readWorkspace()});throw err}
});
app.use('/api',api);
app.use((req,res)=>res.status(404).json({error:'Not found.'}));
app.use((err,req,res,next)=>{console.error(err.code||err.name);res.status(err.status||500).json({error:err.status===413?'Notebook exceeds the 8 MB sync limit. Export a backup and reduce its size.':'Unable to process the request.'})});
export default app;
