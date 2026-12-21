# Decisões de arquitetura (ADRs resumidos)

Registro das principais escolhas do MVP DINAMICO 0.1.0, com contexto, decisão e consequências.

## ADR-001 — Persistência local-first com IndexedDB e Dexie

- **Contexto**: MVP para uso em campo, possivelmente sem sinal, sem orçamento de infraestrutura e com necessidade de instalação em celular/desktop.
- **Decisão**: armazenar tudo no IndexedDB do navegador com Dexie 4. A UI reage via `useLiveQuery`.
- **Consequências**: offline nativo, zero custo de servidor, dados por dispositivo; sem sincronização nem multiusuário. A camada de repositórios visa facilitar futura substituição por API.

## ADR-002 — Uma única carga ativa

- **Contexto**: evitar misturar notas, progresso e histórico de operações distintas.
- **Decisão**: `loads.status` é `active` ou `completed`; `NewLoadPage` bloqueia nova carga enquanto houver ativa e oferece finalizar a atual.
- **Consequências**: UX simples e previsível no MVP; operações com múltiplos veículos simultâneos exigirão revisão no futuro.

## ADR-003 — Desfazer baseado em eventos com snapshot

- **Contexto**: motorista precisa corrigir rapidamente um toque errado em situação/ocorrência.
- **Decisão**: cada ação de status ou ocorrência grava um evento com `previousStates` das entregas afetadas na mesma transação da atualização. Desfazer restaura o snapshot do evento mais recente e o exclui.
- **Consequências**: desfazer sequencial e seguro; apenas ações de status/ocorrência são cobertas. Edições cadastrais, reordenações e exclusões não são reversíveis por esse mecanismo.

## ADR-004 — Agrupamento de paradas por endereço + janela

- **Contexto**: várias notas podem ir para o mesmo local, mas com horários de recebimento incompatíveis.
- **Decisão**: agrupar somente quando o endereço normalizado é idêntico e as janelas se sobrepõem (`aStart < bEnd && bStart < aEnd`). A janela do grupo vira a união dos limites. `findGroupingSuggestions` exibe sugestões na montagem da carga.
- **Consequências**: regra determinística e testável; endereços diferentes nunca agrupam. Agrupamentos que deveriam ser separados por outro critério (ex.: docas distintas) não são distinguidos.

## ADR-005 — Google Maps por URL oficial sem chave

- **Contexto**: navegação gratuita e simples, sem custo de API.
- **Decisão**: montar `https://www.google.com/maps/dir/?api=1&destination=...&travelmode=driving&dir_action=navigate`, com coordenadas válidas tendo prioridade e endereço completo como fallback; erro explícito se não houver nenhum dos dois.
- **Consequências**: funciona offline para abrir o app externo quando instalado, sem custo; não há controle sobre restrições de caminhões, trânsito ou rotas múltiplas.

## ADR-006 — Ordenação por horário básica

- **Contexto**: oferecer alguma organização automática sem serviço de rotas.
- **Decisão**: ordenar por `windowStart` (desempate por `sequence`), com reordenação manual disponível e aviso na interface de que não há otimização geográfica.
- **Consequências**: previsível e offline; não minimiza distância nem considera trânsito/tempo de descarga.

## ADR-007 — Backup JSON versionado e destrutivo na importação

- **Contexto**: dados locais podem ser perdidos ao limpar o navegador e precisam de portabilidade.
- **Decisão**: exportar `{ app: "DINAMICO", version: 1, exportedAt, data }` com todas as tabelas. Importação valida estrutura e substitui tudo em transação, com confirmação na UI.
- **Consequências**: portabilidade simples e previsível; não há merge, criptografia ou backup automático.

## ADR-008 — Dados de demonstração isolados por flag

- **Contexto**: permitir avaliação do produto sem risco de contaminar dados reais.
- **Decisão**: seed com IDs e números fixos (`demo-load`, `DEMO-C001..C012`, `DEMO-0001..DEMO-0030`), flag `isDemo`, bloqueio quando há carga ativa e remoção seletiva preservando dados reais.
- **Consequências**: fácil de demonstrar e limpar; cargas demo aparecem no histórico marcadas como "Demonstração".

## ADR-009 — PWA com Workbox e páginas lazy

- **Contexto**: instalação, uso offline e bom tempo de carregamento em redes móveis.
- **Decisão**: `vite-plugin-pwa` com `generateSW`, precache dos assets, `autoUpdate` e `cleanupOutdatedCaches`; páginas carregadas com `React.lazy`; plugin desabilitado em testes.
- **Consequências**: bundle inicial menor e app instalável; atualizações do service worker exigem recarregamento e não há testes automatizados de instalação real.

## ADR-010 — Interface mobile-first e tema por classe

- **Contexto**: uso principal em celular, com necessidade de contraste e conforto visual.
- **Decisão**: Tailwind CSS 4 com tokens semânticos (`canvas`, `surface`, `ink`, `line`) e variáveis para tema claro/escuro via classe `.dark`, persistidas em `localStorage` e sincronizadas com `settings.theme`.
- **Consequências**: consistência visual e troca de tema imediata; novos componentes devem usar os tokens em vez de cores fixas.

## ADR-011 — Entrega simplificada com endereço em texto livre

- **Contexto**: o motorista precisa cadastrar entregas com rapidez; o formulário anterior pedia nota fiscal, código interno, endereço estruturado, coordenadas, janela e observações.
- **Decisão**: o modal **Adicionar entrega** exibe apenas nome do cliente e um campo de endereço em texto livre (`addressText`). Ao digitar o nome de um cliente cadastrado, o endereço é preenchido automaticamente e pode ser editado. Nota fiscal, janela, coordenadas, descarga e observações deixam de ser solicitadas e passam a usar padrões/valores existentes. A validação, o agrupamento e o Google Maps aceitam `addressText` e mantêm suporte aos campos estruturados legados, preservados ao editar sem alterar o endereço.
- **Consequências**: cadastro muito mais rápido e menos erros de preenchimento; não há número de nota fiscal nem janela específica por entrega nova, então a ordenação por horário usa o mesmo padrão para todas e a detecção de notas duplicadas por número/série não se aplica a essas entregas. O schema Dexie não muda porque `addressText` não é indexado.

## ADR-012 — Sugestões do histórico e controles de alternância claros

- **Contexto**: o motorista precisa reaproveitar rapidamente clientes e endereços já usados, inclusive digitando pelo endereço, e precisa perceber com segurança o estado do retorno à distribuidora em tela pequena.
- **Decisão**: os campos de nome e endereço exibem sugestões agregadas de clientes cadastrados, entregas salvas e entregas do rascunho atual, deduplicadas por nome + endereço normalizados e filtradas por `isDemo`. Selecionar uma sugestão preenche os dois campos; correspondência exata preenche o outro campo apenas quando vazio ou ainda automático, preservando edição manual. Não há cadastro automático em Clientes nem nova tabela. O `Toggle` vira um único botão `role="switch"` com linha inteira clicável, área mínima de toque e texto "Ativado/Desativado".
- **Consequências**: as sugestões persistem quando a carga é criada e incluem o rascunho antes de salvar; um rascunho descartado sem criar a carga não é preservado. A lista é limitada a 6 itens por campo. O schema Dexie permanece na versão 1 e os dados de demonstração não contaminam sugestões reais.

## ADR-013 — Entrega atual, status visuais e devoluções com motivo

- **Contexto**: no celular, o motorista precisa focar em uma nota por vez, abrir o endereço no mapa e registrar rapidamente por que uma entrega não foi concluída, sem confundir devolução com entrega realizada.
- **Decisão**: `RoutePage` exibe `DeliveryFocusCard` com a próxima entrega individual (`pending` por sequência; se não houver, `closed` para nova tentativa) e ações que valem só para ela. `delivered` usa o rótulo **Feito** em verde e sai das próximas entregas, permanecendo nas paradas/histórico; `closed` usa **Cliente fechado** em laranja e pode ser retomado. Devoluções parcial/total abrem um modal com motivo comum e descrição livre obrigatória, gravando status `partial_return`/`full_return`, ocorrência e `occurrenceReason` na mesma transação; nunca marcam a nota como entregue. O mesmo motivo pode ser registrado em ocorrências. Nova carga usa `continuous` em `DeliveryForm`, com **Adicionar e próximo** mantendo o modal aberto e **Concluir cadastro** fechando-o.
- **Consequências**: notas realizadas não poluem a próxima entrega e o desfazer restaura também `occurrenceReason`; devolução exige descrição e um passo extra de confirmação. A abertura do Maps permanece manual (botão), evitando bloqueio de pop-up; o próximo endereço aparece automaticamente ao concluir a nota atual. Os novos campos são opcionais e o schema Dexie continua na versão 1.

## ADR-014 — Publicação estática no GitHub Pages

- **Contexto**: o app é local-first e não precisa de servidor; é preciso publicar o PWA em HTTPS gratuitamente para instalação no celular.
- **Decisão**: usar GitHub Pages com build estático via Actions. O workflow calcula `VITE_BASE_PATH` (`/` para `<usuario>.github.io`, `/<repositorio>/` nos demais), roda testes e build, copia `index.html` para `404.html` e publica `dist/`. O Vite aplica o base em assets, manifest (`start_url`/`scope`/ícones) e service worker; `BrowserRouter` usa `import.meta.env.BASE_URL` como `basename`.
- **Consequências**: hospedagem gratuita em HTTPS e rotas diretas funcionando no subcaminho; não há backend nem segredos no build. A publicação depende de repositório remoto no GitHub e de ativar **Settings > Pages > Source: GitHub Actions**; cada push em `main`/`master` gera novo deploy.
