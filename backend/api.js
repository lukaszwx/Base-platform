import {randomUUID} from 'node:crypto';
import {ErroApi,executarAcao,resumo,texto} from './regras.js';
import {dadosIniciais} from './demonstracao.js';
import {configurado,identidade,lerEspaco,salvarEspaco} from './firebase.js';
import {lerSessao,gravarSessao,encerrarSessao} from './sessao.js';

const limite=new Map();
function limitar(req,rota){
  // Proteção básica por instância. Em produção, acrescente rate limit compartilhado no gateway.
  const ip=req.socket?.remoteAddress||'desconhecido',chave=ip+':'+rota,agora=Date.now();
  for(const [k,v] of limite)if(v.exp<agora)limite.delete(k);
  const atual=limite.get(chave)||{n:0,exp:agora+60000};atual.n++;limite.set(chave,atual);
  if(atual.n>12)throw new ErroApi('Muitas tentativas. Aguarde e tente novamente.',429);
}
async function corpo(req){
  if(!String(req.headers['content-type']||'').startsWith('application/json'))throw new ErroApi('Envie JSON.',415);
  if(Number(req.headers['content-length']||0)>12000)throw new ErroApi('Requisição muito grande.',413);
  let dados=req.body;
  if(dados===undefined){let tamanho=0;const partes=[];for await(const parte of req){tamanho+=Buffer.byteLength(parte);if(tamanho>12000)throw new ErroApi('Requisição muito grande.',413);partes.push(Buffer.from(parte))}dados=Buffer.concat(partes).toString()}
  if(typeof dados==='string'||Buffer.isBuffer(dados)){try{dados=JSON.parse(dados.toString())}catch{throw new ErroApi('JSON inválido.')}}
  if(!dados||typeof dados!=='object'||Array.isArray(dados)||Buffer.byteLength(JSON.stringify(dados))>12000)throw new ErroApi('Dados inválidos.');
  return dados;
}
function origem(req){
  const esperada=process.env.ORIGEM_PUBLICA||(process.env.VERCEL?'https://'+req.headers.host:'http://'+req.headers.host);
  if(!req.headers.origin||req.headers.origin!==esperada)throw new ErroApi('Origem não permitida.',403);
}
function enviar(res,status,dados){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(dados))}
function emailValido(valor){const email=texto(valor,160,'E-mail').toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new ErroApi('E-mail inválido.');return email}
async function autenticado(req){
  const s=lerSessao(req);if(!s)throw new ErroApi('Entre para continuar.',401);
  if(s.tipo==='demo')return s;
  if(s.tipo!=='real'||!s.token)throw new ErroApi('Sessão inválida.',401);
  const r=await identidade('lookup',{idToken:s.token});
  const usuario=r.users?.[0];if(!usuario||usuario.localId!==s.uid||usuario.disabled)throw new ErroApi('Sessão inválida.',401);
  return s;
}
export default async function api(req,res){
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  try {
    const url=new URL(req.url,'http://localhost'),rota=String(url.searchParams.get('rota')||url.pathname.replace(/^\/api\//,'')).replace(/^\//,'');
    const metodo=req.method;
    if(metodo!=='GET')origem(req);
    if(rota==='status'&&metodo==='GET')return enviar(res,200,{autenticacaoConfigurada:configurado()});
    if(rota==='demo'&&metodo==='POST'){limitar(req,rota);const s={tipo:'demo',uid:randomUUID(),exp:Date.now()+3600000,dados:dadosIniciais(true)};gravarSessao(res,s);return enviar(res,200,{sucesso:true})}
    if(rota==='sair'&&metodo==='POST'){encerrarSessao(res);return enviar(res,200,{sucesso:true})}
    if(['entrar','cadastro','recuperar'].includes(rota)&&metodo==='POST'){
      limitar(req,rota);const entrada=await corpo(req),email=emailValido(entrada.email);
      if(rota==='recuperar'){await identidade('sendOobCode',{requestType:'PASSWORD_RESET',email});return enviar(res,200,{mensagem:'Se houver uma conta, você receberá um e-mail de recuperação.'})}
      if(typeof entrada.senha!=='string'||entrada.senha.length<1||entrada.senha.length>128||(rota==='cadastro'&&entrada.senha.length<12))throw new ErroApi('Informe uma senha válida (cadastro: mínimo de 12 caracteres).');
      const dados=await identidade(rota==='cadastro'?'signUp':'signInWithPassword',{email,password:entrada.senha,returnSecureToken:true});
      if(!dados.localId||!dados.idToken)throw new ErroApi('Não foi possível autenticar.',503);
      const s={tipo:'real',uid:dados.localId,email,token:dados.idToken,exp:Date.now()+Math.min(3500000,Number(dados.expiresIn)*1000||3500000)};
      gravarSessao(res,s);return enviar(res,200,{sucesso:true});
    }
    const s=await autenticado(req);
    if(rota==='espaco'&&metodo==='GET'){
      const {dados}=s.tipo==='demo'?{dados:s.dados}:await lerEspaco(s.uid);
      return enviar(res,200,{dados,resumo:resumo(dados),demo:s.tipo==='demo',email:s.email||''});
    }
    if(rota==='acao'&&metodo==='POST'){
      const entrada=await corpo(req);if(Object.keys(entrada).some(k=>!['acao','dados'].includes(k)))throw new ErroApi('Campos não permitidos.');
      const estado=s.tipo==='demo'?{dados:s.dados,versao:null}:await lerEspaco(s.uid);
      const dados=executarAcao(estado.dados,entrada.acao,entrada.dados,s.tipo==='demo');
      if(s.tipo==='demo')gravarSessao(res,{...s,dados});else await salvarEspaco(s.uid,dados,estado.versao);
      return enviar(res,200,{dados,resumo:resumo(dados),demo:s.tipo==='demo',email:s.email||''});
    }
    throw new ErroApi('Rota não encontrada.',404);
  }catch(erro){if(!(erro instanceof ErroApi))console.error('Falha interna na API:',erro?.name);return enviar(res,erro instanceof ErroApi?erro.status:500,{erro:erro instanceof ErroApi?erro.message:'Ocorreu uma falha interna.'})}
}
