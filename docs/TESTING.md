# Testes — DINAMICO

## Como executar

```powershell
npm.cmd test          # Vitest em execução única
npm.cmd run test:watch
npm.cmd run check     # testes + build de produção
npx.cmd vitest run src/tests/app.test.jsx
```

Configuração em `vite.config.js`: ambiente `jsdom`, `globals: true`, setup em `src/tests/setup.js` (`@testing-library/jest-dom/vitest` e `fake-indexeddb/auto`), `restoreMocks: true`, plugin PWA desativado durante testes.

## Cobertura automatizada atual

**10 arquivos, 92 testes**.

| Arquivo | Testes | O que cobre |
| --- | --- | --- |
| `deliveryWindows.test.js` | 5 | Janelas padrão e personalizadas, validação de horários, sobreposição sem contar limites iguais, formatação e ordenação |
| `routeEngine.test.js` | 13 | Agrupamento por endereço (estruturado e texto livre) + janela, não agrupamento de endereços/horários incompatíveis, sugestões, próxima parada com fallback para cliente fechado, próxima entrega individual, estatísticas, carga vazia, ordenação e rótulos/tonalidade de status |
| `nextDeliverySelector.test.js` | 13 | Haversine e formatação, provedor plugável e validação, prioridade para pendentes e distância, fallback de coordenadas do cliente, exclusão de entregas resolvidas/puladas, retentativa de `closed`, prioridade antes da distância, disponibilidade de janela com próximos horários, prazo com tempo de descarga, ausência de localização/coordenadas, seleção manual, entrega vazia |
| `duplicates.test.js` | 4 | Normalização de número/série, zeros à esquerda, chave de nota, exclusão da própria entrega na edição |
| `googleMaps.test.js` | 7 | Prioridade de coordenadas, endereço completo, endereço em texto livre sem campos estruturados, coordenadas inválidas, URL codificada, erro sem endereço, abertura com `noopener,noreferrer` |
| `validation.test.js` | 11 | Validação de carga (obrigatórios, formatos, número repetido), entrega (campos estruturados, endereço em texto livre sem NF, coordenadas, CEP, descarga, janela personalizada) e cliente |
| `repositories.test.js` | 8 | CRUD de clientes e ordenação; carga ativa/finalização; rejeição de finalização com pendências e liberação após processar; entregas, sequência e cascata; ações de status, ocorrência, devolução parcial com motivo/descrição, desfazer sequencial preservando `occurrenceReason` |
| `backup.test.js` | 3 | Formato exportado com eventos, rejeição de backups inválidos/versão/tabela ausente e importação substituindo dados |
| `demoData.test.js` | 4 | 12 clientes/30 notas, 6 entregues e 1 fechado, bloqueio de duplicidade, bloqueio com carga ativa real, remoção preservando cliente real |
| `app.test.jsx` | 24 | Smoke tests de interface: painel vazio + carregar demo, concluir/desfazer e status Feito, uma nota por vez e avanço, nova tentativa de cliente fechado, devolução parcial com motivo/descrição e desfazer, cadastro simplificado e sequencial, preenchimento automático por cliente, sugestões por endereço/histórico/rascunho e isolamento de demonstração, Toggle de retorno, bloqueio de nova carga com carga ativa, navegação inferior com 5 destinos, escolha manual sem localização e avanço no Início, bloqueio de finalização com pendências e liberação após processar, ações em lote sem sobrescrever notas entregues, limpeza de toasts ao abrir confirmação, renderização das rotas incluindo `/cargas` e `/perfil` |

### Última verificação

- `npm.cmd run check` — **10 arquivos / 92 testes passaram** e build de produção concluído.
- Build: `dist/assets/index-*.js` ≈ 379,64 kB (121,53 kB gzip), CSS ≈ 52,63 kB (9,84 kB gzip), sem aviso de chunk > 500 kB.
- PWA: manifest, `sw.js` e 54 entradas de precache (≈ 837,49 KiB).

## Checklist manual recomendado

Execute com `npm.cmd run dev` e, para PWA/offline, `npm.cmd run build` + `npm.cmd run preview`.

### Navegação e Início

- [ ] Abrir `/` sem dados e conferir estado vazio e chamada para **Nova carga**.
- [ ] Carregar demonstração: ver 30 notas, 6 concluídas, modo demonstração e próxima entrega.
- [ ] Recarregar a página e confirmar persistência no IndexedDB.
- [ ] Em largura mobile, conferir exatamente 5 itens na navegação inferior: Início, Minha rota, Cargas, Histórico e Perfil.
- [ ] Conferir safe area inferior em aparelho com barra de gestos e que o conteúdo não fica escondido pela navegação.
- [ ] Em desktop, conferir a sidebar com todos os acessos e o item ativo destacado.
- [ ] Tentar abrir `/cargas/nova` com carga ativa: deve bloquear e oferecer continuar/abrir rota/finalizar.
- [ ] Com carga ativa e pendências, abrir Nova carga e confirmar **Finalizar carga ativa** desabilitado e aviso de bloqueio.

### Próxima entrega e localização

- [ ] Sem permissão de localização, confirmar que o Início mostra a entrega atual, informa que a proximidade não pôde ser calculada e não exibe distância inventada.
- [ ] Autorizar a localização e confirmar a exibição da distância estimada (linha reta) para entregas com coordenadas ou cliente com coordenadas.
- [ ] Negar a permissão e confirmar que o app continua funcional.
- [ ] Usar **Escolher entrega** e selecionar outra pendente: confirmar badge de seleção manual, apenas uma entrega em foco e avanço após concluir/desfazer.
- [ ] Com janelas futuras e nenhuma aberta agora, conferir a lista ordenada de próximos horários.
- [ ] Com uma entrega `closed` e nenhuma pendente, confirmar que ela aparece para nova tentativa.
- [ ] Com localização e duas entregas disponíveis, alterar prioridades nos dados de teste (`priority`) e confirmar que a maior prioridade vence antes da distância.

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
- [ ] Com qualquer pendência, confirmar **Finalizar carga** desabilitado e aviso visível; após processar todas, confirmar liberação, diálogo de confirmação e redirecionamento ao histórico somente leitura.
- [ ] Confirmar que o histórico mostra o resumo, horários de início/encerramento, progresso e detalhes somente leitura.

### Cargas, Perfil, Clientes e Configurações

- [ ] Em `/cargas`, conferir carga ativa, lista de finalizadas, estados vazios e atalhos para rota/histórico/nova carga.
- [ ] Em `/perfil`, conferir dados do motorista/veículo herdados, atalhos, troca de tema e aviso de dados locais.
- [ ] Criar/editar/excluir cliente; filtrar por nome, código, cidade e bairro.
- [ ] Com carga ativa, adicionar entrega diretamente a partir de um cliente.
- [ ] Alternar tema claro/escuro e recarregar.
- [ ] Salvar configurações e verificar sugestão dos padrões em nova carga/entrega.
- [ ] Exportar backup JSON, limpar dados pelo navegador e reimportar o arquivo.
- [ ] Importar JSON inválido e conferir rejeição.
- [ ] Remover demonstração preservando cliente real.

### PWA, acessibilidade e responsividade

- [ ] Testar em largura mobile (≈ 360–430 px) e desktop (≥ 1024 px), incluindo zoom de texto e orientação.
- [ ] Navegar por teclado e conferir foco visível, skip link, Escape em modais e labels.
- [ ] Conferir contraste de textos, badges e botões nos temas claro e escuro.
- [ ] Com `prefers-reduced-motion` ativo, confirmar ausência de animações relevantes.
- [ ] Publicar `dist/` em HTTPS (ou testar via túnel HTTPS) e abrir no celular; instalar pelo menu do Chrome no Android ou por Compartilhar > Adicionar à Tela de Início no Safari do iPhone.
- [ ] Com o PWA instalado, recarregar offline após a primeira visita e conferir ícone, splash, manifest e tema.
- [ ] Testar o modal de entrega, o seletor manual, o diálogo de ocorrência e o switch de retorno em tela de celular real.
- [ ] Após publicar no GitHub Pages, validar a URL do projeto, recarregar rotas diretas (`/rota`, `/cargas`, `/perfil`) e testar offline.

## Limitações dos testes

- jsdom não valida layout visual, gestos, safe areas, fontes reais, geolocalização real ou instalação do PWA.
- A API de Geolocalização e o service worker não são exercitados de ponta a ponta pelos testes automatizados.
- Não há testes E2E (Playwright/Cypress) nem Lighthouse CI configurados.
- `fake-indexeddb` simula IndexedDB, mas não substitui um teste em navegador real para comportamentos específicos de armazenamento/cota.
