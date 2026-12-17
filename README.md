# Base Platform

Molde de gestão independente para apresentar e personalizar aplicações comerciais. Não é uma loja. A versão inicial oferece um espaço administrativo neutro, com catálogo, categorias, pedidos, indicadores e identidade visual.

## Iniciar localmente

Requer Node.js 22 ou superior. Não há dependências de terceiros.

```bash
npm run dev
```

Abra `http://localhost:3000`. O botão **Experimentar demonstração** funciona sem Firebase, sem senha e com dados fictícios. A demonstração foi feita para apresentar a interface, não para guardar dados reais: dura uma hora, é isolada por sessão e pode ser reiniciada. A sessão fictícia é cifrada e autenticada pelo servidor e tem limite de tamanho.

```bash
npm run build   # valida a sintaxe dos módulos
npm test        # valida regras e rotas HTTP
```

## Arquitetura

```text
frontend/       HTML, CSS, JavaScript e interface responsiva
backend/        sessões, autorização, Firebase e regras de negócio
api/index.js    entrada da API para hospedagem serverless
tests/          testes das regras e da API
server.js       servidor de desenvolvimento
```

O frontend não acessa o banco nem usa Firebase SDK. Apenas solicita operações HTTP. O servidor deriva o espaço da identidade autenticada, valida tipos e limites, calcula o valor do pedido com os preços do catálogo e decide quais alterações são permitidas. Nenhuma função/admin informada pelo cliente é aceita.

A lógica de catálogo, preços em centavos e transições de pedidos foi adaptada dos módulos `lib/regras.ts`, `lib/estados-pedido.ts` e das rotas administrativas do repositório Brasa-Burguer. Os módulos específicos de restaurante, imagens, credenciais e integrações anteriores não foram copiados. O projeto original não é modificado.

## Ativar autenticação e persistência reais

1. Crie um **novo projeto Firebase**, separado do Brasa Burger.
2. Ative Authentication com e-mail e senha; configure modelos de recuperação de senha e domínios autorizados.
3. Crie um banco Cloud Firestore. Publique as regras de `firestore.rules`, que bloqueiam o acesso direto por clientes.
4. Crie uma conta de serviço com permissões mínimas necessárias para ler e gravar no Firestore. A chave privada fica exclusivamente nas variáveis de ambiente do servidor, nunca no GitHub.
5. Copie `.env.example` para `.env` e preencha as variáveis. Gere a chave aleatória de sessão conforme o comando do arquivo.
6. Inicie novamente. A API usa Firebase Authentication para cadastro, login e recuperação. Os tokens ficam em cookie HttpOnly, cifrado e autenticado. A API confere a identidade junto ao Firebase a cada acesso privado. O Firestore fica acessível apenas pelo backend, usando OAuth da conta de serviço e condições de versão em atualizações.
7. Cadastros reais possuem apenas o próprio espaço. Não concedem acesso ao espaço de terceiros nem administração global.

## Vercel

O repositório inclui `vercel.json` e a função `api/index.js`. Importe como projeto **Other**, com comando de build `npm run build` e diretório estático `frontend`. Em produção, preencha `CHAVE_SESSAO` com uma chave robusta e `ORIGEM_PUBLICA` com a URL HTTPS exata. As quatro variáveis Firebase são necessárias para login real e dados persistentes; sem elas, apenas a demonstração fica disponível. Não reutilize variáveis de ambiente do Brasa Burger.

## Segurança e limites desta versão

- Sessões cifradas com AES-256-GCM, cookies HttpOnly/SameSite=Strict e Secure em produção.
- Bloqueio de origens externas para operações de escrita; não há CORS aberto.
- Rotas privadas autenticadas; acesso ao espaço derivado no servidor.
- Regras do Firestore fechadas ao cliente. As permissões IAM da conta de serviço precisam ser configuradas corretamente.
- Campos permitidos e validação no servidor; valores de pedidos recalculados. A interface não confirma pagamentos.
- Limites de tamanho e quantidade, mensagens sem dados internos e proteção inicial contra tentativas repetidas.
- A proteção contra tentativas é por instância; antes de produção pública, configure limitação distribuída e proteção contra abuso no gateway.
- A demonstração usa estado cifrado em cookie. É descartável e não é uma fonte de dados confiável para operações reais; sessões antigas podem ser reapresentadas apenas no modo demo.
- A persistência real da versão inicial usa um documento por conta, com limitação de tamanho e controle de concorrência. Não é arquitetura final para grandes volumes.
- Login, cadastro e recuperação reais exigem um projeto Firebase configurado; ainda precisam de testes com o provedor real e de revisão de segurança antes da comercialização.
- Para produção, adicionar verificação de e-mail, revogação de sessão centralizada, monitoramento e trilha de auditoria; integrar pagamentos apenas com verificação no servidor/webhook. Não armazena cartão e não simula PIX pago.

## Interface

Acesso em uma única página, alternância entre entrar, criar conta e recuperar senha sem recarregar, ícone animado para revelar senha, navegação adaptada ao celular, suporte a redução de movimentos e identidade personalizável. Conteúdo demonstrativo em português.
