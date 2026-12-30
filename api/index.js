import app from '../server/app.js';
export default function handler(req,res){
 const parsed=new URL(req.url,'http://localhost');
 if(parsed.pathname==='/api/index'||parsed.pathname==='/api'){
  const path=parsed.searchParams.get('route');
  if(path&&/^[a-z-]+$/.test(path)){parsed.searchParams.delete('route');req.url='/api/'+path+(parsed.search||'')}
 }
 return app(req,res);
}
