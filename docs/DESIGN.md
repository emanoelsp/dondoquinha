# Design System

## Identidade visual

O Dondoquinha usa uma paleta rosa como cor primária, transmitindo delicadeza e feminilidade alinhada ao público-alvo (moda infantil feminina).

## Paleta de cores

| Token | Uso |
|-------|-----|
| `pink-100` | Fundos de seções, inputs hover |
| `pink-200` | Background geral da página |
| `pink-300` | Bordas, range inputs |
| `pink-500` | Cor primária: botões, títulos, header de cards |
| `pink-600` | Hover de botões primários, footer |
| `pink-700` | Texto em fundo rosa |
| `pink-800` | Texto principal em fundos claros |
| `white` | Fundo de cards e modais |
| `gray-100` a `gray-600` | Textos secundários, bordas neutras |
| `green-*` | Feedback de sucesso (CPF válido, CEP válido) |
| `red-*` | Feedback de erro (CPF inválido, senha divergente) |

## UI stack

- Tailwind CSS (utilitário)
- lucide-react (ícones)
- Framer Motion (animações de header, modal, transições)
- shadcn/ui — **a ser instalado** (componentes acessíveis prontos)

> Atualmente os componentes são custom (inputs, buttons, selects sem shadcn). A migração deve priorizar formulários e diálogos.

## Regras de UI

- Usar shadcn/ui como base ao criar novos componentes. Não criar componentes do zero se existir equivalente.
- Componentes devem ser acessíveis (ARIA, foco visível).
- Layout mobile-first.
- Bordas arredondadas (`rounded-md`, `rounded-lg`), sombras leves (`shadow-md`).
- Usar cards, tabs, dialogs e forms de forma consistente.

## Padrões de layout

- Header: fixo, `z-50`, gradient `from-pink-100 to-pink-200`, revela barra de promoções quando não scrollado
- Main content: `mt-36` para compensar o header fixo
- Sections: `container mx-auto`, `px-4` ou `px-16`, `space-y-16`
- Cards de produto: `bg-white border rounded-lg shadow-md hover:shadow-lg`
- Filtros: `bg-gradient-to-r from-pink-100 to-pink-200 p-6 rounded-lg shadow-md`

## Estados obrigatórios

Todo componente que faz requisição deve ter:

| Estado | Implementação |
|--------|---------------|
| `loading` | Skeleton UI — nunca spinner genérico |
| `empty` | Mensagem clara com ação sugerida |
| `error` | Mensagem específica e acionável |
| `success` | Feedback positivo visível (ex: toast ou banner animado) |

> Referência atual: `produtos/page.tsx` tem skeleton de loading via `Suspense`. Padrão a replicar nos demais.

## Tipografia

- Font: Inter (Google Fonts)
- Títulos de seção: `text-3xl font-bold text-pink-500`
- Subtítulos: `text-2xl font-bold text-pink-800`
- Corpo: `text-base text-gray-600`
- Labels: `text-sm font-medium text-gray-700`

## Animações (Framer Motion)

- Header: fade + height collapse ao scrollar
- Mobile menu: slide + fade
- Modal de login: presente na DOM, controlado por `isLoginOpen`
- Toast de sucesso no cadastro: slide-in do topo

## Mobile UX (obrigatório para qualquer tela mobile)

### Thumb Zone

- CTAs e ações primárias ficam nos **dois terços inferiores** da tela.
- Cantos superiores: navegação secundária, cabeçalhos ou ações destrutivas/raras.

### Touch Targets

- Mínimo de **44×44pt (iOS)** / **48×48dp (Android)** para qualquer elemento clicável.
- Espaçamento mínimo entre botões adjacentes para evitar toques acidentais.

### Interações

- Usar **toast com "Desfazer"** para ações não destrutivas — não interromper o fluxo com dialogs de confirmação.
- Nunca empilhar modais. Apenas um contexto modal por vez.

### Formulários

- `type="tel"` para telefone, `type="email"` para e-mail, `inputMode="numeric"` para valores monetários/numéricos.
- Validação no evento `blur` ou no submit — nunca a cada tecla.
- Mensagens de erro específicas: diga exatamente o que o usuário deve corrigir.

## Acessibilidade (WCAG 2.2 mínimos)

- Contraste mínimo de **4.5:1** para textos normais.
- Fonte mínima de **14px** em mobile.
- `aria-label` ou `alt` em todos os ícones e imagens interativas.
- Suporte a redimensionamento de fonte do sistema operacional.
