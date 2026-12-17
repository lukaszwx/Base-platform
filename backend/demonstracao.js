// Dados inteiramente fictícios. Não contém registros ou credenciais do Brasa Burguer.
export function dadosIniciais(demo=false){
  const dados={configuracao:{nome:demo?'Estúdio Base':'Meu negócio',cor:'#335ce6'},categorias:[],produtos:[],pedidos:[]};
  if(!demo)return dados;
  dados.categorias=[{id:'cat-1',nome:'Serviços'},{id:'cat-2',nome:'Produtos'}];
  dados.produtos=[
    {id:'p-1',nome:'Serviço essencial',descricao:'Plano de entrada',categoriaId:'cat-1',precoCentavos:8900,disponibilidade:'ativo'},
    {id:'p-2',nome:'Serviço completo',descricao:'Plano personalizado',categoriaId:'cat-1',precoCentavos:14900,disponibilidade:'ativo'},
    {id:'p-3',nome:'Item padrão',descricao:'Item de demonstração',categoriaId:'cat-2',precoCentavos:4900,disponibilidade:'ativo'}
  ];
  dados.pedidos=[
    {id:'ped-1',cliente:'Atendimento 001',estado:'preparado',criadoEm:new Date().toISOString(),total:8900,linhas:[{produtoId:'p-1',nome:'Serviço essencial',quantidade:1,precoUnitario:8900,precoTotal:8900}]},
    {id:'ped-2',cliente:'Atendimento 002',estado:'entregue',criadoEm:new Date(Date.now()-86400000).toISOString(),total:14900,linhas:[{produtoId:'p-2',nome:'Serviço completo',quantidade:1,precoUnitario:14900,precoTotal:14900}]},
    {id:'ped-3',cliente:'Atendimento 003',estado:'confirmado',criadoEm:new Date(Date.now()-172800000).toISOString(),total:9800,linhas:[{produtoId:'p-3',nome:'Item padrão',quantidade:2,precoUnitario:4900,precoTotal:9800}]}
  ];
  return dados;
}
