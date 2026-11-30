# Estratégia de Testes

## Status atual

Nenhum teste automatizado implementado ainda. Setup completo a ser feito.

## Stack de testes

| Camada | Ferramenta | Uso |
|--------|-----------|-----|
| Unitário | Jest | Funções, hooks, schemas Zod, validações (CPF, CEP, e-mail) |
| Componente | React Testing Library | Formulários, estados de UI, interações |
| E2E | Playwright | Fluxos críticos completos (cadastro, login, listagem) |

## Prioridades de cobertura

### Alta prioridade (implementar primeiro)

1. **Validação de CPF** — `src/app/clientes/utilitarios/validacpf.tsx`
2. **Validação de CEP** — `src/app/clientes/utilitarios/verificacep.tsx`
3. **Schema Zod do cadastro** — `src/app/clientes/utilitarios/validacampos.tsx`
4. **Formulário de cadastro** — estados: loading, erro de CPF inválido, sucesso
5. **E2E: fluxo de cadastro** — preencher form → submeter → redirecionar

### Média prioridade

6. **Filtros de produtos** — lógica de filtragem em `listaprodutos.tsx`
7. **Login modal** — abrir, fechar, submeter com campos inválidos
8. **Perfil do cliente** — editar dados, confirmar exclusão de conta

### Baixa prioridade

9. **Avaliações** — filtros por estrelas, produto, data
10. **Header** — comportamento de scroll, abertura de menu mobile

## Testes unitários com Jest

Usar para:
- Funções utilitárias (máscaras, validações)
- Schemas Zod (testar casos válidos e inválidos)
- Services Firestore (com mock do Firebase)
- Regras de negócio isoladas

```bash
npm run test          # roda uma vez
npm run test:watch    # modo watch
npm run test:coverage # com cobertura
```

## Testes de componente com React Testing Library

Usar para:
- Formulários (validação, submissão, erros)
- Estados de loading, empty, error e success
- Interações do usuário (click, input, submit)

Regras:
- Preferir `getByRole`, `getByLabelText`, `getByText` — nunca seletores CSS frágeis.
- Testar comportamento do usuário, não detalhes de implementação.

## Testes E2E com Playwright

Fluxos críticos a cobrir:

| Fluxo | Status |
|-------|--------|
| Cadastro de cliente completo | A implementar |
| Login e logout | A implementar |
| Listar e filtrar produtos | A implementar |
| Adicionar ao carrinho | A implementar (após implementar carrinho) |
| Checkout | A implementar (após implementar checkout) |
| Acesso ao painel gestor | A implementar |

```bash
npm run test:e2e        # roda E2E
npm run test:e2e:ui     # interface visual do Playwright
npm run test:e2e:debug  # modo debug
```

## Setup inicial

```bash
# Jest + React Testing Library
npm install -D jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event ts-jest

# Playwright
npm init playwright@latest
```

## Scripts esperados (a adicionar no package.json)

```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "test:e2e:debug": "playwright test --debug",
    "test:ci": "jest --ci && playwright test"
  }
}
```

## Regras obrigatórias

- Toda feature nova deve ter ao menos 1 teste unitário e 1 teste de componente.
- Todo bug corrigido deve ter teste cobrindo o caso exato.
- Não criar testes frágeis que dependem de seletores instáveis.
- Priorizar comportamento do usuário, nunca detalhes internos de implementação.
- Rodar testes antes de finalizar qualquer tarefa.
