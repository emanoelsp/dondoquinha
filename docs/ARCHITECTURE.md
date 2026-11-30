# Arquitetura

## Stack principal (em uso)

| Camada | Tecnologia | Versão |
|--------|-----------|--------|
| Framework | Next.js (App Router) | 15.0.2 |
| Linguagem | TypeScript | ^5 |
| Estilo | Tailwind CSS | ^3.4 |
| Animações | Framer Motion | ^11.18 |
| Auth | Firebase Auth | ^11.2 |
| Banco de dados | Firestore | ^11.2 |
| Formulários | React Hook Form | ^7.53 |
| Validação | Zod | ^3.23 |
| Máscaras | react-hook-mask | ^1.1 |
| Ícones | lucide-react | ^0.454 |
| Deploy | Vercel | — |

## Bibliotecas a adicionar (previstas no roadmap)

- **shadcn/ui** — componentes acessíveis (ainda não instalado; componentes são custom)
- **TanStack Query** — cache e estado assíncrono de dados do Firestore
- **Zustand** — estado global (carrinho, usuário logado)
- **Stripe** — pagamentos online
- **Resend** — e-mails transacionais (confirmação de pedido)

## Estrutura de pastas atual

```
/src
  /app
    /avaliacoes          → página de avaliações + componente recentes
    /categorias          → cadastro e pesquisa de categorias
    /clientes
      /cadastro          → fluxo multi-step de cadastro (pessoal, senha, endereço)
      /utilitarios       → máscaras, validações, CPF, CEP
      page.tsx           → perfil do cliente (editar/excluir)
    /components          → header, footer, login modal
    /contatos            → página de contatos e suporte
    /gestor              → painel administrativo (visão geral, pedidos, produtos, clientes)
    /produtos            → listagem, cadastro, destaques, outlet, kits
    layout.tsx           → root layout (header + footer)
    page.tsx             → homepage
    globals.css
  /firebase
    config.tsx           → inicialização Firebase (auth, db) via env vars
/public
  /imagens               → logo, banners, produtos, outlet, kits
/docs                    → documentação do projeto
```

## Firebase / Firestore

### Configuração
- `src/firebase/config.tsx` inicializa `auth` e `db` via variáveis de ambiente `NEXT_PUBLIC_FIREBASE_*`
- Nenhum secret privado no client — apenas as chaves públicas do Firebase

### Coleções Firestore (existentes)

| Coleção | Campos salvos |
|---------|--------------|
| `clientes` | uid, fullName, email, cpf, phoneNumber, address, city, state, zipCode, number, complement |

### Coleções Firestore (a criar)

| Coleção | Uso |
|---------|-----|
| `produtos` | catálogo real (nome, preço, categoria, imagens, estoque) |
| `pedidos` | pedidos dos clientes |
| `avaliacoes` | avaliações reais dos clientes |
| `categorias` | categorias e subcategorias editáveis pelo gestor |

## Rotas da aplicação

| Rota | Tipo | Status |
|------|------|--------|
| `/` | Homepage | Implementado |
| `/produtos` | Listagem com filtros | Implementado (dados mock) |
| `/produtos?acessorios=true` | Filtro acessórios | Implementado |
| `/produtos?promocao=true` | Filtro outlet | Implementado |
| `/produtos?kits=true` | Filtro kits | Implementado |
| `/clientes/cadastro` | Cadastro de cliente | Implementado |
| `/clientes` | Perfil do cliente | Implementado (sem auth guard) |
| `/avaliacoes` | Avaliações | Implementado (dados mock) |
| `/contatos` | Contatos | Implementado |
| `/gestor` | Painel admin | Implementado (dados mock) |
| `/search` | Busca | Não implementado |

## Regras técnicas

- Preferir Server Components quando possível.
- Usar Client Components (`"use client"`) apenas quando necessário (eventos, estado, hooks).
- Separar lógica de UI — validações e chamadas ao Firestore não devem estar inline nos componentes.
- Validar dados com Zod antes de persistir.
- Nunca acessar Firestore diretamente em componentes — criar services em `/src/services`.
- Centralizar configuração Firebase em `/src/firebase/config.tsx`.
- Variáveis de ambiente apenas via `NEXT_PUBLIC_*` para o client.
- Rotas do gestor devem ser protegidas por autenticação (auth guard a implementar).
