# Testes — DINAMICO

## Como executar

```powershell
npm.cmd test          # Vitest em modo execução única
npm.cmd run test:watch
npm.cmd run check     # testes + build de produção
npx.cmd vitest run src/tests/app.test.jsx
```

Configuração em `vite.config.js`: ambiente `jsdom`, `globals: true`, setup em `src/tests/setup.js` (`@testing-library/jest-dom/vitest` e `fake-indexeddb/auto`), `restoreMocks: true`, plugin PWA desativado durante testes.

## Cobertura automatizada atual

**9 arquivos, 73 testes**.

| Arquivo | Testes | O que cobre |
| --- | --- | --- |
| `deliveryWindows.test.js` | 5 | Janelas padrão e personalizadas, validação de horários, sobreposição sem contar limites iguais, formatação e ordenação |
| `routeEngine.test.js` | 13 | Agrupamento por endereço (estruturado e texto livre) + janela, não agrupamento de endereços/horários incompatíveis, sugestões, próxima parada com fallback para cliente fechado, próxima entrega individual, estatísticas, carga vazia, ordenação e rótulos/tonalidade de status |
| `duplicates.test.js` | 4 | Normalização de número/série, zeros à esquerda, chave de nota, exclusão da própria entrega na edição |
| `googleMaps.test.js` | 7 | Prioridade de coordenadas, endereço completo, endereço em texto livre sem campos estruturados, coordenadas inválidas, URL codificada, erro sem endereço, abertura com `noopener,noreferrer` |
| `validation.test.js` | 11 | Validação de carga (obrigatórios, formatos, número repetido), entrega (campos estruturados, endereço em texto livre sem NF, coordenadas, CEP, descarga, janela personalizada) e cliente |
| `repositories.test.js` | 8 | CRUD de clientes e ordenação; carga ativa/finalização; entregas, sequência e cascata; ações de status, ocorrência, devolução parcial com motivo/descrição, desfazer sequencial preservando `occurrenceReason` e rejeições |
| `backup.test.js` | 3 | Formato exportado com eventos, rejeição de backups inválidos/versão/tabela ausente e importação substituindo dados |
| `demoData.test.js` | 4 | 12 clientes/30 notas, 6 entregues e 1 fechado, bloqueio de duplicidade, bloqueio com carga ativa real, remoção preservando cliente real |
| `app.test.jsx` | 18 | Smoke tests de interface: painel vazio + carregar demo, concluir/desfazer e status Feito, cadastro de entrega simplificado e sequencial (nome + endereço livre), preenchimento automático por cliente, sugestão por endereço e por histórico salvo, preenchimento reverso, sugestão do rascunho atual, isolamento de demonstração, alternância do retorno à distribuidora, bloqueio de nova carga, uma nota por vez na rota com abertura do Google Maps, nova tentativa de cliente fechado, devolução parcial com motivo/descrição e desfazer, renderização de 5 rotas |

### Última verificação

- `npm.cmd run check` — **9 arquivos / 73 testes passaram** e build de produção concluído.
- Build: `dist/assets/index-*.js` ≈ 377,68 kB (120,93 kB gzip), CSS ≈ 42,34 kB (8,43 kB gzip), sem aviso de chunk > 500 kB.
- PWA: manifest, `sw.js` e 47 entradas de precache (≈ 786,60 KiB).
- Build com `VITE_BASE_PATH=/DINAMICO/` verificado: assets, manifest (`start_url`/`scope`/ícones), service worker e registro em `/DINAMICO/`; o workflow copia `index.html` para `404.html`.
- Preview de produção: `/`, `/manifest.webmanifest`, `/sw.js` e os quatro ícones PNG responderam HTTP 200 (porta 4176).

## Checklist manual recomendado

Execute com `npm.cmd run dev` e, para PWA/offline, `npm.cmd run build` + `npm.cmd run preview`.

### Painel e carga

- [ ] Abrir `/` sem dados e conferir estado vazio.
- [ ] Carregar demonstração: ver 30 notas, 6 concluídas, modo demonstração e próxima entrega.
- [ ] Recarregar a página e confirmar persistência no IndexedDB.
- [ ] Tentar abrir `/cargas/nova` com carga ativa: deve bloquear e oferecer continuar/finalizar.

### Nova carga e entregas

- [ ] Criar carga com campos obrigatórios vazios e conferir mensagens de erro.
- [ ] Abrir **Adicionar entrega** e confirmar que aparecem apenas nome do cliente e endereço em texto livre.
- [ ] Usar **Adicionar e próximo** duas vezes: confirmar que o modal permanece aberto, os campos limpam e o foco volta ao nome; fechar em **Concluir cadastro**.
- [ ] Digitar o nome de um cliente cadastrado e confirmar o preenchimento automático do endereço, editável em seguida.
- [ ] Digitar parte do nome ou do endereço, conferir as sugestões (inclusive do rascunho atual), selecionar uma e confirmar o preenchimento dos dois campos.
- [ ] Digitar um endereço salvo exato com o nome vazio e confirmar o preenchimento reverso do nome; repetir com edição manual preservada.
- [ ] Com dados reais e demo coexistindo, confirmar que sugestões de demonstração não aparecem ao montar carga real.
- [ ] Ativar/desativar **Retorno à distribuidora** clicando no texto e no interruptor; conferir "Ativado/Desativado" e o badge na rota.
- [ ] Adicionar duas entregas no mesmo endereço em texto livre e conferir a sugestão de agrupamento.
- [ ] Editar, excluir e reordenar entregas do rascunho antes de criar a carga.
- [ ] Criar carga e confirmar redirecionamento para `/rota`.

### Minha rota

- [ ] Conferir paradas, notas agrupadas, contadores, próxima parada e **Entrega atual** com uma única nota.
- [ ] Abrir o Google Maps pela entrega atual com coordenadas e sem coordenadas.
- [ ] Concluir a entrega atual; conferir badge verde **Feito**, progresso, toast e avanço automático para a próxima pendente.
- [ ] Com uma nota restante marcada como **Cliente fechado** (laranja), confirmar que ela vira a próxima tentativa quando não há pendentes; concluir e verificar que sai das próximas mas permanece no histórico.
- [ ] Abrir devolução parcial/total, escolher um motivo, tentar salvar sem descrição e confirmar o bloqueio; salvar e conferir ocorrência + motivo + descrição.
- [ ] Desfazer devolução, conclusão e ocorrência; confirmar restauração de status, ocorrência e motivo.
- [ ] Usar "Pular" e "Ocorrência" pelos cartões de parada; conferir ações em lote e textos.
- [ ] Testar "Ordenar por horário", mover parada para cima/baixo.
- [ ] Finalizar carga e conferir redirecionamento para o histórico em modo somente leitura.

### Clientes, histórico e configurações

- [ ] Criar/editar/excluir cliente; filtrar por nome, código, cidade e bairro.
- [ ] Com carga ativa, adicionar entrega diretamente a partir de um cliente.
- [ ] Conferir histórico com resumo, horários e detalhe somente leitura.
- [ ] Alternar tema claro/escuro e recarregar.
- [ ] Salvar configurações e verificar sugestão dos padrões em nova carga/entrega.
- [ ] Exportar backup JSON, limpar dados pelo navegador e reimportar o arquivo.
- [ ] Importar JSON inválido e conferir rejeição.
- [ ] Remover demonstração preservando cliente real.

### PWA e responsividade

- [ ] Testar em largura mobile (≈ 360–430 px) e desktop (≥ 1024 px).
- [ ] Navegar por teclado e conferir foco visível, Escape em modais e labels.
- [ ] Publicar `dist/` em HTTPS (ou testar via túnel HTTPS) e abrir no celular; instalar pelo menu do Chrome no Android ou por Compartilhar > Adicionar à Tela de Início no Safari do iPhone.
- [ ] Com o PWA instalado, recarregar offline após a primeira visita e conferir ícone, splash, manifest e tema.
- [ ] Testar o modal de entrega (inclusive **Adicionar e próximo**) e o switch de retorno à distribuidora em tela de celular real, incluindo toque nas sugestões e abertura do teclado.
- [ ] Após publicar no GitHub Pages, validar a URL do projeto, recarregar uma rota direta (`/rota`, `/historico`), instalar o PWA e testar offline.

## Limitações dos testes

- jsdom não valida layout visual, gestos, safe areas, fontes reais ou instalação do PWA.
- O service worker não é exercitado pelos testes automatizados.
- Não há testes E2E (Playwright/Cypress) nem Lighthouse CI configurados.
- `fake-indexeddb` simula IndexedDB, mas não substitui um teste em navegador real para comportamentos específicos de armazenamento/cota.
