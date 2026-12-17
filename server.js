import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import api from './backend/api.js';
const arquivos={'/':'index.html','/index.html':'index.html','/estilos.css':'estilos.css','/app.js':'app.js','/favicon.svg':'favicon.svg'};
const tipos={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',svg:'image/svg+xml'};
const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
export const servidor=createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',csp);res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  const caminho=new URL(req.url,'http://localhost').pathname;
  if(caminho.startsWith('/api/'))return api(req,res);
  if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;return res.end()}
  const arquivo=arquivos[caminho];if(!arquivo){res.statusCode=404;return res.end('Página não encontrada.')}
  try{const dados=await readFile(fileURLToPath(new URL('./frontend/'+arquivo,import.meta.url)));res.setHeader('Content-Type',tipos[arquivo.split('.').pop()]);res.end(req.method==='HEAD'?undefined:dados)}catch{res.statusCode=500;res.end('Falha interna.')}
});
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])servidor.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Base disponível na porta '+servidor.address().port));
