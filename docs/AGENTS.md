# Regras do Agente

As regras completas do agente estão centralizadas em `CLAUDE.md` (raiz do projeto).

## Resumo rápido

- Leia toda a `/docs` antes de agir.
- Explique o plano antes de codar.
- Implemente uma etapa por vez.
- Atualize `TASKS.md` ao concluir cada tarefa.
- Rode `lint` → `test` → `build` antes de finalizar.
- Use TypeScript estrito, Tailwind CSS, Firebase Auth e Firestore.
- Deploy padrão: Vercel.

## Contexto do projeto

- **Produto**: E-commerce de acessórios infantis femininos (Dondoquinha)
- **Cor primária**: Rosa (`pink-500`) — não alterar identidade visual sem aprovação
- **Público**: Mães de meninas (0–12 anos)
- **MVP atual**: Homepage, listagem de produtos, cadastro de clientes, perfil, avaliações, contatos, painel gestor (mock)

## Decisões técnicas tomadas

- Firebase Auth para autenticação (não migrar para outro provider)
- Firestore como banco de dados (coleção `clientes` em uso)
- React Hook Form + Zod para todos os formulários
- Framer Motion para animações do header e modais
- `react-hook-mask` para máscaras de CPF, telefone, CEP
- API ViaCEP para auto-preenchimento de endereço via CEP

## O que ainda não foi implementado

- shadcn/ui (a instalar)
- TanStack Query (a instalar)
- Zustand (a instalar)
- Carrinho de compras
- Checkout e pagamentos
- Dados reais de produtos no Firestore (atualmente mock)
- Auth guard nas rotas protegidas

## Skills disponíveis (Claude Code)

Localizadas em `.claude/commands/`:

| Skill | Descrição |
|-------|-----------|
| `task` | Gerencia tarefas em docs/TASKS.md |
| `workflow` | Força fluxo padrão: ler docs → plano → TASKS → implementar → testar |
| `vercel:deploy` | Deploy no Vercel |
| `vercel:env` | Gerenciar variáveis de ambiente |
| `code-review` | Revisar diff atual |
| `frontend-design:frontend-design` | Criar interfaces com alto padrão de design |

## Subagentes disponíveis (Claude Code)

Localizados em `.claude/agents/` — invocados automaticamente pelo Claude Code quando a tarefa se encaixa:

| Subagente | Descrição |
|-----------|-----------|
| `ui-designer` | Cria e revisa layouts React/Tailwind com foco em Mobile UX, thumb zone, acessibilidade WCAG 2.2 e design system |
