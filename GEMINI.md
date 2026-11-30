# Regras do Workspace (Antigravity / Gemini)

Siga integralmente as regras de arquitetura, stack e fluxo de trabalho definidas em @[CLAUDE.md](CLAUDE.md) e @[docs/AGENTS.md](docs/AGENTS.md).

## Política de Transição Automática de Cota (Modelos Internos Antigravity ↔ Gemini API Externa)

1. **Prioridade 1 — Modelos Internos do Antigravity (Padrão):**
   - Sempre priorize os modelos internos nativos do Antigravity quando houver cota disponível.
   - Assim que a janela de cota interna renovar (verificado via `npm run gemini:status` ou quando os modelos internos responderem normalmente), opere **100% nos modelos nativos do Antigravity** e execute `npm run gemini:restore` se estiver em modo de fallback.

2. **Prioridade 2 — Alternância entre Variantes Internas (Subagentes e Swarm):**
   - Se o modelo principal atingir limite de cota ou capacidade durante tarefas paralelas (`invoke_subagent` ou `swarm`), alterne automaticamente para variantes internas com saldo disponível (`model: "flash"` ou `"flash_lite"`, ou `swarm(action="model")`).

3. **Prioridade 3 — Fallback Automático via Terminal / Script (`GEMINI_API_KEY` em `.env.local`):**
   - Quando os modelos internos pesados do Antigravity estiverem sem cota (ou quando operando em um modelo leve como `Flash-Lite` para economizar cota interna), delegue a geração/refatoração pesada de código para o script local configurado com a chave paga do `.env.local`:
     - Gerar resposta/código no terminal: `npm run gemini -- --file <arquivo> "<instrução>"`
     - Gerar e gravar direto no arquivo: `npm run gemini -- --file <arquivo> --write <arquivo> "<instrução>"`
     - Modo rápido (`gemini-2.5-flash`): `npm run gemini:fast -- "<instrução>"`
   - O script agenda automaticamente o retorno aos modelos internos do Antigravity após `ANTIGRAVITY_QUOTA_RETRY_MINUTES` (padrão: 30 minutos).

