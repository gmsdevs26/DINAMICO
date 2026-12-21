---
name: dinamico-dashboard-design
description: Identidade visual e sistema de design do DINAMICO (azul-marinho, verde-esmeralda e branco) para painéis logísticos profissionais. Aplicar ao criar ou redesenhar telas, componentes e estados visuais.
---

# DINAMICO — Design de dashboard logístico

## Quando usar

Use ao criar telas, cartões, barras de progresso, estados vazios, navegação ou qualquer ajuste visual do DINAMICO, no tema claro ou escuro.

## Direção visual

- Produto comercial de tecnologia logística, com referência de clareza de Uber Driver/Waze e precisão de Linear/Stripe/Apple.
- Base azul-marinho `#0B1220`, acento verde-esmeralda `#00C896`, superfícies brancas no claro e azul-grafite no escuro.
- Sensação de "painel de bordo": dados operacionais com números tabulares, hierarquia forte e uma única ação dominante por tela.
- O elemento memorável é o bloco de progresso/carga em azul-marinho com a barra esmeralda; o restante deve ser contido.

## Regras práticas

1. Use os tokens semânticos existentes (`bg-canvas`, `bg-surface`, `bg-surface-muted`, `text-ink`, `text-ink-soft`, `border-line`, `bg-brand-navy`, `bg-brand-green`, `bg-brand-orange`, `bg-brand-red`). Não introduza cores soltas novas sem token.
2. Tipografia: Inter Variable; títulos com `tracking-tight` e peso 700/800; números de progresso com `tabular-nums`; não use caixa alta com tracking largo em rótulos.
3. Evite "sopa de cartões": agrupe informações relacionadas em um bloco; no máximo um cartão de destaque por tela e cartões secundários discretos.
4. Barra de progresso: trilho `bg-surface-muted`, preenchimento esmeralda, transição de largura suave, `role="progressbar"` com valores ARIA.
5. Status: verde para Feito, laranja para Cliente fechado/Pulada, vermelho para devolução total, azul/neutro para informação. Nunca dependa só da cor; inclua texto.
6. Áreas de toque generosas: ações principais com 48–56 px; botões secundários pelo menos 44–48 px.
7. Estados de carregamento, vazio, erro e sucesso devem ser explícitos, com ícone e próxima ação sugerida.
8. Tema claro e escuro obrigatórios: verifique contraste de texto e bordas nos dois modos.
9. Layout mobile-first, com safe areas, sem rolagem horizontal; desktop usa sidebar fixa e conteúdo centralizado.
10. Use Lucide React apenas com ícones confirmados na versão instalada; ícones decorativos recebem `aria-hidden="true"`.
11. Respeite `prefers-reduced-motion`; animações de confirmação devem ser curtas e não bloquear a próxima ação.

## Critérios de qualidade

- Hierarquia visual clara em 2 segundos: onde estou, qual carga, qual entrega, o que fazer agora.
- No máximo uma ação primária esmeralda por cartão; ações destrutivas ou de retorno usam tons próprios.
- Contraste mínimo AA para texto normal no claro e no escuro.
- Nenhuma informação repetida entre hero, cartão de entrega e rodapé.
- Componentes reutilizam `src/components/ui` em vez de recriar botões, cartões, badges ou modais.
- Resultado final se parece com produto comercial de logística, não com template genérico.
