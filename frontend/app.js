// Interface da Base. O navegador apenas apresenta dados e envia intenções à API.
const $ = seletor=>document.querySelector(seletor);
const app=$('#app'), telaAcesso=app.innerHTML;
const caminhos={
 seta:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 grade:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 caixa:'<path d="m12 3 9 5v9l-9 5-9-5V8l9-5Zm0 9 9-4m-9 4L3 8m9 4v10"/>',
 lista:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 9h6m-6 4h6m-6 4h4M10 4V2h4v2"/>',
 ajustes:'<circle cx="12" cy="12" r="3"/><path d="m12 2 2 3 3 1 3-.4 2 3-2 3v2l2 3-2 3-3-.4-3 1-2 3-2-3-3-1-3 .4-2-3 2-3v-2L2 9l2-3 3 .4 3-1z" transform="translate(1 1) scale(.9)"/>',
 escudo:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
 email:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
 cadeado:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
 sair:'<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m5-12 4 4-4 4m-7-4h11"/>',
 mais:'<path d="M12 5v14M5 12h14"/>',
 buscar:'<circle cx="10.7" cy="10.7" r="6.7"/><path d="m16 16 4.5 4.5"/>',
 editar:'<path d="M4 16 3 21l5-1L20 8l-4-4L4 16Zm10-10 4 4"/>',
 lixo:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
 fechar:'<path d="m6 6 12 12M18 6 6 18"/>',
 moeda:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10m3-8H11a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9"/>',
 relogio:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 renovar:'<path d="M20 7v5h-5A8 8 0 1 0 19 17M20 12l-3-4"/>',
};
const icone=nome=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(caminhos[nome]||'')+'</svg>';
function preencherIcones(){document.querySelectorAll('[data-icone]').forEach(el=>el.innerHTML=icone(el.dataset.icone))}
const seguro=valor=>String(valor??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const moeda=centavos=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(centavos/100);
const nomeEstado={preparado:'Pendente',confirmado:'Confirmado',preparando:'Em andamento',entregue:'Concluído',cancelado:'Cancelado',ativo:'Ativo',esgotado:'Indisponível',oculto:'Oculto'};
const secoes={inicio:['Visão geral','grade'],catalogo:['Catálogo','caixa'],pedidos:['Pedidos','lista'],configuracoes:['Configurações','ajustes']};
let modo='entrar',estado=null,secao='inicio',ocupado=false,temporizador;
async function api(rota,dados,metodo=dados===undefined?'GET':'POST'){
  const resposta=await fetch('/api/'+rota,{method:metodo,credentials:'same-origin',...(dados!==undefined?{headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)}:{})});
  const r=await resposta.json().catch(()=>({erro:'Serviço indisponível.'}));
  if(!resposta.ok){const e=new Error(r.erro||'Não foi possível continuar.');e.status=resposta.status;throw e}return r;
}
function notificar(mensagem){const el=$('#notificacao');el.textContent=mensagem;el.hidden=false;clearTimeout(temporizador);temporizador=setTimeout(()=>el.hidden=true,4000)}
function mensagemAcesso(texto='',erro=false){const el=$('#mensagem-acesso');if(!el)return;el.hidden=!texto;el.textContent=texto;el.classList.toggle('erro',erro)}
function alternarModo(novo){
  modo=novo;const recuperar=modo==='recuperar',cadastro=modo==='cadastro';
  $('.abas-acesso').dataset.modo=modo;
  $('.abas-acesso').hidden=recuperar;
  document.querySelectorAll('.aba[data-modo]').forEach(el=>{const ativo=el.dataset.modo===modo;el.classList.toggle('ativa',ativo);el.setAttribute('aria-selected',String(ativo))});
  $('#titulo-acesso').textContent=recuperar?'Recuperar senha.':cadastro?'Crie seu espaço.':'Bem-vindo de volta.';
  $('#subtitulo-acesso').textContent=recuperar?'Informe o e-mail da sua conta.':cadastro?'Comece a organizar seu negócio.':'Acesse seu espaço de gestão.';
  $('#campo-senha').hidden=recuperar;$('#senha').required=!recuperar;$('#senha').minLength=cadastro?12:1;
  $('#senha').autocomplete=cadastro?'new-password':'current-password';$('#dica-senha').hidden=!cadastro;$('#esqueceu').hidden=cadastro||recuperar;$('#voltar-acesso').hidden=!recuperar;
  $('#senha').type='password';$('#ver-senha').setAttribute('aria-pressed','false');$('#ver-senha').setAttribute('aria-label','Mostrar senha');
  $('#enviar-acesso span').textContent=recuperar?'Enviar link':cadastro?'Criar conta':'Entrar';
  if(recuperar)$('#email').focus();
  mensagemAcesso();const conteudo=$('#form-conteudo');conteudo.classList.remove('animar');requestAnimationFrame(()=>conteudo.classList.add('animar'));
}
async function entrarDemo(botao){
  if(ocupado)return;ocupado=true;botao.disabled=true;
  try{await api('demo',{});estado=await api('espaco');secao='inicio';renderPainel()}
  catch(e){mensagemAcesso(e.message,true);notificar(e.message)}finally{ocupado=false;botao.disabled=false}
}
function configurarAcesso(){
  preencherIcones();alternarModo('entrar');
  document.querySelectorAll('.aba[data-modo]').forEach(el=>el.onclick=()=>alternarModo(el.dataset.modo));
  $('#esqueceu').onclick=()=>alternarModo('recuperar');$('#voltar-acesso').onclick=()=>alternarModo('entrar');
  $('#ver-senha').onclick=()=>{const senha=$('#senha'),visivel=senha.type==='password';senha.type=visivel?'text':'password';$('#ver-senha').setAttribute('aria-pressed',String(visivel));$('#ver-senha').setAttribute('aria-label',visivel?'Ocultar senha':'Mostrar senha')};
  $('#demo-topo').onclick=e=>entrarDemo(e.currentTarget);$('#demo-form').onclick=e=>entrarDemo(e.currentTarget);
  $('#form-acesso').onsubmit=async e=>{
    e.preventDefault();if(ocupado)return;ocupado=true;const botao=$('#enviar-acesso'),acao=modo;botao.disabled=true;mensagemAcesso();
    try{const resposta=await api(acao,{email:$('#email').value,senha:acao==='recuperar'?undefined:$('#senha').value},'POST');if(acao==='recuperar'){mensagemAcesso(resposta.mensagem)}else{estado=await api('espaco');secao='inicio';renderPainel()}}
    catch(erro){mensagemAcesso(erro.message,true)}finally{ocupado=false;botao.disabled=false}
  };
  const nota=$('#nota-auth');api('status').then(r=>{if(!r.autenticacaoConfigurada&&nota.isConnected)nota.textContent='Autenticação real em configuração. A demonstração está disponível.'}).catch(()=>{});
}
function mostrarAcesso(){estado=null;app.innerHTML=telaAcesso;configurarAcesso()}
function botao(texto,acao,tipo='secundario',i='mais'){return '<button class="botao '+tipo+'" data-acao="'+acao+'" type="button">'+icone(i)+seguro(texto)+'</button>'}
function botaoIcone(i,acao,id,rotulo){return '<button type="button" class="icone-botao" data-acao="'+acao+'" data-id="'+seguro(id)+'" aria-label="'+seguro(rotulo)+'" title="'+seguro(rotulo)+'">'+icone(i)+'</button>'}
function status(valor){return '<span class="status '+seguro(valor)+'">'+seguro(nomeEstado[valor]||valor)+'</span>'}
function tabelaPedidos(pedidos){return pedidos.length?'<div class="table-wrap"><table><thead><tr><th>Referência</th><th>Data</th><th>Valor</th><th>Status</th><th></th></tr></thead><tbody>'+pedidos.map(p=>'<tr><td><strong>'+seguro(p.cliente)+'</strong><small>#'+seguro(p.id.slice(0,8))+'</small></td><td>'+seguro(new Date(p.criadoEm).toLocaleDateString('pt-BR'))+'</td><td>'+moeda(p.total)+'</td><td>'+status(p.estado)+'</td><td><div class="acoes">'+botaoIcone('seta','pedido.ver',p.id,'Ver pedido')+'</div></td></tr>').join('')+'</tbody></table></div>':'<p class="vazio">Nenhum pedido registrado.</p>'}
function renderInicio(){
 const {dados,resumo:r}=estado,contagens=Object.keys(nomeEstado).slice(0,5).map(k=>[k,dados.pedidos.filter(p=>p.estado===k).length]),max=Math.max(1,...contagens.map(p=>p[1]));
 const cards=[['Faturamento concluído',moeda(r.totalCentavos),'moeda','Pedidos concluídos'],['Pedidos registrados',r.pedidos,'lista','Todos os registros'],['Em atendimento',r.ativos,'relogio','Pedidos em aberto'],['Itens ativos',r.itens,'caixa','No catálogo']];
 return '<div class="metricas">'+cards.map(c=>'<article class="metrica"><span>'+c[0]+icone(c[2])+'</span><strong>'+c[1]+'</strong><small>'+c[3]+'</small></article>').join('')+'</div><div class="grade-painel"><section class="caixa-painel"><div class="cabecalho-caixa"><h2>Pedidos por situação</h2></div><div class="grafico">'+contagens.map(([k,v])=>'<div class="barra-linha"><span>'+nomeEstado[k]+'</span><div class="trilho"><i style="width:'+v/max*100+'%"></i></div><strong>'+v+'</strong></div>').join('')+'</div></section><section class="caixa-painel"><div class="cabecalho-caixa"><h2>Ações rápidas</h2></div><button class="acao-rapida" data-acao="produto.novo">'+icone('caixa')+'Cadastrar item'+icone('seta')+'</button><button class="acao-rapida" data-acao="pedido.novo">'+icone('lista')+'Registrar pedido'+icone('seta')+'</button><button class="acao-rapida" data-secao="configuracoes">'+icone('ajustes')+'Personalizar espaço'+icone('seta')+'</button></section></div><section class="caixa-painel"><div class="cabecalho-caixa"><h2>Pedidos recentes</h2><button class="link" data-secao="pedidos">Ver todos</button></div>'+tabelaPedidos(dados.pedidos.slice(0,5))+'</section>';
}
function linhasProdutos(filtro=''){const dados=estado.dados,consulta=filtro.toLocaleLowerCase('pt-BR');return dados.produtos.filter(p=>(p.nome+' '+p.descricao).toLocaleLowerCase('pt-BR').includes(consulta)).map(p=>'<tr><td><strong>'+seguro(p.nome)+'</strong><small>'+seguro(p.descricao)+'</small></td><td>'+seguro(dados.categorias.find(c=>c.id===p.categoriaId)?.nome||'')+'</td><td>'+moeda(p.precoCentavos)+'</td><td>'+status(p.disponibilidade)+'</td><td><div class="acoes">'+botaoIcone('editar','produto.editar',p.id,'Editar item')+botaoIcone('lixo','produto.excluir',p.id,'Excluir item')+'</div></td></tr>').join('')||'<tr><td colspan="5" class="vazio">Nenhum item encontrado.</td></tr>'}
function renderCatalogo(){
 const dados=estado.dados;
 return '<section class="caixa-painel"><div class="toolbar"><h2>Categorias</h2>'+botao('Nova categoria','categoria.nova')+'</div><div class="categorias">'+(dados.categorias.map(c=>'<div class="categoria-item">'+seguro(c.nome)+botaoIcone('editar','categoria.editar',c.id,'Editar categoria')+botaoIcone('lixo','categoria.excluir',c.id,'Excluir categoria')+'</div>').join('')||'<small>Cadastre uma categoria para começar.</small>')+'</div></section><section class="caixa-painel" style="margin-top:16px"><div class="toolbar"><div class="campo"><span>'+icone('buscar')+'</span><input id="buscar-produto" aria-label="Buscar itens" placeholder="Buscar no catálogo"></div>'+botao('Novo item','produto.novo','principal')+'</div><div class="table-wrap"><table><thead><tr><th>Item</th><th>Categoria</th><th>Valor</th><th>Status</th><th></th></tr></thead><tbody id="lista-produtos">'+linhasProdutos()+'</tbody></table></div></section>';
}
function renderPedidos(){return '<section class="caixa-painel"><div class="toolbar"><h2>Histórico de pedidos</h2>'+botao('Novo pedido','pedido.novo','principal')+'</div>'+tabelaPedidos(estado.dados.pedidos)+'</section>'}
function renderConfiguracoes(){const c=estado.dados.configuracao;return '<section class="caixa-painel config-grade"><div class="cabecalho-caixa"><h2>Identidade do espaço</h2></div><form id="form-configuracao" class="form-painel"><div><label for="nome-negocio">Nome do negócio</label><input id="nome-negocio" maxlength="80" required value="'+seguro(c.nome)+'"></div><div><label for="cor-negocio">Cor principal</label><input id="cor-negocio" type="color" value="'+seguro(c.cor)+'"></div><button class="botao principal" type="submit">Salvar identidade</button></form></section>'+(estado.demo?'<section class="caixa-painel config-grade" style="margin-top:16px"><div class="cabecalho-caixa"><h2>Demonstração</h2></div><p class="vazio" style="text-align:left;padding:0 0 15px">Os dados são fictícios e temporários. Não use informações reais de clientes.</p>'+botao('Reiniciar demonstração','demo.reiniciar','secundario','renovar')+'</section>':'')}
function renderPainel(){
 const c=estado.dados.configuracao,nome=c.nome,letra=seguro(nome.slice(0,1).toUpperCase()),titulo=secoes[secao][0],descricao={inicio:'Acompanhe sua operação.',catalogo:'Organize seus produtos e serviços.',pedidos:'Acompanhe os atendimentos.',configuracoes:'Ajuste a plataforma ao seu negócio.'}[secao];
 app.innerHTML='<div class="painel"><aside class="lateral"><a class="marca" href="/" aria-label="Base"><span class="simbolo"><i></i><i></i><i></i></span>base<span class="ponto">.</span></a><div class="espaco-botao"><span class="avatar">'+letra+'</span><div style="min-width:0"><strong>'+seguro(nome)+'</strong><small>Meu espaço</small></div></div><nav class="navegacao" aria-label="Menu principal">'+Object.entries(secoes).map(([k,v])=>'<button class="nav-botao '+(secao===k?'selecionado':'')+'" data-secao="'+k+'" '+(secao===k?'aria-current="page"':'')+'>'+icone(v[1])+v[0]+'</button>').join('')+'</nav><button class="botao sair" data-acao="sair" aria-label="Sair">'+icone('sair')+'Sair</button></aside><main class="conteudo-painel"><header class="topo-painel"><div><h1>'+titulo+'</h1><p>'+descricao+'</p></div><div class="identidade-topo">'+(estado.demo?'<span class="tag-demo">Demonstração</span>':'')+'<span class="avatar">'+letra+'</span></div></header>'+({inicio:renderInicio,catalogo:renderCatalogo,pedidos:renderPedidos,configuracoes:renderConfiguracoes}[secao])()+'</main></div><dialog class="modal" id="modal"></dialog>';
 // A cor é validada novamente antes de ser aplicada como propriedade CSS.
 if(/^#[0-9a-f]{6}$/i.test(c.cor))$('.painel').style.setProperty('--azul',c.cor);
 if($('#buscar-produto'))$('#buscar-produto').oninput=e=>$('#lista-produtos').innerHTML=linhasProdutos(e.target.value);
 if($('#form-configuracao'))$('#form-configuracao').onsubmit=e=>{e.preventDefault();acaoServidor('configuracao.salvar',{nome:$('#nome-negocio').value,cor:$('#cor-negocio').value},e.submitter)};
}
function abrirModal(titulo,conteudo,submit,rotulo='Salvar'){
 const el=$('#modal');el.innerHTML='<div class="modal-topo"><h2>'+seguro(titulo)+'</h2><button class="icone-botao" type="button" data-acao="modal.fechar" aria-label="Fechar">'+icone('fechar')+'</button></div><form class="form-painel" id="modal-form">'+conteudo+(submit?'<p class="mensagem erro" id="modal-erro" role="alert" hidden></p><div class="modal-acoes"><button type="button" class="botao secundario" data-acao="modal.fechar">Cancelar</button><button type="submit" class="botao principal">'+seguro(rotulo)+'</button></div>':'')+'</form>';el.showModal();
 $('#modal-form').onsubmit=e=>{e.preventDefault();if(submit)submit(e.submitter)};
}
async function acaoServidor(acao,dados,botao){
 if(ocupado)return;ocupado=true;if(botao)botao.disabled=true;
 try{estado=await api('acao',{acao,dados});if($('#modal')?.open)$('#modal').close();renderPainel();notificar('Alteração salva.')}
 catch(e){if(e.status===401){mostrarAcesso();notificar(e.message)}else if($('#modal-erro')){$('#modal-erro').textContent=e.message;$('#modal-erro').hidden=false}else notificar(e.message)}
 finally{ocupado=false;if(botao)botao.disabled=false}
}
function formularioCategoria(item){abrirModal(item?'Editar categoria':'Nova categoria','<div><label for="categoria-nome">Nome</label><input id="categoria-nome" required maxlength="60" value="'+seguro(item?.nome)+'"></div>',b=>acaoServidor('categoria.salvar',{id:item?.id,nome:$('#categoria-nome').value},b))}
function formularioProduto(item){
 const cats=estado.dados.categorias;
 if(!cats.length){notificar('Cadastre uma categoria primeiro.');formularioCategoria();return}
 abrirModal(item?'Editar item':'Novo item','<div><label for="produto-nome">Nome</label><input id="produto-nome" maxlength="100" required value="'+seguro(item?.nome)+'"></div><div><label for="produto-desc">Descrição</label><textarea id="produto-desc" maxlength="200">'+seguro(item?.descricao)+'</textarea></div><div><label for="produto-cat">Categoria</label><select id="produto-cat" required>'+cats.map(c=>'<option value="'+seguro(c.id)+'" '+(c.id===item?.categoriaId?'selected':'')+'>'+seguro(c.nome)+'</option>').join('')+'</select></div><div><label for="produto-preco">Valor (R$)</label><input id="produto-preco" type="number" min="0" max="100000" step="0.01" inputmode="decimal" required value="'+(item?item.precoCentavos/100:'')+'"></div><div><label for="produto-status">Disponibilidade</label><select id="produto-status">'+['ativo','esgotado','oculto'].map(v=>'<option value="'+v+'" '+(v===item?.disponibilidade?'selected':'')+'>'+nomeEstado[v]+'</option>').join('')+'</select></div>',b=>acaoServidor('produto.salvar',{id:item?.id,nome:$('#produto-nome').value,descricao:$('#produto-desc').value,categoriaId:$('#produto-cat').value,precoCentavos:Math.round(Number($('#produto-preco').value)*100),disponibilidade:$('#produto-status').value},b));
}
function formularioPedido(){
 const ativos=estado.dados.produtos.filter(p=>p.disponibilidade==='ativo');
 if(!ativos.length){notificar('Cadastre um item ativo primeiro.');return}
 abrirModal('Novo pedido','<div><label for="pedido-cliente">Referência do atendimento</label><input id="pedido-cliente" maxlength="80" required placeholder="Ex.: Atendimento 004"></div><div><label>Itens e quantidades</label>'+ativos.map(p=>'<label class="linha-item"><span>'+seguro(p.nome)+'<small style="display:block">'+moeda(p.precoCentavos)+'</small></span><input class="pedido-quantidade" data-produto="'+seguro(p.id)+'" aria-label="Quantidade de '+seguro(p.nome)+'" type="number" min="0" max="99" step="1" value="0"></label>').join('')+'</div><small>O servidor calcula e valida os valores ao registrar.</small>',b=>acaoServidor('pedido.criar',{cliente:$('#pedido-cliente').value,itens:[...document.querySelectorAll('.pedido-quantidade')].filter(i=>Number(i.value)>0).map(i=>({produtoId:i.dataset.produto,quantidade:Number(i.value)}))},b),'Registrar');
}
function detalhesPedido(p){
 if(!p)return;
 const opcoes={preparado:['confirmado','cancelado'],confirmado:['preparando','cancelado'],preparando:['entregue','cancelado'],entregue:[],cancelado:[]}[p.estado]||[];
 abrirModal(p.cliente,'<div>'+status(p.estado)+'</div><div class="detalhes-pedido">'+p.linhas.map(i=>'<div><span>'+i.quantidade+' × '+seguro(i.nome)+'</span><strong>'+moeda(i.precoTotal)+'</strong></div>').join('')+'<div><strong>Total</strong><strong>'+moeda(p.total)+'</strong></div></div>'+(opcoes.length?'<div><label for="pedido-estado">Alterar situação</label><select id="pedido-estado">'+opcoes.map(k=>'<option value="'+k+'">'+nomeEstado[k]+'</option>').join('')+'</select></div>':'<small>Pedido encerrado.</small>'),opcoes.length?b=>acaoServidor('pedido.estado',{id:p.id,estado:$('#pedido-estado').value},b):null,'Atualizar');
}
app.addEventListener('click',async e=>{
 const btn=e.target.closest('button');if(!btn||!estado)return;
 if(btn.dataset.secao){secao=btn.dataset.secao;if(secoes[secao]){renderPainel();window.scrollTo(0,0)}return}
 const acao=btn.dataset.acao,id=btn.dataset.id;if(!acao)return;
 const dados=estado.dados;
 switch(acao){
 case 'modal.fechar':$('#modal').close();break;
 case 'sair':try{await api('sair',{});mostrarAcesso()}catch(err){notificar(err.message)}break;
 case 'demo.reiniciar':if(confirm('Reiniciar todos os dados desta demonstração?'))await entrarDemo(btn);break;
 case 'categoria.nova':formularioCategoria();break;
 case 'categoria.editar':formularioCategoria(dados.categorias.find(c=>c.id===id));break;
 case 'produto.novo':formularioProduto();break;
 case 'produto.editar':formularioProduto(dados.produtos.find(p=>p.id===id));break;
 case 'categoria.excluir':case 'produto.excluir':abrirModal('Excluir registro','<p>Esta ação não pode ser desfeita.</p>',b=>acaoServidor(acao,{id},b),'Excluir');break;
 case 'pedido.novo':formularioPedido();break;
 case 'pedido.ver':detalhesPedido(dados.pedidos.find(p=>p.id===id));break;
 }
});
configurarAcesso();
api('espaco').then(r=>{estado=r;renderPainel()}).catch(()=>{});
