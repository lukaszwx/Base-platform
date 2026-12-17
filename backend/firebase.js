// Integração REST exclusivamente no backend, com Firebase Authentication e Firestore.
// A conta de serviço usa OAuth de servidor. A chave privada nunca é entregue ao navegador.
import {createSign} from 'node:crypto';
import {ErroApi} from './regras.js';
import {dadosIniciais} from './demonstracao.js';
export const configurado=()=>['FIREBASE_API_KEY','FIREBASE_PROJECT_ID','FIREBASE_CLIENT_EMAIL','FIREBASE_PRIVATE_KEY'].every(k=>Boolean(process.env[k]));
async function solicitar(url,opcoes={}) {
  let resposta;try{resposta=await fetch(url,{...opcoes,signal:AbortSignal.timeout(12000)})}catch{throw new ErroApi('Serviço temporariamente indisponível.',503)}
  const dados=await resposta.json().catch(()=>({}));
  return {resposta,dados};
}
export async function identidade(acao,corpo){
  if(!configurado())throw new ErroApi('Autenticação real ainda não configurada. Use a demonstração.',503);
  const {resposta,dados}=await solicitar('https://identitytoolkit.googleapis.com/v1/accounts:'+acao+'?key='+encodeURIComponent(process.env.FIREBASE_API_KEY),{method:'POST',headers:{'Content-Type':'application/json','X-Firebase-Locale':'pt-BR'},body:JSON.stringify(corpo)});
  if(!resposta.ok){
    if(acao==='sendOobCode'&&dados.error?.message==='EMAIL_NOT_FOUND')return {};
    if(acao==='lookup')throw new ErroApi('Sessão inválida. Entre novamente.',401);
    if(resposta.status===429||dados.error?.message?.includes('TOO_MANY'))throw new ErroApi('Tente novamente mais tarde.',429);
    if(resposta.status>=500)throw new ErroApi('Autenticação indisponível.',503);
    throw new ErroApi(acao==='signUp'?'Não foi possível criar a conta. Confira os dados.':'Não foi possível autenticar.',400);
  }
  return dados;
}
let acesso=null;
async function tokenServidor(){
  if(acesso&&acesso.exp>Date.now()+60000)return acesso.token;
  const agora=Math.floor(Date.now()/1000),codificar=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const jwt=codificar({alg:'RS256',typ:'JWT'})+'.'+codificar({iss:process.env.FIREBASE_CLIENT_EMAIL,scope:'https://www.googleapis.com/auth/datastore',aud:'https://oauth2.googleapis.com/token',iat:agora,exp:agora+3600});
  const assinatura=createSign('RSA-SHA256').update(jwt).sign(process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g,'\n'),'base64url');
  const {resposta,dados}=await solicitar('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:jwt+'.'+assinatura})});
  if(!resposta.ok||!dados.access_token)throw new ErroApi('Banco indisponível.',503);
  acesso={token:dados.access_token,exp:Date.now()+dados.expires_in*1000};return acesso.token;
}
async function documento(uid,metodo='GET',valor,versao){
  if(typeof uid!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(uid))throw new ErroApi('Identidade inválida.',401);
  const url='https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(process.env.FIREBASE_PROJECT_ID)+'/databases/(default)/documents/espacos/'+encodeURIComponent(uid)+(metodo==='PATCH'?'?'+(versao?'currentDocument.updateTime='+encodeURIComponent(versao):'currentDocument.exists=false'):'');
  return solicitar(url,{method:metodo,headers:{Authorization:'Bearer '+await tokenServidor(),'Content-Type':'application/json'},...(valor?{body:JSON.stringify({fields:{conteudo:{stringValue:JSON.stringify(valor)}}})}:{})});
}
export async function lerEspaco(uid){
  const {resposta,dados}=await documento(uid);
  if(resposta.status===404){return {dados:dadosIniciais(),versao:null}}
  if(!resposta.ok||!dados.fields?.conteudo?.stringValue)throw new ErroApi('Banco indisponível.',503);
  return {dados:JSON.parse(dados.fields.conteudo.stringValue),versao:dados.updateTime};
}
export async function salvarEspaco(uid,dados,versao){
  if(Buffer.byteLength(JSON.stringify(dados))>800000)throw new ErroApi('Limite de armazenamento atingido.',409);
  const r=await documento(uid,'PATCH',dados,versao);
  if(r.resposta.status===409||r.resposta.status===412||['FAILED_PRECONDITION','ALREADY_EXISTS','ABORTED'].includes(r.dados.error?.status))throw new ErroApi('O espaço foi atualizado. Tente novamente.',409);
  if(!r.resposta.ok)throw new ErroApi('Não foi possível salvar.',503);
}
