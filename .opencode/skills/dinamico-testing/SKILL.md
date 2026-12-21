---
name: dinamico-testing
description: Estratégia e padrões de teste do DINAMICO com Vitest, Testing Library, jsdom e fake-indexeddb. Aplicar ao criar ou atualizar testes unitários, de integração e smoke tests de interface.
---

# DINAMICO — Testes

## Quando usar

Use ao adicionar regras de negócio, alterar componentes, repositórios, backup, dados demo ou roteirização. Também antes de encerrar qualquer tarefa.

## Regras práticas

1. Arquivos em `src/tests/*.test.js` ou `*.test.jsx`, usando `describe`/`it` do Vitest.
2. `src/tests/setup.js` já registra `@testing-library/jest-dom/vitest` e `fake-indexeddb/auto`; não recarregue desnecessariamente.
3. Em testes de banco, chame `await clearAllData()` em `beforeEach` e limpe `localStorage` em testes de UI.
4. Regras puras (janelas, Haversine, seleção da próxima entrega, agrupamento, validação, Google Maps) devem ser testadas sem DOM, com dados determinísticos e `now` injetado.
5. Repositórios e serviços de persistência são testados contra o IndexedDB simulado: transações, snapshots de desfazer, cascata, backup, demo e erros.
6. Smoke tests de interface usam `renderApp(path)` com `MemoryRouter`, `ToastProvider` e `SettingsProvider`; consulte elementos por papel/label acessível e aguarde com `findBy*`/`waitFor`.
7. Para geolocalização, simule `navigator.geolocation` e `navigator.permissions` com `vi.stubGlobal`/`vi.spyOn` e restaure após cada teste.
8. Cobrir explicitamente os cenários de negócio da versão atual: cliente fechado, devolução parcial/total com motivo e descrição, múltiplas notas no mesmo endereço, horários incompatíveis, localização indisponível/negada, seleção manual e carga concluída/sem pendências.
9. Não dependa de horário real do sistema em testes de seleção; injete `now` com data/hora fixas. Em testes de UI que usam `new Date`, prefira cenários que funcionem em qualquer horário ou congele o relógio.
10. Testes jsdom não validam layout real, safe areas, PWA/service worker ou IndexedDB de navegador; registre essas limitações e inclua checklist manual.

## Critérios de qualidade

- `npm.cmd test` e `npm.cmd run check` passam sem testes ignorados ou flaky.
- Toda nova regra de negócio tem teste de caminho feliz e pelo menos um caso de borda/erro.
- Nenhum teste depende de ordem de execução ou de dados deixados por outro teste.
- Asserções verificam comportamento visível (texto, papel, destino de navegação), não detalhes frágeis de implementação.
- Cobertura dos fluxos críticos do motorista: uma entrega por vez, confirmação com data/hora e avanço automático, desfazer, retry de cliente fechado, seleção inteligente e localização negada.
