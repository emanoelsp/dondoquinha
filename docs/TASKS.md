# Tasks

## Concluído

- [x] Setup inicial Next.js 15 + TypeScript + Tailwind CSS
- [x] Configurar Firebase (Auth + Firestore) via env vars
- [x] Criar layout base (header fixo com scroll behavior, footer)
- [x] Header com navegação, busca expandível, menu mobile, animações Framer Motion
- [x] Homepage: carrossel de banners, seção de benefícios, CTA
- [x] Seção de destaques na homepage
- [x] Seção de outlet na homepage
- [x] Seção de kits na homepage
- [x] Seção de avaliações recentes na homepage
- [x] Seção de categorias na homepage
- [x] Página de listagem de produtos com filtros (preço, cor, idade, categoria, subcategoria)
- [x] Skeleton de loading na página de produtos (Suspense boundary)
- [x] Cadastro de cliente multi-step (dados pessoais, senha, endereço)
- [x] Remodelação UI/UX do cadastro de clientes em Stepper de 3 etapas (Mobile UX, WCAG 2.2, skeleton de CEP e service `clienteService.ts`)
- [x] Validação de CPF no cadastro
- [x] Auto-preenchimento de endereço via CEP (API ViaCEP)
- [x] Validação de formulário com React Hook Form + Zod
- [x] Persistência do cadastro no Firestore (`clientes/{uid}`)
- [x] Página de perfil do cliente (editar dados pessoais e endereço de entrega com ViaCEP no layout Split-Screen Editorial)
- [x] Header pós-login com troca dinâmica de "Entrar" por "Perfil", "Cadastrar" por "Pedidos", "Buscar" direcionando para `/produtos` e "Carrinho" direcionando para `/carrinho`
- [x] Página de acompanhamento de pedidos (`/clientes/pedidos`) com lista geral de pedidos e timeline de rastreamento individual
- [x] Página de Suporte, Trocas e Devoluções (`/clientes/suporte`) com envio de mensagem/reclamação/comentário, seleção de pedido e itens para troca, aviso de conferência de integridade e geração de etiqueta de troca + código de postagem reversa dos Correios
- [x] Página de produtos no carrinho (`/carrinho`) integrada ao `cartService.ts` e listagem de produtos (`/produtos`)
- [x] Fluxo completo de Avaliação de Produtos do Pedido (`reviewService.ts`, aviso de avaliação pendente em `/clientes/pedidos`, tela de avaliação por produto em `/avaliacoes`, cálculo de média de estrelinhas por produto em `/produtos` e últimas 10 avaliações acima de 4 estrelas na Homepage `/`)
- [x] Menu principal sem o item "Avaliações" e botão "Buscar" visível apenas em `Início` (`/`) e `Contatos` (`/contatos`)
- [x] Botão de recuperar senha na tela de entrar (`login.tsx`) e modal SweetAlert de "E-mail já está em uso" no cadastro (`/clientes/cadastro`) com retorno ao Passo 1 focando o e-mail (preservando os dados preenchidos) ou envio de e-mail de recuperação com timer de 5s redirecionando para a tela de entrar
- [x] Emblema vetorial HD da logo (`LogoEmblem.tsx`) no header e footer + Seção "Encontre os seus desejos" (`pesquisacategorias.tsx`) e Coleção (`listaprodutos.tsx`) com +4 cores diretas, botão de Paleta de Cores com todas as cores principais por nome e multi-seleção de cores e categorias sincronizada via URL
- [x] Melhorias na página de Coleção (`listaprodutos.tsx`): barra de faixa de preço visível com preenchimento em degradê rosa, select box customizado para "Ordenar por", botão de esconder/expandir filtros em todas as telas e paginação responsiva (Desktop: 3 linhas × 4 produtos = 12/página; Tablet: 2 linhas × 4 produtos = 8/página; Celular: 4 produtos/página)
- [x] Remodelação do módulo de Clientes no Back Office (`/gestor`): remoção do menu horizontal duplicado, sub-menu em Clientes (`Dashboard & Insights` e `Lista de Clientes`), indicadores estratégicos reais do Firestore e ficha cadastral completa com edição (ViaCEP), desativação/reativação e exclusão definitiva com validações prévias e confirmações em SweetAlert
- [x] Modal de login (UI pronta)
- [x] Página de avaliações com filtros (estrelas, produto, data, coleção, categoria)
- [x] Página de contatos (informações, FAQ, horários)
- [x] Painel gestor com tabs: Visão Geral, Pedidos, Produtos, Clientes
- [x] Deploy em produção na Vercel

## Em andamento

- [ ]

## Backlog — Prioritário

- [x] Conectar login modal ao Firebase Auth (signInWithEmailAndPassword) e abrir automaticamente com e-mail preenchido após o cadastro
- [ ] Auth guard no perfil do cliente `/clientes` (redirecionar se não logado)
- [x] Auth guard no painel gestor `/gestor` (apenas admins) + Cabeçalho Gestor Back Office padrão (ocultando Header e Footer da vitrine)
- [x] Persistir produtos no Firestore (coleção `produtos`) via `productService.ts`
- [x] Conectar listagem de produtos ao Firestore (sincronizado em tempo real com a vitrine `/produtos`)
- [x] CRUD completo de produtos no painel gestor (`/gestor`): sub-menu `Dashboard & Insights` (focado em faturamento e insights de produtos: Curva ABC, receita por categoria/linha e margem líquida) e `Lista & Estoque`, botão `Cadastrar Novo Produto`, características (cor principal + variações, categoria, linha, idade, SKU), gestor de estoque e faturamento (custo, venda, margem, lucro e potencial de estoque) com validações prévias em SweetAlert
- [x] Gestão completa de Pedidos e Rastreamento Próprio no Back Office (`/gestor` via `pedidosgestor.tsx` e `orderService.ts`) sincronizada em tempo real com `/clientes/pedidos`: sub-menu `Dashboard & Insights` (avisos operacionais de SLA de pedidos sem atualização há X dias, fila de preparo e despacho, percentuais por etapa e faturamento) + `Lista & Etapas` separada por `Novos`, `Preparando`, `Em Trânsito` e `Entregues`, com liberação/geração do código de postagem e edição de cada etapa da linha do tempo da cliente com validações em SweetAlert
- [x] Dashboard Principal Executivo 360° (`visaogeral.tsx`) + Módulo de Integração de Frete (Correios/Jadlog) e Emissão de Nota Fiscal Eletrônica NF-e (`fretenotafiscalgestor.tsx`) com simulador de frete por CEP, emissão de NF-e Série 001 (Chave de 44 dígitos) e impressão de DANFE Simplificado + Etiqueta
- [x] Sistema de Cadastro e Gestão de Cupons de Desconto no Back Office (`cuponsgestor.tsx` e `couponService.ts`): cupons de percentual (% OFF), valor fixo (R$) e Frete Grátis com limite de usos, pedido mínimo e validade
- [x] Checkout Completo no Carrinho de Compras (`/carrinho`): cálculo de frete por CEP em tempo real (Correios PAC, SEDEX e Jadlog), aplicação de cupons de desconto sincronizados com o Back Office e finalização de pagamento no Checkout Transparente Mercado Pago / Mercado Livre (PIX com QR Code e 5% OFF extra, Cartão em até 5x sem juros e Saldo Mercado Livre) criando pedidos reais no Firestore
- [ ] Carrinho de compras: estado global com Zustand, persistir no localStorage
- [ ] Página de detalhes do produto (`/produtos/[id]`)
- [ ] Instalar shadcn/ui e migrar componentes críticos

## Backlog — Funcionalidades futuras

- [x] Catálogo 100% real de produtos no Firestore (`produtos`), sem produtos fake e com controle de até 8 Produtos em Destaque na Home
- [x] Upload de imagens de produtos conectado ao Firebase Storage (`storageService.ts` + fallback WebP otimizado)
- [x] Pedidos 100% reais no Firestore (`pedidos`), com remoção/expurgo de pedidos fake e baixa automática de estoque no checkout
- [x] Dashboards do Back Office alimentados 100% por indicadores reais do banco de dados
- [x] Checkout transparente com integração Mercado Pago / Mercado Livre, cálculo de frete por CEP e cupons de desconto
- [ ] Confirmação de pedido por e-mail (Resend)
- [x] Gestão real de pedidos no painel gestor
- [x] Histórico de pedidos do cliente
- [x] Avaliações reais no Firestore (coleção `avaliacoes`) e chamados de suporte reais (`contatos_suporte`)
- [x] Revisão "Menos é Mais" em todo o sistema: remoção de jargões técnicos de desenvolvimento (`Firestore`, `Firebase Storage`, `ViaCEP`, `coleção ...`) e textos/blocos redundantes na vitrine, área do cliente, carrinho e Back Office
- [x] Busca de produtos funcional (`/produtos?q=`)
- [ ] CRUD de categorias no Firestore
- [ ] TanStack Query para cache de dados do Firestore
- [ ] Favoritos / wishlist
- [x] Rastreamento de pedido

## Backlog — Qualidade

- [ ] Instalar e configurar Jest
- [ ] Instalar e configurar React Testing Library
- [ ] Instalar e configurar Playwright
- [ ] Testes unitários: validação CPF, CEP, schemas Zod
- [ ] Testes de componente: formulário de cadastro (loading, error, success)
- [ ] Testes E2E: fluxo de cadastro → login → listagem de produtos
- [ ] Migrar componentes inline para `/src/services` (Firestore)
- [ ] Adicionar TanStack Query para requests do Firestore
- [ ] Padronizar estados de UI: loading skeleton, empty, error, success em todos os componentes
