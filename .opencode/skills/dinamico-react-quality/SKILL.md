---
name: dinamico-react-quality
description: Padrões de qualidade React/JSX para o DINAMICO: componentes funcionais, separação de camadas, hooks, estado, acessibilidade, estilo sem ponto e vírgula e sem novas dependências injustificadas. Aplicar ao escrever ou revisar código da interface.
---

# DINAMICO — Qualidade em React

## Quando usar

Use ao criar ou editar páginas, componentes, hooks e estilos do DINAMICO, ou ao revisar código antes de concluir uma tarefa.

## Regras práticas

1. React 19 + JavaScript/JSX puro, sem TypeScript. Estilo do projeto: sem ponto e vírgula, aspas simples, indentação de 2 espaços.
2. Componentes funcionais e pequenos; extraia subcomponentes quando um arquivo passa de ~250 linhas ou mistura responsabilidades.
3. Respeite as camadas:
   - UI (`src/pages`, `src/components`) não importa `src/database/db.js` diretamente.
   - Leitura/escrita no IndexedDB ficam em `src/repositories`.
   - Regras puras (roteirização, seleção, janelas, Haversine, backup) ficam em `src/services` ou `src/utils`.
   - Estado compartilhado e integrações de UI ficam em `src/hooks`.
4. Reutilize `src/components/ui` (`Button`, `Card`, `Badge`, `Modal`, `Field`, `EmptyState`, `ProgressBar`, `PageLoader`). Não duplique variantes.
5. Listas derivadas e seleção de próxima entrega devem usar `useMemo` e funções puras testáveis; efeitos colaterais ficam em `useEffect` com limpeza (timers, listeners, promessas canceladas).
6. Toda ação assíncrona deve ter estado de carregamento, tratamento de erro com `try/catch/finally` e feedback via `useToast`; nunca deixe promessa rejeitada sem tratamento.
7. Acessibilidade: todo botão de ícone tem `aria-label`, seções têm título/`aria-labelledby`, modais usam `role="dialog"`, `aria-modal`, Escape e foco inicial; `aria-live` para feedback.
8. Use tokens de tema Tailwind em vez de cores hexadecimais soltas, exceto nos tokens definidos em `styles/index.css`.
9. Não adicione dependências sem justificar necessidade, tamanho e impacto offline/PWA.
10. Não adicione comentários ao código, salvo decisão não óbvia; nomes de código em inglês e textos de interface em pt-BR.
11. Preserve rotas e funcionalidades existentes ao reorganizar telas; adicione rotas novas em vez de renomear as já publicadas.
12. `React.lazy` e `Suspense` continuam para as páginas; não aumente o bundle inicial sem necessidade.

## Critérios de qualidade

- `npm.cmd run check` passa (testes + build) sem warnings novos relevantes.
- Nenhum acesso direto ao Dexie fora de `src/database` e `src/repositories`.
- Nenhum efeito sem cleanup, nenhuma chave de lista ausente, nenhum estado derivado desnecessário.
- Componentes de UI testáveis por papel/label acessível (`getByRole`, `getByLabelText`).
- Funcionalidade preservada: uma carga ativa, uma entrega por vez na Início, desfazer por eventos, Google Maps gratuito, backup v1 intacto.
- Sem segredos, chaves, telemetria ou requisições externas não solicitadas.
