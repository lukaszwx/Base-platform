// Regras adaptadas de lib/regras.ts e lib/estados-pedido.ts do Brasa Burguer.
// Toda decisão comercial é feita no servidor; valores monetários são inteiros em centavos.
import {randomUUID} from 'node:crypto';
export class ErroApi extends Error { constructor(mensagem,status=400){super(mensagem);this.status=status;} }
export const transicoes = {preparado:['confirmado','cancelado'],confirmado:['preparando','cancelado'],preparando:['entregue','cancelado'],entregue:[],cancelado:[]};
export function podeMudarEstado(atual,novo){return Object.hasOwn(transicoes,atual)&&transicoes[atual].includes(novo)}
const falha = mensagem=>{throw new ErroApi(mensagem)};
export function texto(valor,limite,rotulo,obrigatorio=true){
  if(typeof valor!=='string'||valor.length>limite||(obrigatorio&&!valor.trim())||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(valor))falha(rotulo+' inválido.');
  return valor.trim();
}
function inteiro(valor,min,max,rotulo){if(!Number.isSafeInteger(valor)||valor<min||valor>max)falha(rotulo+' inválido.');return valor}
function achar(lista,id){if(typeof id!=='string')falha('Identificador inválido.');const item=lista.find(x=>x.id===id);if(!item)throw new ErroApi('Registro não encontrado.',404);return item}
function campos(dados,permitidos){if(!dados||typeof dados!=='object'||Array.isArray(dados)||Object.keys(dados).some(chave=>!permitidos.includes(chave)))falha('Campos não permitidos.')}
export function calcularPedido(catalogo,itens){
  if(!Array.isArray(itens)||!itens.length||itens.length>20)falha('Informe de 1 a 20 itens.');
  const ids=new Set();
  const linhas=itens.map(item=>{
    campos(item,['produtoId','quantidade']);
    const produto=achar(catalogo.produtos,item.produtoId);
    if(ids.has(produto.id))falha('Item duplicado.');
    ids.add(produto.id);
    if(produto.disponibilidade!=='ativo')falha('Item indisponível.');
    const quantidade=inteiro(item.quantidade,1,99,'Quantidade');
    return {produtoId:produto.id,nome:produto.nome,quantidade,precoUnitario:produto.precoCentavos,precoTotal:produto.precoCentavos*quantidade};
  });
  return {linhas,total:linhas.reduce((s,i)=>s+i.precoTotal,0)};
}
export function executarAcao(dados,acao,entrada,demo=false){
  const limite=demo?12:200;
  switch(acao){
    case 'categoria.salvar': {
      campos(entrada,['id','nome']);const nome=texto(entrada.nome,60,'Nome');
      const item=entrada.id?achar(dados.categorias,entrada.id):null;
      if(dados.categorias.some(c=>c.id!==item?.id&&c.nome.toLowerCase()===nome.toLowerCase()))falha('Categoria já cadastrada.');
      if(item)item.nome=nome;else{if(dados.categorias.length>=limite)falha('Limite de categorias atingido.');dados.categorias.push({id:randomUUID(),nome})}break;
    }
    case 'categoria.excluir':{
      campos(entrada,['id']);const item=achar(dados.categorias,entrada.id);
      if(dados.produtos.some(p=>p.categoriaId===item.id))falha('Mova os itens desta categoria antes de excluir.');
      dados.categorias=dados.categorias.filter(c=>c.id!==item.id);break;
    }
    case 'produto.salvar':{
      campos(entrada,['id','nome','descricao','categoriaId','precoCentavos','disponibilidade']);
      const item=entrada.id?achar(dados.produtos,entrada.id):null;
      achar(dados.categorias,entrada.categoriaId);
      const novo={nome:texto(entrada.nome,100,'Nome'),descricao:texto(entrada.descricao??'',200,'Descrição',false),categoriaId:entrada.categoriaId,precoCentavos:inteiro(entrada.precoCentavos,0,10000000,'Valor'),disponibilidade:entrada.disponibilidade};
      if(!['ativo','esgotado','oculto'].includes(novo.disponibilidade))falha('Disponibilidade inválida.');
      if(item)Object.assign(item,novo);else{if(dados.produtos.length>=limite)falha('Limite de itens atingido.');dados.produtos.push({id:randomUUID(),...novo})}break;
    }
    case 'produto.excluir':{
      campos(entrada,['id']);const item=achar(dados.produtos,entrada.id);dados.produtos=dados.produtos.filter(p=>p.id!==item.id);break;
    }
    case 'pedido.criar':{
      campos(entrada,['cliente','itens']);if(dados.pedidos.length>=limite)falha('Limite de pedidos atingido.');
      const cliente=texto(entrada.cliente,80,'Referência');const resumo=calcularPedido(dados,entrada.itens);
      dados.pedidos.unshift({id:randomUUID(),cliente,estado:'preparado',criadoEm:new Date().toISOString(),...resumo});break;
    }
    case 'pedido.estado':{
      campos(entrada,['id','estado']);const pedido=achar(dados.pedidos,entrada.id);
      if(!podeMudarEstado(pedido.estado,entrada.estado))falha('Transição de estado não permitida.');
      pedido.estado=entrada.estado;break;
    }
    case 'configuracao.salvar':{
      campos(entrada,['nome','cor']);const nome=texto(entrada.nome,80,'Nome do negócio');
      if(typeof entrada.cor!=='string'||!/^#[0-9a-fA-F]{6}$/.test(entrada.cor))falha('Cor inválida.');
      dados.configuracao={nome,cor:entrada.cor};break;
    }
    default: throw new ErroApi('Operação não encontrada.',404);
  }
  return dados;
}
export function resumo(dados){
 const validos=dados.pedidos.filter(p=>p.estado!=='cancelado'),concluidos=validos.filter(p=>p.estado==='entregue');
 return {pedidos:dados.pedidos.length,ativos:validos.length-concluidos.length,totalCentavos:concluidos.reduce((s,p)=>s+p.total,0),itens:dados.produtos.filter(p=>p.disponibilidade==='ativo').length};
}
