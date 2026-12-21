# Decisões de arquitetura (ADRs resumidos)

Registro das principais escolhas do DINAMICO, com contexto, decisão e consequências. Os ADRs 001–014 documentam o MVP 0.1.0; os ADRs 015–020 registram a evolução 2.0.0.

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

## ADR-015 — Seleção inteligente da próxima entrega com provedor de distância plugável

- **Contexto**: o motorista precisa de uma orientação simples de qual nota atender primeiro, considerando horários, prioridade e proximidade, sem depender de APIs pagas nem de backend.
- **Decisão**: criar um módulo puro em `src/services/routing/selection/` com `selectNextDelivery`, `getDeliveryWindowState`, `haversineKm` e `resolveDistanceProvider`. O ranking prioriza `pending` sobre `closed`; disponibilidade atual da janela sobre janelas futuras; maior prioridade; menor prazo (`windowEnd - unloadMinutes`); menor distância estimada quando há localização e coordenadas; menor sequência; id. Sem localização ou coordenadas, o ranking continua sem distância e informa o motivo. `closed` vira retentativa somente quando não há pendentes. Próximos horários são ordenados por início de janela.
- **Consequências**: regra determinística, testável e offline. Haversine é apenas distância em linha reta, não rodoviária/ETA. O contrato de provedor permite adaptadores futuros OSRM/VROOM sem alterar UI ou repositórios. A seleção manual tem precedência enquanto a entrega continuar elegível.

## ADR-016 — Geolocalização opt-in, descritiva e com fallback manual

- **Contexto**: usar a posição do motorista melhora a sugestão de proximidade, mas pode ser negada, imprecisa ou indisponível em galpões e áreas rurais.
- **Decisão**: solicitar posição somente após permissão do navegador por meio de `useDriverLocation`. Expor estados de disponibilidade/permissão e nunca inventar distância sem origem e coordenadas válidas. Sem localização, a interface informa que a proximidade não pôde ser calculada e mantém a escolha manual de qualquer entrega elegível.
- **Consequências**: o app permanece funcional offline ou sem permissão. Não há rastreamento contínuo em segundo plano, histórico de posições nem envio de localização para servidores. Coordenadas da entrega usam fallback do cliente vinculado quando ausentes.

## ADR-017 — Navegação mobile de 5 destinos e novas telas Cargas/Perfil

- **Contexto**: a experiência anterior expunha muitos acessos na navegação mobile e não tinha uma área dedicada a cargas e perfil.
- **Decisão**: a navegação inferior mobile contém exatamente **Início**, **Minha rota**, **Cargas**, **Histórico** e **Perfil**, com safe areas e alvos de toque ≥ 48 px. A sidebar desktop mantém também **Nova carga**, **Clientes** e **Configurações**. Criar `LoadsPage` (`/cargas`) e `ProfilePage` (`/perfil`), mantendo as rotas existentes.
- **Consequências**: foco maior no fluxo do motorista e descoberta gradual das áreas administrativas. A sidebar e a navegação inferior compartilham o mesmo layout, e o conteúdo reserva espaço para a barra inferior (`pb-mobile-nav`) e safe areas.

## ADR-018 — Finalização de carga bloqueada por pendências na UI e no repositório

- **Contexto**: finalizar uma carga com notas não processadas fazia pendências desaparecerem da operação e distorciam o histórico.
- **Decisão**: considerar resolvida somente entrega `delivered` ou devolução (`partial_return`/`full_return`). `pending`, `closed` e `skipped` bloqueiam a finalização. A UI desabilita o botão e mostra aviso em Minha rota e Nova carga; `finalizeLoad` revalida em transação `rw` sobre `loads` e `deliveries` e rejeita com mensagem clara se houver pendências. Ao finalizar, a carga vai para o histórico em modo somente leitura.
- **Consequências**: histórico íntegro e proteção contra chamadas diretas ou corridas. O motorista precisa confirmar entregas ou registrar devoluções antes de encerrar. Loads já finalizadas com pendências legadas permanecem somente leitura e não são reabertas.

## ADR-019 — Administração online como planejamento separado, sem backend no MVP

- **Contexto**: existe demanda futura por painel administrativo, multiusuário e sincronização, mas o produto atual é local-first e não deve introduzir custo, segredos ou coleta de dados sem aprovação.
- **Decisão**: documentar a arquitetura futura em `docs/DINAMICO-ADMIN.md` usando Supabase/PostgreSQL, Auth, RLS, Realtime, Storage, Edge Functions e outbox idempotente, com isolamento por `company_id`. Nenhum projeto, chave, tabela remota ou login é criado nesta versão.
- **Consequências**: decisões de segurança e privacidade ficam registradas para revisão antes da implementação. O PWA continua sem backend, e qualquer migração futura exigirá aprovação, análise de LGPD, testes de RLS e importação explícita de dados locais.

## ADR-020 — Versão 2.0.0 sem alteração de schema ou backup

- **Contexto**: a versão 2.0.0 muda substancialmente a experiência do motorista e lê campos opcionais em entregas, mas os dados existentes precisam continuar abrindo sem migração arriscada.
- **Decisão**: manter `db.version(1)` e backup `version: 1`. Campos opcionais como `priority` não são indexados nem exigem migração; a seleção trata ausência como prioridade normal. O backup continua exportando as cinco tabelas em transação.
- **Consequências**: atualização sem perda de dados locais e compatibilidade de backup. A versão semântica do produto avança para 2.0.0 em `package.json`, `package-lock.json` e `src/constants/app.js`; futuras mudanças de schema devem criar `db.version(2)` com migração preservando registros.
