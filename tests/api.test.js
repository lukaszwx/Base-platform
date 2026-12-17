import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {servidor} from '../server.js';
import {calcularPedido,podeMudarEstado} from '../backend/regras.js';
import {dadosIniciais} from '../backend/demonstracao.js';

let origem;
before(async()=>{await new Promise(resolve=>servidor.listen(0,'127.0.0.1',resolve));origem='http://127.0.0.1:'+servidor.address().port});
after(()=>new Promise(resolve=>servidor.close(resolve)));
async function chamar(rota,{cookie,corpo,origin=origem}={}){
 const r=await fetch(origem+'/api/'+rota,{method:corpo===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),...(corpo!==undefined?{Origin:origin,'Content-Type':'application/json'}:{})},...(corpo!==undefined?{body:JSON.stringify(corpo)}:{})});
 return {status:r.status,dados:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],cabecalho:r.headers.get('set-cookie')};
}
test('bloqueia acesso anônimo e origem externa',async()=>{
 assert.equal((await chamar('espaco')).status,401);
 assert.equal((await chamar('demo',{corpo:{},origin:'https://outro.example'})).status,403);
});
test('sessão HttpOnly e isolamento entre demonstrações',async()=>{
 const a=await chamar('demo',{corpo:{}}),b=await chamar('demo',{corpo:{}});
 assert.equal(a.status,200);assert.match(a.cabecalho,/HttpOnly/);assert.match(a.cabecalho,/SameSite=Strict/);
 const alteracao=await chamar('acao',{cookie:a.cookie,corpo:{acao:'configuracao.salvar',dados:{nome:'Negócio A',cor:'#112233'}}});
 assert.equal(alteracao.status,200);assert.equal((await chamar('espaco',{cookie:alteracao.cookie})).dados.dados.configuracao.nome,'Negócio A');
 assert.equal((await chamar('espaco',{cookie:b.cookie})).dados.dados.configuracao.nome,'Estúdio Base');
 const falso=a.cookie.slice(0,30)+(a.cookie[30]==='A'?'B':'A')+a.cookie.slice(31);
 assert.equal((await chamar('espaco',{cookie:falso})).status,401);
});
test('pedido usa preço real e rejeita preço e quantidade manipulados',async()=>{
 const a=await chamar('demo',{corpo:{}});
 for(const item of [{produtoId:'p-1',quantidade:-1},{produtoId:'p-1',quantidade:1.5},{produtoId:'p-1',quantidade:1,precoUnitario:1},{produtoId:'inexistente',quantidade:1}]){
   const r=await chamar('acao',{cookie:a.cookie,corpo:{acao:'pedido.criar',dados:{cliente:'Teste',itens:[item]}}});
   assert.ok([400,404].includes(r.status));
 }
 const r=await chamar('acao',{cookie:a.cookie,corpo:{acao:'pedido.criar',dados:{cliente:'Teste',itens:[{produtoId:'p-1',quantidade:2}]}}});
 assert.equal(r.status,200);assert.equal(r.dados.dados.pedidos[0].total,17800);
});
test('impede alterações de estado indevidas e atributos de administrador',async()=>{
 const a=await chamar('demo',{corpo:{}});
 const r=await chamar('acao',{cookie:a.cookie,corpo:{acao:'pedido.estado',dados:{id:'ped-1',estado:'entregue'}}});
 assert.equal(r.status,400);
 const admin=await chamar('acao',{cookie:a.cookie,corpo:{acao:'configuracao.salvar',dados:{nome:'X',cor:'#112233',admin:true}}});
 assert.equal(admin.status,400);
 const outro=await chamar('acao',{cookie:a.cookie,corpo:{acao:'produto.excluir',uid:'outro',dados:{id:'p-1'}}});
 assert.equal(outro.status,400);
});
test('valida catálogo e bloqueia exclusão de categoria em uso',async()=>{
 const a=await chamar('demo',{corpo:{}});
 assert.equal((await chamar('acao',{cookie:a.cookie,corpo:{acao:'categoria.excluir',dados:{id:'cat-1'}}})).status,400);
 const r=await chamar('acao',{cookie:a.cookie,corpo:{acao:'produto.salvar',dados:{nome:'Novo',descricao:'Teste',categoriaId:'cat-1',precoCentavos:-100,disponibilidade:'ativo'}}});
 assert.equal(r.status,400);
});
test('regras herdadas: cálculo e transições',()=>{
 assert.equal(calcularPedido(dadosIniciais(true),[{produtoId:'p-3',quantidade:3}]).total,14700);
 assert.equal(podeMudarEstado('confirmado','preparando'),true);
 assert.equal(podeMudarEstado('entregue','preparado'),false);
});
test('sem configuração Firebase, autenticação real falha de forma fechada',async()=>{
 if(process.env.FIREBASE_API_KEY)return;
 const r=await chamar('entrar',{corpo:{email:'teste@example.com',senha:'validateste123'}});
 assert.equal(r.status,503);assert.equal(r.cookie,undefined);
});
