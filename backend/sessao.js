// Sessão autenticada e cifrada pelo servidor. O navegador nunca recebe tokens Firebase em JavaScript.
import {randomBytes,createHash,createCipheriv,createDecipheriv} from 'node:crypto';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {ErroApi} from './regras.js';
const chaveLocal=randomBytes(32);
const producao=()=>process.env.NODE_ENV==='production'||Boolean(process.env.VERCEL);
function chave(){
  const segredo=process.env.CHAVE_SESSAO;
  if(!segredo){if(producao())throw new ErroApi('Configure a chave de sessão no servidor.',503);return chaveLocal}
  if(Buffer.from(segredo,'base64').length<32)throw new ErroApi('Chave de sessão inválida.',503);
  return createHash('sha256').update(segredo).digest();
}
export function selar(dados){
  const iv=randomBytes(12),cifra=createCipheriv('aes-256-gcm',chave(),iv);
  const conteudo=Buffer.concat([cifra.update(deflateRawSync(Buffer.from(JSON.stringify(dados)))),cifra.final()]);
  return Buffer.concat([iv,cifra.getAuthTag(),conteudo]).toString('base64url');
}
export function abrir(valor){
  if(typeof valor!=='string'||valor.length>3900)return null;
  const segredo=chave();
  try{const b=Buffer.from(valor,'base64url'),decifra=createDecipheriv('aes-256-gcm',segredo,b.subarray(0,12));decifra.setAuthTag(b.subarray(12,28));const s=JSON.parse(inflateRawSync(Buffer.concat([decifra.update(b.subarray(28)),decifra.final()]),{maxOutputLength:65536}).toString('utf8'));return s.exp>Date.now()?s:null}catch{return null}
}
export function lerSessao(req){const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('base_sessao='));return cookie?abrir(cookie.slice(12)):null}
export function gravarSessao(res,sessao){
  const valor=selar(sessao);if(valor.length>3700)throw new ErroApi('Limite da demonstração atingido. Remova registros ou reinicie.',409);
  res.setHeader('Set-Cookie','base_sessao='+valor+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+Math.max(0,Math.floor((sessao.exp-Date.now())/1000))+(producao()?'; Secure':''));
}
export function encerrarSessao(res){res.setHeader('Set-Cookie','base_sessao=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'+(producao()?'; Secure':''))}
