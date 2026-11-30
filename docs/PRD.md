# PRD - Product Requirements Document

## Tipo de projeto

Sistema Web — E-commerce de acessórios infantis

## Objetivo

Dondoquinha é um e-commerce voltado para a venda de acessórios infantis femininos (tiaras, laços, kits, presilhas, bolsas, pulseiras, faixas). O sistema permite que clientes naveguem pelo catálogo, se cadastrem, e que administradores gerenciem produtos, pedidos e clientes via painel gestor.

## Público-alvo

Mães e responsáveis por meninas (0–12 anos) que buscam acessórios de moda infantil com conveniência online. Usuários no Brasil, com foco mobile.

## Problema que resolve

Pequenas lojas de acessórios infantis carecem de presença digital. O Dondoquinha entrega um canal de vendas online com catálogo visual, cadastro de clientes, e painel de gestão simples para o lojista.

## Funcionalidades principais

### Cliente (vitrine pública)
- [x] Homepage com carrossel de banners, destaques, outlet, kits e avaliações
- [x] Listagem de produtos com filtros (preço, cor, idade, categoria, subcategoria)
- [x] Cadastro de clientes (Firebase Auth + Firestore, validação CPF e CEP)
- [x] Perfil do cliente (visualizar e editar dados pessoais, excluir conta)
- [x] Página de avaliações com filtros (estrelas, produto, data, coleção, categoria)
- [x] Página de contatos (informações da empresa, horário, FAQ)
- [x] Login modal (UI pronta, autenticação Firebase a integrar)
- [ ] Carrinho de compras (ícone presente, funcionalidade não implementada)
- [ ] Página de detalhes do produto
- [ ] Checkout e pagamento
- [ ] Histórico de pedidos do cliente
- [ ] Busca por produto funcional (rota `/search` não implementada)

### Gestor (painel administrativo)
- [x] Dashboard com tabs: Visão Geral, Pedidos, Produtos, Clientes
- [x] Visão geral com métricas (dados mock)
- [x] Lista de pedidos (placeholder)
- [x] Lista de produtos (reusa o ProductListing)
- [x] Segmentação de clientes (placeholder)
- [ ] CRUD real de produtos no Firestore
- [ ] CRUD de categorias no Firestore
- [ ] Gestão real de pedidos
- [ ] Autenticação do gestor (rota protegida)

## Requisitos funcionais

- RF001: O cliente deve poder se cadastrar com nome, e-mail, CPF, telefone, senha e endereço (com auto-preenchimento por CEP)
- RF002: O sistema deve validar CPF e e-mail antes de persistir o cadastro
- RF003: O cliente deve poder fazer login com e-mail e senha via Firebase Auth
- RF004: O cliente deve poder editar e excluir sua conta
- RF005: Os produtos devem ser listados com filtros de preço, cor, idade e categoria
- RF006: O gestor deve ter acesso a um painel com visão geral, pedidos, produtos e clientes
- RF007: O sistema deve exibir avaliações dos clientes com filtros
- RF008: O carrinho deve permitir adicionar produtos e prosseguir para o checkout
- RF009: O cliente deve poder realizar pagamento online
- RF010: O sistema deve enviar confirmação de pedido por e-mail

## Requisitos não funcionais

- Performance boa em produção (Next.js App Router + Vercel)
- Código seguro (sem secrets expostos, Firebase config via env)
- UI responsiva (mobile-first, Tailwind CSS)
- Acessibilidade básica (WCAG 2.2)
- Paleta de cores: tons de rosa (pink-100 a pink-700) — identidade visual definida
- Deploy contínuo na Vercel

## Critérios de aceite

- O sistema deve funcionar em desktop e mobile.
- O cliente deve conseguir se cadastrar e fazer login.
- Os produtos devem ser listados e filtráveis.
- O carrinho deve funcionar e permitir finalizar uma compra.
- O painel gestor deve permitir gerenciar produtos, pedidos e clientes com dados reais do Firestore.
- O build deve passar sem erro.
- Os testes principais devem passar.
